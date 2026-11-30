#!/usr/bin/env python3
"""Explicit, local-only SQLite + attachment backup and isolated restore drill.
Never discovers credentials or connects to a deployment. Call only on a trusted,
quiescent local dataset; no application imports/bootstrap/migrations or network.
No cache purging or retention cleanup. Existing restore destinations are refused.
"""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import shutil
import sqlite3


def sha(path):
    h = hashlib.sha256()
    with Path(path).open('rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def readonly(path):
    path = Path(path)
    if path.is_symlink() or not path.is_file():
        raise ValueError('TRUSTED_EXISTING_DATABASE_REQUIRED')
    return sqlite3.connect(path.resolve().as_uri() + '?mode=ro', uri=True, timeout=5)


def fingerprint(db):
    if db.execute('PRAGMA integrity_check').fetchall() != [('ok',)]:
        raise ValueError('SQLITE_INTEGRITY_FAILED')
    if db.execute('PRAGMA foreign_key_check').fetchall():
        raise ValueError('SQLITE_FOREIGN_KEYS_FAILED')
    schema = db.execute("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name").fetchall()
    tables = {}
    # Preserve duplicate rows and NULL/BLOB/number types without logging any row data.
    def typed(value):
        if isinstance(value, bytes):
            return ['blob', base64.b64encode(value).decode('ascii')]
        return [type(value).__name__, value]
    names = [r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name") if not r[0].startswith('sqlite_') or r[0] == 'sqlite_sequence']
    for name in names:
        q = '"' + name.replace('"', '""') + '"'
        hashes = sorted(hashlib.sha256(json.dumps([typed(v) for v in row], ensure_ascii=True, separators=(',', ':')).encode()).hexdigest() for row in db.execute('SELECT * FROM ' + q))
        tables[name] = dict(rows=len(hashes), multiset_sha256=hashlib.sha256(''.join(hashes).encode()).hexdigest())
    return dict(schema_sha256=hashlib.sha256(json.dumps(schema, ensure_ascii=True).encode()).hexdigest(), tables=tables)


def files_manifest(root):
    root = Path(root)
    if root.is_symlink() or not root.is_dir():
        raise ValueError('EXPLICIT_FILES_ROOT_REQUIRED')
    result = {}
    for p in sorted(root.rglob('*')):
        if p.is_symlink():
            raise ValueError('ATTACHMENT_SYMLINK_REFUSED')
        if p.is_file():
            result[str(p.relative_to(root))] = dict(bytes=p.stat().st_size, sha256=sha(p))
    return result


def assert_new_destination(path, source_roots=()):
    p = Path(path).absolute()
    if p.exists() or p.is_symlink() or p.resolve() != p or '.git' in p.parts:
        raise ValueError('NEW_ISOLATED_DESTINATION_REQUIRED')
    for root in source_roots:
        root = Path(root).resolve()
        if p == root or p.is_relative_to(root) or root.is_relative_to(p):
            raise ValueError('DESTINATION_OVERLAPS_INPUT')
    return p


def capture(database, files_root, output, *, quiescent=False):
    if not quiescent:
        raise ValueError('QUIESCENT_DATASET_CONFIRMATION_REQUIRED')
    database, files_root = Path(database), Path(files_root)
    output = assert_new_destination(output, (database, files_root))
    before_files = files_manifest(files_root)
    # Validate inputs before creating output; backup API includes committed WAL rows.
    source = readonly(database)
    try:
        before = fingerprint(source)
        output.mkdir(parents=True, mode=0o700)
        os.chmod(output, 0o700)
        copied = sqlite3.connect(output / 'database.sqlite')
        try:
            source.backup(copied)
            copied_fp = fingerprint(copied)
        finally:
            copied.close()
        shutil.copytree(files_root, output / 'files', symlinks=False)
        # Assert a second view still agrees; operator quiescence is still required.
        if fingerprint(source) != before or copied_fp != before or files_manifest(files_root) != before_files:
            raise ValueError('INPUT_CHANGED_DURING_CAPTURE')
    finally:
        source.close()
    if files_manifest(output / 'files') != before_files:
        raise ValueError('ATTACHMENT_COPY_MISMATCH')
    os.chmod(output / 'database.sqlite', 0o600)
    for p in (output / 'files').rglob('*'):
        os.chmod(p, 0o700 if p.is_dir() else 0o600)
    os.chmod(output / 'files', 0o700)
    manifest = dict(kind='EXPLICIT_LOCAL_QUIESCENT_BACKUP', database_sha256=sha(output / 'database.sqlite'),
                    logical_database=before, files=before_files, application_boot_tested=False,
                    production_tested=False, file_reference_semantics_verified=False,
                    source_absolute_paths_rewritten=False,
                    limitations=['Caller must stop writers; cannot enforce global quiescence from this tool.', 'Does not discover or verify database-to-file semantic references.', 'Preserves absolute paths stored in rows; does not make them portable.', 'No online service recovery/RPO/RTO certification.'])
    (output / 'runtime-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    return verify(output)


def verify(bundle):
    bundle = Path(bundle)
    m = json.loads((bundle / 'runtime-manifest.json').read_text())
    if sha(bundle / 'database.sqlite') != m['database_sha256'] or files_manifest(bundle / 'files') != m['files']:
        raise ValueError('BACKUP_BYTES_MISMATCH')
    db = readonly(bundle / 'database.sqlite')
    try:
        if fingerprint(db) != m['logical_database']:
            raise ValueError('BACKUP_LOGICAL_MISMATCH')
    finally:
        db.close()
    return m


def restore(bundle, destination):
    bundle = Path(bundle).resolve()
    destination = assert_new_destination(destination, (bundle,))
    m = verify(bundle)
    destination.mkdir(parents=True, mode=0o700)
    os.chmod(destination, 0o700)
    source = readonly(bundle / 'database.sqlite')
    restored = sqlite3.connect(destination / 'database.sqlite')
    try:
        source.backup(restored)
        if fingerprint(restored) != m['logical_database']:
            raise ValueError('RESTORE_LOGICAL_MISMATCH')
    finally:
        restored.close();source.close()
    os.chmod(destination / 'database.sqlite', 0o600)
    shutil.copytree(bundle / 'files', destination / 'files')
    if files_manifest(destination / 'files') != m['files']:
        raise ValueError('RESTORE_ATTACHMENT_MISMATCH')
    # Reopen twice; no migrations or application constructor.
    for _ in range(2):
        db = readonly(destination / 'database.sqlite')
        try:
            if fingerprint(db) != m['logical_database']:
                raise ValueError('REOPEN_MISMATCH')
        finally:
            db.close()
    return dict(integrity='ok', foreign_key_violations=0,
                tables=len(m['logical_database']['tables']),
                rows=sum(r['rows'] for r in m['logical_database']['tables'].values()),
                files=len(m['files']), all_row_multisets_and_files_verified=True,
                application_boot_tested=False, production_tested=False)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest='command', required=True)
    c = sub.add_parser('capture');c.add_argument('--database', type=Path, required=True);c.add_argument('--files-root', type=Path, required=True);c.add_argument('--output', type=Path, required=True);c.add_argument('--quiescent', action='store_true')
    v = sub.add_parser('verify');v.add_argument('bundle', type=Path)
    r = sub.add_parser('restore');r.add_argument('bundle', type=Path);r.add_argument('--destination', type=Path, required=True)
    a = p.parse_args()
    if a.command == 'capture':
        m = capture(a.database, a.files_root, a.output, quiescent=a.quiescent)
        result = dict(verified=True, tables=len(m['logical_database']['tables']), files=len(m['files']))
    elif a.command == 'verify':
        m = verify(a.bundle);result = dict(verified=True, tables=len(m['logical_database']['tables']), files=len(m['files']))
    else:
        result = restore(a.bundle, a.destination)
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
