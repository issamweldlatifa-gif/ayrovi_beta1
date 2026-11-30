"""Static inventory contract tests: no application imports or execution."""
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[2]
TOOL=ROOT/'scripts/architecture/g1_inventory.py'

class Inventory(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(prefix='zayrovi-g1-inventory-');self.root=Path(self.tmp.name);self.repo=self.root/'repo';self.repo.mkdir();subprocess.run(['git','init','-q'],cwd=self.repo,check=True)
        (self.repo/'src/crm').mkdir(parents=True);(self.repo/'src/catalogue').mkdir(parents=True)
        (self.repo/'.gitignore').write_text('src/crm/ignored.ts\n.env\n')
        (self.repo/'src/catalogue/service.ts').write_text('export function readProduct() { return null; }')
        (self.repo/'src/crm/routes.ts').write_text('''import { readProduct } from '../catalogue/service';
export function example() {
router.get('/parties', requireAdmin(db), () => {});
router.post(variablePath, callback);
const query = `SELECT * FROM crm360_parties JOIN products p ON p.id=x`;
const ddl = `CREATE TABLE IF NOT EXISTS example_table (id TEXT)`;
withSavepoint(db, 'fixture', () => {});
setInterval(() => {}, 1);
}''')
        (self.repo/'src/crm/ignored.ts').write_text("router.get('/secret-fixture', callback)")
        self.output=self.root/'output'
    def tearDown(self):self.tmp.cleanup()
    def run_tool(self):return subprocess.run(['python',str(TOOL),'--root',str(self.repo),'--output',str(self.output)],capture_output=True,text=True)
    def read(self,n):return json.loads((self.output/(n+'.json')).read_text())
    def test_literals_are_candidates_dynamic_routes_not_claimed(self):
        r=self.run_tool();self.assertEqual(r.returncode,0,r.stderr)
        routes=self.read('route-candidates');self.assertEqual([x['path_literal'] for x in routes],['/parties'])
        self.assertIn('requireAdmin',routes[0]['nearby_guard_tokens']);self.assertIn('HINTS_ONLY',routes[0]['review'])
        self.assertFalse(self.read('summary')['runtime_verified'])
    def test_import_cross_domain_and_source_hash(self):
        r=self.run_tool();self.assertEqual(r.returncode,0,r.stderr)
        edge=self.read('imports')[0];self.assertEqual(edge['source_system_candidate'],'IS08');self.assertEqual(edge['target_system_candidate'],'IS04')
        source=next(x for x in self.read('source-files') if x['path'].endswith('crm/routes.ts'))
        self.assertEqual(source['sha256'],hashlib.sha256((self.repo/source['path']).read_bytes()).hexdigest())
    def test_sql_and_effects_are_marked_and_ignored_files_absent(self):
        r=self.run_tool();self.assertEqual(r.returncode,0,r.stderr)
        self.assertEqual(len(self.read('source-files')),2)
        self.assertTrue(any(x['table_candidate']=='crm360_parties' for x in self.read('sql-candidates')))
        self.assertEqual({x['kind'] for x in self.read('side-effect-candidates')},{'AUTHORIZATION','TRANSACTION','TIMER_OR_SCHEDULER'})
    def test_existing_output_never_overwritten(self):
        self.assertEqual(self.run_tool().returncode,0);before=(self.output/'summary.json').read_bytes()
        self.assertNotEqual(self.run_tool().returncode,0);self.assertEqual((self.output/'summary.json').read_bytes(),before)

if __name__=='__main__':unittest.main()
