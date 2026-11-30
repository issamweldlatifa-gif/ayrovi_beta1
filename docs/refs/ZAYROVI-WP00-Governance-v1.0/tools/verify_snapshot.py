#!/usr/bin/env python3
"""Read-only SHA256/absence check. Never infer semantic or behavioral equivalence.

No imports from the application, no database access, no network, no writes.
Exit codes: 0 match, 1 byte/existence mismatch requiring content review,
2 invalid/unsafe input or unreadable file. Extra files outside manifest are not checked.
"""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import sys


def safe_path(root, name):
    if not isinstance(name, str) or not name or '\\' in name or ':' in name:
        raise ValueError('Unsafe manifest path')
    p = PurePosixPath(name)
    if p.is_absolute() or any(x in ('', '.', '..') for x in name.split('/')):
        raise ValueError('Unsafe manifest path: ' + name)
    target = root.joinpath(*p.parts)
    cursor = root
    for part in p.parts:
        cursor = cursor / part
        if cursor.is_symlink():
            raise ValueError('Symlink not accepted: ' + name)
    if not target.resolve().is_relative_to(root):
        raise ValueError('Path outside root: ' + name)
    return target


def check(root, manifest):
    root = Path(root).resolve(strict=True)
    if not root.is_dir():
        raise ValueError('Root is not a directory')
    files = manifest.get('files')
    if not isinstance(files, list):
        raise ValueError('Expected files list')
    seen = set()
    result = []
    for entry in files:
        if not isinstance(entry, dict) or type(entry.get('exists')) is not bool:
            raise ValueError('Invalid file entry')
        name = entry.get('path')
        path = safe_path(root, name)
        if name in seen:
            raise ValueError('Duplicate manifest entry: ' + name)
        seen.add(name)
        expected = entry.get('sha256')
        if entry['exists'] and (not isinstance(expected, str) or not re.fullmatch(r'[0-9a-f]{64}', expected)):
            raise ValueError('Invalid expected SHA256: ' + name)
        if path.exists() and not path.is_file():
            raise ValueError('Expected regular file or absence: ' + name)
        exists = path.is_file()
        digest = None
        if exists:
            with path.open('rb') as stream:
                h = hashlib.sha256()
                for block in iter(lambda: stream.read(1024 * 1024), b''):
                    h.update(block)
                digest = h.hexdigest()
        match = exists == entry['exists'] and (not exists or digest == expected)
        if not match:
            result.append({'path': name, 'expected_exists': entry['exists'], 'actual_exists': exists,
                           'expected_sha256': expected, 'actual_sha256': digest,
                           'interpretation': 'CONTENT_REVIEW_REQUIRED — no inference about logic or behavior'})
    return {'checked_paths': len(files), 'matched_paths': len(files) - len(result),
            'differences': result, 'extra_files': 'Not checked; this manifest covers listed paths only',
            'behavioral_verification': False, 'read_only': True}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', required=True)
    parser.add_argument('--manifest', required=True)
    args = parser.parse_args()
    try:
        result = check(args.root, json.loads(Path(args.manifest).read_text(encoding='utf-8')))
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 1 if result['differences'] else 0
    except (ValueError, OSError, TypeError, KeyError) as exc:
        print(json.dumps({'error': str(exc), 'read_only': True}, ensure_ascii=False), file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
