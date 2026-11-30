#!/usr/bin/env python3
"""Verify an extracted WP00 governance package without writing or executing its files.

Usage: python tools/verify_package.py <extracted-package-directory>
Uses only the standard library. No restore, database, network or application imports.
Checks file bytes against manifest.sha256. Does not certify signatures or runtime safety.
"""
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import sys


def verify(root):
    root = Path(root).resolve(strict=True)
    lines = (root / 'manifest.sha256').read_text(encoding='utf-8').splitlines()
    seen = set()
    errors = []
    for line in lines:
        match = re.fullmatch(r'([0-9a-f]{64})  (.+)', line)
        if not match:
            raise ValueError('Invalid checksum line')
        expected, name = match.groups()
        p = PurePosixPath(name)
        if p.is_absolute() or '\\' in name or ':' in name or any(x in ('', '.', '..') for x in name.split('/')):
            raise ValueError('Unsafe checksum path')
        if name in seen:
            raise ValueError('Duplicate checksum path')
        seen.add(name)
        cursor = root
        for part in p.parts:
            cursor = cursor / part
            if cursor.is_symlink():
                raise ValueError('Symlink not accepted')
        if not cursor.resolve().is_relative_to(root):
            raise ValueError('Path escapes root')
        if not cursor.is_file():
            errors.append({'path': name, 'error': 'missing/not regular'})
            continue
        actual = hashlib.sha256(cursor.read_bytes()).hexdigest()
        if actual != expected:
            errors.append({'path': name, 'error': 'SHA256 mismatch; inspect actual content', 'actual_sha256': actual})
    extras = sorted(str(p.relative_to(root)) for p in root.rglob('*') if p.is_file() and str(p.relative_to(root)) not in seen and p.name != 'manifest.sha256')
    return {'hashed_files': len(seen), 'errors': errors, 'unlisted_files': extras,
            'note': 'No owner signature, runtime behavior, deployment or independent digest authenticity certified', 'read_only': True}


def main():
    try:
        if len(sys.argv) != 2:
            raise ValueError('Usage: verify_package.py <directory>')
        report = verify(sys.argv[1])
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return 1 if report['errors'] or report['unlisted_files'] else 0
    except (ValueError, OSError) as exc:
        print(json.dumps({'error': str(exc), 'read_only': True}), file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
