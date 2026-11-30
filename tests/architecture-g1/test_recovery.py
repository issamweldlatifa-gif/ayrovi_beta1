"""G1 tooling tests only. All DB/files/repos are synthetic and temporary."""
import importlib.util
import json
import os
from pathlib import Path
import random
import sqlite3
import subprocess
import tempfile
import unittest
import zipfile

ROOT = Path(__file__).resolve().parents[2]

def module(name, filename):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts/architecture' / filename)
    value = importlib.util.module_from_spec(spec);spec.loader.exec_module(value);return value

baseline = module('baseline', 'g1_baseline.py')
runtime = module('runtime', 'g1_runtime_recovery.py')

class SourceRecovery(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='zayrovi-g1-source-test-')
        self.root = Path(self.tmp.name);self.repo = self.root / 'source';self.repo.mkdir()
        self.git('init', '-q')
        (self.repo / '.gitignore').write_text('.env\n.cache/\n')
        (self.repo / 'present.txt').write_bytes(b'before\r\n')
        (self.repo / 'deleted.txt').write_text('tracked then absent')
        (self.repo / 'run.sh').write_text('#!/bin/sh\necho fixture\n');os.chmod(self.repo / 'run.sh', 0o755)
        self.git('add', '.')
        self.git('-c', 'user.name=G1 test fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'synthetic fixture only')
        (self.repo / 'present.txt').write_bytes(b'staged\r\n');self.git('add', 'present.txt')
        (self.repo / 'present.txt').write_bytes(b'unstaged after stage\r\n')
        (self.repo / 'deleted.txt').unlink()
        (self.repo / 'new.bin').write_bytes(random.Random(42).randbytes(2300))
        (self.repo / '.env').write_text('SYNTHETIC_SECRET=excluded')
        self.bundle = self.root / 'bundle'

    def tearDown(self):self.tmp.cleanup()
    def git(self, *args):return subprocess.check_output(['git', *args], cwd=self.repo, stderr=subprocess.DEVNULL)
    def capture(self):return baseline.capture(self.repo, self.bundle, part_bytes=1024)

    def test_dirty_and_untracked_bytes_modes_absences_and_git_preserved(self):
        old_index=baseline.digest(self.repo/'.git/index');old_diff=self.git('diff','HEAD','--binary')
        m=self.capture();r=baseline.restore(self.bundle,self.root/'restored')
        self.assertEqual((self.root/'restored/present.txt').read_bytes(),b'unstaged after stage\r\n')
        self.assertFalse((self.root/'restored/deleted.txt').exists())
        self.assertFalse((self.root/'restored/.env').exists())
        self.assertEqual(r['verified_absences'],1)
        self.assertTrue(r['modes_verified']);self.assertFalse(r['application_boot_tested'])
        self.assertEqual(baseline.digest(self.repo/'.git/index'),old_index);self.assertEqual(self.git('diff','HEAD','--binary'),old_diff)
        self.assertGreater(len(m['parts']),1)
        self.assertEqual(self.git('diff','--cached','--binary'),(self.bundle/'index.patch').read_bytes())

    def test_restore_refuses_existing_directory(self):
        self.capture();destination=self.root/'exists';destination.mkdir();(destination/'keep').write_text('keep')
        with self.assertRaisesRegex(ValueError,'MUST_NOT_EXIST'):baseline.restore(self.bundle,destination)
        self.assertEqual((destination/'keep').read_text(),'keep')

    def test_capture_existing_output_refused(self):
        self.capture()
        with self.assertRaises(ValueError):self.capture()

    def test_source_symlink_refused(self):
        (self.repo/'link').symlink_to(self.repo/'present.txt')
        with self.assertRaisesRegex(ValueError,'SYMLINK'):self.capture()

    def test_nonignored_output_in_repo_refused(self):
        with self.assertRaisesRegex(ValueError,'MUST_BE_IGNORED'):baseline.capture(self.repo,self.repo/'unsafe')

    def test_modified_archive_refused_before_restore(self):
        m=self.capture();p=self.bundle/m['parts'][0]['name'];p.write_bytes(p.read_bytes()+b'tamper')
        with self.assertRaisesRegex(ValueError,'CHECKSUM'):baseline.restore(self.bundle,self.root/'restore')
        self.assertFalse((self.root/'restore').exists())

    def test_missing_part_refused(self):
        m=self.capture();(self.bundle/m['parts'][0]['name']).unlink()
        with self.assertRaises(FileNotFoundError):baseline.verify(self.bundle)

    def test_duplicate_manifest_source_refused(self):
        m=self.capture();m['files'].append(m['files'][0]);(self.bundle/'baseline.json').write_text(json.dumps(m))
        with self.assertRaisesRegex(ValueError,'DUPLICATE'):baseline.verify(self.bundle)

    def test_manifest_path_escape_refused(self):
        m=self.capture();m['files'][0]['path']='../outside';(self.bundle/'baseline.json').write_text(json.dumps(m))
        with self.assertRaisesRegex(ValueError,'UNSAFE'):baseline.verify(self.bundle)

    def test_archive_symlink_refused_even_with_matching_part_hash(self):
        m=self.capture();p=self.bundle/m['parts'][0]['name']
        with zipfile.ZipFile(p,'a') as z:
            info=zipfile.ZipInfo('evil-link');info.create_system=3;info.external_attr=0o120777<<16;z.writestr(info,'../../escape')
        m['parts'][0].update(sha256=baseline.digest(p),bytes=p.stat().st_size);(self.bundle/'baseline.json').write_text(json.dumps(m))
        with self.assertRaisesRegex(ValueError,'ARCHIVE_MEMBER'):baseline.verify(self.bundle)

    def test_restore_symlink_ancestor_refused(self):
        self.capture();(self.root/'alias').symlink_to(self.root,target_is_directory=True)
        with self.assertRaisesRegex(ValueError,'UNSAFE'):baseline.restore(self.bundle,self.root/'alias'/'destination')

class RuntimeRecovery(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(prefix='zayrovi-g1-db-test-');self.root=Path(self.tmp.name)
        self.dbfile=self.root/'fixture.sqlite';self.files=self.root/'private-files';self.files.mkdir(mode=0o700)
        (self.files/'proof.bin').write_bytes(b'private synthetic attachment\x00\xff')
        self.db=sqlite3.connect(self.dbfile);self.db.execute('PRAGMA journal_mode=WAL');self.db.execute('PRAGMA wal_autocheckpoint=0');self.db.execute('PRAGMA foreign_keys=ON')
        self.db.executescript('CREATE TABLE products(id TEXT PRIMARY KEY, name TEXT, price_minor INTEGER); CREATE TABLE orders(id TEXT PRIMARY KEY, product_id TEXT REFERENCES products(id)); CREATE TABLE records(id INTEGER PRIMARY KEY AUTOINCREMENT, value BLOB); CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT); CREATE TABLE files(id TEXT PRIMARY KEY, relative_path TEXT);')
        self.db.execute('INSERT INTO products VALUES(?,?,?)',('product-fixture','Synthetic product',7950))
        self.db.execute('INSERT INTO orders VALUES(?,?)',('order-fixture','product-fixture'))
        self.db.executemany('INSERT INTO records(value) VALUES(?)',[(b'blob\x00\xff',),(None,),(b'blob\x00\xff',)])
        self.db.execute('INSERT INTO settings VALUES(?,?)',('cms-test','fixture CMS setting'))
        self.db.execute('INSERT INTO files VALUES(?,?)',('file-fixture','proof.bin'));self.db.commit()
        self.bundle=self.root/'bundle'

    def tearDown(self):self.db.close();self.tmp.cleanup()
    def capture(self):return runtime.capture(self.dbfile,self.files,self.bundle,quiescent=True)

    def test_wal_all_rows_blobs_duplicates_files_and_two_reopens(self):
        self.assertTrue(Path(str(self.dbfile)+'-wal').stat().st_size>0)
        before=runtime.fingerprint(self.db);files_before=runtime.files_manifest(self.files)
        self.capture();result=runtime.restore(self.bundle,self.root/'restored')
        self.assertEqual(result['integrity'],'ok');self.assertTrue(result['all_row_multisets_and_files_verified'])
        restored=runtime.readonly(self.root/'restored/database.sqlite')
        try:
            ref=restored.execute('SELECT relative_path FROM files').fetchone()[0]
            self.assertEqual((self.root/'restored/files'/ref).read_bytes(),(self.files/'proof.bin').read_bytes())
            self.assertEqual(runtime.fingerprint(restored),before)
        finally:restored.close()
        self.assertEqual(runtime.fingerprint(self.db),before);self.assertEqual(runtime.files_manifest(self.files),files_before)
        self.assertFalse(result['production_tested']);self.assertFalse(result['application_boot_tested'])

    def test_quiescence_not_assumed(self):
        with self.assertRaisesRegex(ValueError,'CONFIRMATION'):runtime.capture(self.dbfile,self.files,self.bundle)
        self.assertFalse(self.bundle.exists())

    def test_missing_database_not_created(self):
        missing=self.root/'missing.sqlite'
        with self.assertRaisesRegex(ValueError,'EXISTING'):runtime.capture(missing,self.files,self.bundle,quiescent=True)
        self.assertFalse(missing.exists())

    def test_corrupt_database_refused(self):
        p=self.root/'bad.sqlite';p.write_bytes(b'not sqlite')
        with self.assertRaises(sqlite3.DatabaseError):runtime.capture(p,self.files,self.bundle,quiescent=True)

    def test_foreign_key_violation_not_repaired_or_accepted(self):
        self.db.execute('PRAGMA foreign_keys=OFF');self.db.execute("INSERT INTO orders VALUES('bad','missing')");self.db.commit()
        with self.assertRaisesRegex(ValueError,'FOREIGN_KEYS'):self.capture()
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM orders WHERE id='bad'").fetchone()[0],1)

    def test_attachment_tamper_detected(self):
        self.capture();(self.bundle/'files/proof.bin').write_bytes(b'changed')
        with self.assertRaisesRegex(ValueError,'BYTES'):runtime.restore(self.bundle,self.root/'restored')
        self.assertFalse((self.root/'restored').exists())

    def test_database_tamper_detected(self):
        self.capture();(self.bundle/'database.sqlite').write_bytes(b'tamper')
        with self.assertRaisesRegex(ValueError,'BYTES'):runtime.verify(self.bundle)

    def test_restore_refuses_existing_live_path(self):
        self.capture()
        with self.assertRaisesRegex(ValueError,'NEW_ISOLATED'):runtime.restore(self.bundle,self.root)
        self.assertTrue(self.dbfile.exists())

    def test_attachment_symlink_refused(self):
        (self.files/'link').symlink_to(self.dbfile)
        with self.assertRaisesRegex(ValueError,'SYMLINK'):self.capture()

    def test_output_inside_attachment_root_refused(self):
        with self.assertRaisesRegex(ValueError,'OVERLAPS'):runtime.capture(self.dbfile,self.files,self.files/'bundle',quiescent=True)

if __name__=='__main__':unittest.main()
