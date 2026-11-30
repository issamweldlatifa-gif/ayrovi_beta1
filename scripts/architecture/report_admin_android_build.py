#!/usr/bin/env python3
"""Expose bounded native build errors as GitHub annotations (no credentials,
network or acceptance bypass). Does not convert a failing Gradle exit to success.
"""
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]


def escape(value):
    return str(value).replace('%', '%25').replace('\r', '%0D').replace('\n', '%0A')


def diagnostics(root=ROOT):
    report = root / 'apps/admin-android/app/build/reports/lint-results-debug.xml'
    errors = []
    if report.is_file():
        for issue in ET.parse(report).getroot().findall('issue'):
            if issue.get('severity') not in ('Error', 'Fatal'):
                continue
            location = issue.find('location')
            raw = location.get('file', '') if location is not None else ''
            file = Path(raw)
            if not file.is_absolute():
                file = root / file
            try:
                path = str(file.resolve().relative_to(root.resolve()))
            except ValueError:
                path = ''
            line = location.get('line', '1') if location is not None else '1'
            errors.append({'id': issue.get('id', 'Lint'), 'message': issue.get('message', '')[:2000], 'path': path, 'line': line if line.isdigit() else '1'})
    return errors


if __name__ == '__main__':
    errors = diagnostics()
    for error in errors[:15]:
        properties = ''
        if error['path']:
            properties = ' file=' + escape(error['path']).replace(',', '%2C').replace(':', '%3A') + ',line=' + error['line']
        print('::error' + properties + '::' + escape(error['id'] + ': ' + error['message']))
    print('Native lint errors in report:', len(errors), '(at most 15 annotated).')
    log = ROOT / 'build-out/admin-github-build/gradle.log'
    if not errors and log.is_file():
        lines = log.read_text(errors='replace').splitlines()
        # A fallback for compiler/resource/build failures before lint XML exists.
        for index, line in enumerate(lines):
            if '* What went wrong:' in line:
                print('::error::' + escape('\n'.join(lines[index:index + 12])[:2500]))
                break
