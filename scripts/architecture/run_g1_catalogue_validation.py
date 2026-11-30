#!/usr/bin/env python3
"""G1 tests only on an explicit copied worktree, never the working checkout.
Prepare copies git-known, nonignored bytes including dirty work; no .git/.env.
Install locked dependencies separately with npm ci --ignore-scripts in that copy.
run checks source parity, starts Vitest with a clean allowlisted environment and
an external-network-denying preload, then writes logs/reports to an ignored path.
No migrations or code moves in the real checkout and no production connection.
"""
import argparse
import hashlib
import fcntl
import json
import os
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[2]
MARKER = '.g1-isolated-worktree.json'


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def assert_isolated(work):
    work = Path(work).absolute()
    if work.resolve() != work or work == ROOT or (work / '.git').exists() or (work / '.env').exists():
        raise ValueError('G1_ISOLATED_SOURCE_COPY_REQUIRED')
    if not (work / MARKER).is_file():
        raise ValueError('G1_WORKTREE_MARKER_REQUIRED')
    marker = json.loads((work / MARKER).read_text())
    if marker['source_root'] != str(ROOT) or marker['kind'] != 'G1_TEST_SOURCE_COPY':
        raise ValueError('G1_MARKER_MISMATCH')
    return work, marker


def prepare(work):
    work = Path(work).absolute()
    if work.exists() or work.resolve() != work or work == ROOT or work in ROOT.parents:
        raise ValueError('NEW_ISOLATED_DIRECTORY_REQUIRED')
    if work.is_relative_to(ROOT):
        rel = str(work.relative_to(ROOT)) + '/placeholder'
        if subprocess.run(['git', 'check-ignore', '-q', '--', rel], cwd=ROOT).returncode:
            raise ValueError('TEST_COPY_MUST_BE_IGNORED')
    names = sorted(set(subprocess.check_output(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '-z'], cwd=ROOT).decode().split('\0')) - {''})
    marker = dict(kind='G1_TEST_SOURCE_COPY', source_root=str(ROOT), files={})
    for name in names:
        p = ROOT / name
        if p.is_symlink() or '.git' in Path(name).parts or Path(name).name == '.env':
            raise ValueError('UNSAFE_COPY_SOURCE')
        if not p.is_file():
            continue
        q = work / name
        q.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(p, q)
        if sha(q) != sha(p):
            raise ValueError('COPY_MISMATCH')
        marker['files'][name] = sha(p)
    (work / MARKER).write_text(json.dumps(marker, indent=2) + '\n')
    return dict(prepared=True, files=len(marker['files']), dependencies_installed=False)


def run(work, output, profile='catalogue', browser_executable=None, browser_library_dir=None):
    # A worktree has mutable global fixtures (e.g. the temporary SPA shell). Do
    # not allow another validation invocation to remove them during this run.
    isolated, _ = assert_isolated(work)
    with (isolated / '.g1-validation.lock').open('a') as lock:
        try:
            fcntl.flock(lock.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as error:
            raise ValueError('VALIDATION_ALREADY_RUNNING_IN_WORKTREE') from error
        return _run_locked(isolated, output, profile, browser_executable, browser_library_dir)


def _run_locked(work, output, profile, browser_executable, browser_library_dir):
    configs = {'catalogue': 'tests/setup/vitest.g1-catalogue.config.mts',
               'consumers': 'tests/setup/vitest.g1-consumers.config.mts',
               'foundation': 'tests/setup/vitest.systems-foundation.config.mts',
               'operations': 'tests/setup/vitest.systems-operations.config.mts',
               'browser': 'tests/setup/vitest.systems-browser.config.mts',
               'recovery': 'tests/setup/vitest.systems-recovery.config.mts',
               'cms': 'tests/setup/vitest.systems-cms.config.mts',
               'supply-characterization': 'tests/setup/vitest.systems-supply-characterization.config.mts',
               'commerce-characterization': 'tests/setup/vitest.systems-commerce-characterization.config.mts'}
    config = configs[profile]
    work, marker = assert_isolated(work)
    output = Path(output).absolute()
    if output.exists() or not output.is_relative_to(ROOT / 'build-out'):
        raise ValueError('NEW_IGNORED_REPORT_OUTPUT_REQUIRED')
    # Actual tests must run exactly on copied application inputs. Test additions can
    # be copied after prepare, but application/lock/config drift is never hidden.
    for name, expected in marker['files'].items():
        if name.startswith(('src/', 'shared/', 'client/', 'web/')) or name in ('package.json', 'package-lock.json', 'vitest.config.mts'):
            if not (work / name).is_file() or sha(work / name) != expected or sha(ROOT / name) != expected:
                raise ValueError('APPLICATION_BASELINE_DRIFT')
    harness = ['tests/g1-catalogue-characterization.test.ts', 'tests/g1-catalogue-security.test.ts', 'tests/setup/g1-offline-guard.cjs', 'tests/setup/vitest.g1-catalogue.config.mts']
    if profile == 'consumers':
        harness += ['tests/g1-catalogue-consumers.test.ts', 'tests/g1-runtime-file-links.test.ts', config]
    if profile == 'foundation':
        harness += ['tests/independent-systems-foundation.test.ts', config]
    if profile == 'operations':
        harness += ['tests/independent-system-operations.test.ts', 'tests/independent-systems-foundation.test.ts', 'tests/setup/vitest.systems-foundation.config.mts', config]
    if profile == 'cms':
        harness += ['tests/fixtures/legacy-story-baseline.ts', 'tests/fixtures/legacy-story-baseline.json', 'tests/independent-stories.test.ts', 'tests/setup/vitest.systems-operations.config.mts', 'tests/setup/vitest.systems-foundation.config.mts', config]
    if profile in ('supply-characterization', 'commerce-characterization'):
        harness += [config]
    if profile == 'recovery':
        harness += ['tests/independent-systems-recovery.test.ts', config]
    if profile == 'browser':
        if not browser_executable or not Path(browser_executable).is_absolute() or not Path(browser_executable).is_file():
            raise ValueError('EXPLICIT_BROWSER_EXECUTABLE_REQUIRED')
        harness += ['tests/independent-systems-browser.test.ts', config]
    for name in harness:
        target = work / name;target.parent.mkdir(parents=True, exist_ok=True);shutil.copy2(ROOT / name, target)
    executable = work / 'node_modules/vitest/vitest.mjs'
    if not executable.is_file():
        raise ValueError('LOCKED_DEPENDENCIES_REQUIRED_IN_COPY')
    output.mkdir(parents=True)
    home = work.parent / 'home';home.mkdir(exist_ok=True)
    tmp = work.parent / 'tmp';tmp.mkdir(exist_ok=True)
    env = dict(PATH=os.environ['PATH'], HOME=str(home), TMPDIR=str(tmp),
               NODE_ENV='test', DATABASE_PATH=':memory:',
               G1_ISOLATED_ROOT=str(work), G1_EVIDENCE_OUTPUT=str(output),
               NODE_OPTIONS='--require=' + str(work / 'tests/setup/g1-offline-guard.cjs'),
               ZAYROVI_BACKGROUND_JOBS='off', BACKUP_INTERVAL_HOURS='0',
               CI='1', NO_COLOR='1', TZ='UTC')
    if profile == 'browser':
        env['G1_BROWSER_EXECUTABLE'] = str(browser_executable)
        if browser_library_dir:
            lib = Path(browser_library_dir).absolute()
            if not lib.is_dir() or not lib.is_relative_to(work.parent):
                raise ValueError('ISOLATED_BROWSER_LIBRARIES_REQUIRED')
            env['G1_BROWSER_LIBRARY_DIR'] = str(lib)
    command = ['node', str(executable), 'run', '--config', config,
               '--reporter=default', '--reporter=json', '--outputFile=' + str(output / 'vitest-results.json')]
    with (output / 'test.log').open('w') as stream:
        result = subprocess.run(command, cwd=work, env=env, stdout=stream, stderr=subprocess.STDOUT, timeout=300)
    outcome = dict(exit_code=result.returncode, command=command, profile=profile, isolated_worktree=str(work),
                   environment_policy='allowlist; no inherited service credentials, no .env; test DB in memory unless fixture explicitly uses private temporary file',
                   network_policy='preload denies external DNS/TCP/fetch; loopback only for HTTP contract tests',
                   background_jobs='off; test guards also disable external schedulers',
                   application_inputs_match_prepared_copy=True, exclusive_worktree_validation=True,
                   application_input_sha256={n: h for n, h in marker['files'].items() if n.startswith(('src/', 'shared/'))},
                   harness_sha256={n: sha(work / n) for n in set(harness + ['tests/setup/spa-shell.ts', 'tests/setup/vitest.g1-catalogue.config.mts'])}, reports=str(output.relative_to(ROOT)))
    (output / 'run-receipt.json').write_text(json.dumps(outcome, indent=2) + '\n')
    return outcome


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('command', choices=['prepare', 'run']);p.add_argument('--worktree', type=Path, required=True);p.add_argument('--output', type=Path)
    p.add_argument('--profile', choices=['catalogue', 'consumers', 'foundation', 'operations', 'browser', 'recovery', 'cms', 'supply-characterization', 'commerce-characterization'], default='catalogue')
    p.add_argument('--browser-executable', type=Path)
    p.add_argument('--browser-library-dir', type=Path)
    a = p.parse_args()
    result = prepare(a.worktree) if a.command == 'prepare' else run(a.worktree, a.output, a.profile, a.browser_executable, a.browser_library_dir)
    print(json.dumps({k: v for k, v in result.items() if k not in ('application_input_sha256', 'harness_sha256')}, indent=2))
    raise SystemExit(result.get('exit_code', 0))
