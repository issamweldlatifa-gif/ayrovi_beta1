#!/usr/bin/env python3
"""G1 source-only recovery baseline. stdlib; no application imports, DB or network.
Captures git-known worktree bytes including untracked nonignored work and tracked
absences, not HEAD-only. Never restores into an existing directory or .git.
Ignored runtime data/secrets and Git object history are deliberately excluded.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import stat
import subprocess
import zipfile


def digest(path):
    h = hashlib.sha256()
    with Path(path).open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def safe_name(name):
    p = PurePosixPath(name)
    if not name or '\\' in name or ':' in name or name.startswith('/') or any(x in ('', '.', '..') for x in name.split('/')) or '.git' in p.parts:
        raise ValueError('UNSAFE_ARCHIVE_PATH')
    if p.parts[0] in ('.env', '.netrc', '.git-credentials') or p.name == '.env':
        raise ValueError('SECRET_PATH_EXCLUDED')
    return p


def git(root, *args):
    return subprocess.check_output(['git', *args], cwd=root)


def capture(root, output, part_bytes=44 * 1024 * 1024):
    root, output = Path(root).resolve(), Path(output).resolve()
    if output.exists() or part_bytes < 1024 or output == root or output in root.parents:
        raise ValueError('NEW_OUTPUT_DIRECTORY_REQUIRED')
    # Output inside a repo must be ignored so recovery artifacts cannot recursively capture themselves.
    if output.is_relative_to(root):
        rel = str(output.relative_to(root)) + '/placeholder'
        if subprocess.run(['git', 'check-ignore', '-q', '--', rel], cwd=root).returncode:
            raise ValueError('OUTPUT_INSIDE_REPO_MUST_BE_IGNORED')
    names = sorted(set(git(root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z').decode().split('\0')) - {''})
    rows = []
    for name in names:
        safe_name(name)
        path = root / name
        if path.is_symlink() or not path.resolve().is_relative_to(root):
            raise ValueError('SYMLINK_OR_PATH_ESCAPE')
        if not path.exists():
            rows.append(dict(path=name, exists=False, size=0, mode=None, sha256=None, part=None))
            continue
        if not path.is_file():
            raise ValueError('REGULAR_SOURCE_FILE_REQUIRED')
        rows.append(dict(path=name, exists=True, size=path.stat().st_size,
                         mode=stat.S_IMODE(path.stat().st_mode), sha256=digest(path), part=None))
    output.mkdir(parents=True, mode=0o700)
    metadata = dict(version=1, kind='SOURCE_BYTES_NOT_RUNTIME_BACKUP',
                    branch=git(root, 'branch', '--show-current').decode().strip(),
                    head=git(root, 'rev-parse', 'HEAD').decode().strip(),
                    git_index_sha256=digest(root / '.git/index'),
                    exclusions=['.git and Git history/index restoration', 'ignored files including credentials, databases, uploads, build output and dependencies', 'production data/config/deployment state'],
                    restore_policy='New destination only; absence records checked; never overwrite existing working tree',
                    files=rows, parts=[])
    # Preserve dirty state evidence without applying any patch or modifying index.
    for name, args in [('worktree.patch', ['diff', '--binary']), ('index.patch', ['diff', '--cached', '--binary'])]:
        (output / name).write_bytes(git(root, *args))
    current = None
    try:
        for row in rows:
            if not row['exists']:
                continue
            if current is None or current.fp.tell() >= part_bytes:
                if current:
                    current.close()
                name = f'source-part-{len(metadata["parts"]) + 1:02}.zip'
                current = zipfile.ZipFile(output / name, 'x', zipfile.ZIP_DEFLATED, compresslevel=6)
                metadata['parts'].append(dict(name=name))
            path = root / row['path']
            current.write(path, row['path'])
            row['part'] = metadata['parts'][-1]['name']
            if digest(path) != row['sha256'] or stat.S_IMODE(path.stat().st_mode) != row['mode']:
                raise ValueError('SOURCE_CHANGED_DURING_CAPTURE')
    finally:
        if current:
            current.close()
    for part in metadata['parts']:
        p = output / part['name']
        part.update(sha256=digest(p), bytes=p.stat().st_size)
    # Recheck complete input set, index and patch state for concurrent writes.
    if names != sorted(set(git(root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z').decode().split('\0')) - {''}):
        raise ValueError('SOURCE_SET_CHANGED_DURING_CAPTURE')
    for row in rows:
        p = root / row['path']
        if p.is_file() != row['exists'] or (row['exists'] and digest(p) != row['sha256']):
            raise ValueError('SOURCE_CHANGED_DURING_CAPTURE')
    if digest(root / '.git/index') != metadata['git_index_sha256']:
        raise ValueError('INDEX_CHANGED_DURING_CAPTURE')
    if git(root, 'diff', '--binary') != (output / 'worktree.patch').read_bytes() or git(root, 'diff', '--cached', '--binary') != (output / 'index.patch').read_bytes():
        raise ValueError('DIRTY_STATE_CHANGED_DURING_CAPTURE')
    metadata['patches'] = {n: digest(output / n) for n in ['worktree.patch', 'index.patch']}
    (output / 'baseline.json').write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + '\n')
    verify(output)
    return metadata


def verify(bundle):
    bundle = Path(bundle).resolve()
    manifest = json.loads((bundle / 'baseline.json').read_text())
    rows = manifest['files']
    if len({r['path'] for r in rows}) != len(rows):
        raise ValueError('DUPLICATE_SOURCE_PATH')
    expected = {}
    for row in rows:
        safe_name(row['path'])
        if row['exists']:
            if row['mode'] not in (0o600, 0o644, 0o755, 0o700, 0o664, 0o775):
                raise ValueError('UNEXPECTED_MODE')
            expected[row['path']] = row
    parts = manifest['parts']
    if len({p['name'] for p in parts}) != len(parts):
        raise ValueError('DUPLICATE_PART')
    seen = set()
    for part in parts:
        safe_name(part['name'])
        if '/' in part['name']:
            raise ValueError('PART_MUST_BE_BASENAME')
        p = bundle / part['name']
        if p.is_symlink() or digest(p) != part['sha256'] or p.stat().st_size != part['bytes']:
            raise ValueError('PART_CHECKSUM_MISMATCH')
        with zipfile.ZipFile(p) as z:
            for info in z.infolist():
                safe_name(info.filename)
                if stat.S_ISLNK(info.external_attr >> 16) or info.filename in seen or info.filename not in expected:
                    raise ValueError('UNEXPECTED_ARCHIVE_MEMBER')
                row = expected[info.filename]
                if row['part'] != part['name'] or info.file_size != row['size']:
                    raise ValueError('ARCHIVE_MEMBER_METADATA_MISMATCH')
                h = hashlib.sha256()
                with z.open(info) as stream:
                    for chunk in iter(lambda: stream.read(1024 * 1024), b''):
                        h.update(chunk)
                if h.hexdigest() != row['sha256']:
                    raise ValueError('ARCHIVE_MEMBER_CHECKSUM_MISMATCH')
                seen.add(info.filename)
    if seen != set(expected):
        raise ValueError('MISSING_SOURCE_BYTES')
    for name, h in manifest['patches'].items():
        if name not in ('index.patch', 'worktree.patch') or digest(bundle / name) != h:
            raise ValueError('PATCH_CHECKSUM_MISMATCH')
    return manifest


def restore(bundle, destination):
    bundle, destination = Path(bundle).resolve(), Path(destination).absolute()
    if destination.exists() or destination.is_symlink():
        raise ValueError('RESTORE_DESTINATION_MUST_NOT_EXIST')
    # Existing ancestor must not resolve through a symlink; never touch .git.
    if destination.resolve() != destination or '.git' in destination.parts:
        raise ValueError('UNSAFE_RESTORE_DESTINATION')
    manifest = verify(bundle)  # validate everything before writing any destination bytes
    destination.mkdir(parents=True, mode=0o700)
    parts = {}
    try:
        for row in manifest['files']:
            if not row['exists']:
                continue
            name = row['part']
            if name not in parts:
                parts[name] = zipfile.ZipFile(bundle / name)
            target = destination / row['path']
            target.parent.mkdir(parents=True, exist_ok=True)
            with parts[name].open(row['path']) as source, target.open('xb') as out:
                for chunk in iter(lambda: source.read(1024 * 1024), b''):
                    out.write(chunk)
            os.chmod(target, row['mode'])
    finally:
        for archive in parts.values():
            archive.close()
    for row in manifest['files']:
        p = destination / row['path']
        if p.is_file() != row['exists'] or (row['exists'] and (digest(p) != row['sha256'] or stat.S_IMODE(p.stat().st_mode) != row['mode'])):
            raise ValueError('RESTORED_SOURCE_MISMATCH')
    actual = {str(p.relative_to(destination)) for p in destination.rglob('*') if p.is_file()}
    if actual != {r['path'] for r in manifest['files'] if r['exists']}:
        raise ValueError('RESTORED_FILE_SET_MISMATCH')
    return dict(restored_files=len(actual), verified_absences=sum(not r['exists'] for r in manifest['files']),
                bytes=sum(r['size'] for r in manifest['files']), modes_verified=True,
                git_history_restored=False, application_boot_tested=False, runtime_data_backed_up=False)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest='command', required=True)
    c = sub.add_parser('capture');c.add_argument('--root', type=Path, default=Path.cwd());c.add_argument('--output', type=Path, required=True)
    v = sub.add_parser('verify');v.add_argument('bundle', type=Path)
    r = sub.add_parser('restore');r.add_argument('bundle', type=Path);r.add_argument('--destination', type=Path, required=True)
    a = p.parse_args()
    if a.command == 'capture':
        m = capture(a.root, a.output)
        result = dict(files=sum(r['exists'] for r in m['files']), absences=sum(not r['exists'] for r in m['files']), parts=m['parts'])
    elif a.command == 'verify':
        m = verify(a.bundle);result = dict(valid=True, files=len(m['files']), parts=len(m['parts']))
    else:
        result = restore(a.bundle, a.destination)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
