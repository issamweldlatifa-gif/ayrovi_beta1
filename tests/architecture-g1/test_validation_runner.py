"""Validation harness isolation: no application imports, no network or runtime DB."""
import fcntl
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('validation_runner', ROOT/'scripts/architecture/run_g1_catalogue_validation.py')
runner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(runner)

class ValidationExclusion(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='zayrovi-validation-lock-')
        self.work = Path(self.tmp.name)/'work'; self.work.mkdir()
        (self.work/runner.MARKER).write_text(json.dumps(dict(kind='G1_TEST_SOURCE_COPY',source_root=str(ROOT),files={})))
    def tearDown(self):
        self.tmp.cleanup()
    def test_concurrent_worktree_run_refused_before_harness_copy_or_application_boot(self):
        with (self.work/'.g1-validation.lock').open('a') as lock:
            fcntl.flock(lock.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
            with patch.object(runner, '_run_locked') as inner:
                with self.assertRaisesRegex(ValueError, 'VALIDATION_ALREADY_RUNNING_IN_WORKTREE'):
                    runner.run(self.work, self.work/'must-not-be-created')
                inner.assert_not_called()
        self.assertFalse((self.work/'must-not-be-created').exists())
    def test_lock_released_after_failure_and_next_run_is_possible(self):
        with patch.object(runner, '_run_locked', side_effect=RuntimeError('injected failure')):
            with self.assertRaisesRegex(RuntimeError, 'injected failure'):
                runner.run(self.work, self.work/'unused')
        with patch.object(runner, '_run_locked', return_value={'exit_code':0}) as inner:
            self.assertEqual(runner.run(self.work,self.work/'unused'), {'exit_code':0})
            inner.assert_called_once()

if __name__ == '__main__':
    unittest.main()
