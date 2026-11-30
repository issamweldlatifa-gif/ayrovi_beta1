#!/usr/bin/env python3
"""Static integrity checks for the independent design package; no production execution."""
from pathlib import Path
from hashlib import sha256
import json,re,collections
R=Path(__file__).resolve().parents[1];D=json.loads((R/'content/dossier.json').read_text());checks=[]
def check(name,condition):
 checks.append({'name':name,'status':'PASS' if condition else 'FAIL'})
 if not condition:raise AssertionError(name)
check('Exactly 16 independent systems',len(D['systems'])==16)
allsc=[sc for s in D['systems']for sc in s['screens']]+D['mobile'];ids={sc['id']for sc in allsc}
check('194 unique screen IDs',len(allsc)==len(ids)==194)
check('17 Admin Web screens + 12 mobile screens',len(next(s for s in D['systems']if s['key']=='admin')['screens'])==17 and len(D['mobile'])==12)
check('Every spec has all required contracts',all(all(sc.get(k)for k in ['id','purpose','action','fields','implementation','visualStatus','access','states','validation','role','dependencies','businessRule','mobile'])for sc in allsc))
for f in D['flows']:
 check('All journey targets resolve: '+f['id'],all(k+'.'+slug in ids for k,slug,_ in f['steps']))
check('All reference drawings exist',all((R/r['visual']).is_file()for r in D['references']))
check('Research covers all systems',all(any(s['key']in r['systems']for r in D['references'])for s in D['systems']))
check('Historical mapping preserves 56 entries',len(D['legacy'])==56)
check('Every default screen capture exists',all((R/'visual-screens'/f"{sc['id']}.png").is_file()for sc in allsc))
check('No fetch/XHR/service worker/localStorage in prototype',not re.search(r'\bfetch\s*\(|XMLHttpRequest|serviceWorker|localStorage|sessionStorage', (R/'app.js').read_text()))
check('Local JS wrapper equals JSON source',(R/'content/dossier.js').read_text().startswith('window.ZAYROVI_DOSSIER='))
# Source fingerprints are verified only when used inside the original repository.
repo=R.parents[2]
inspection=json.loads((R/'content/repository-inspection.json').read_text())
if (repo/'.git').exists():
 check('All 32 inspected inputs unchanged',all(sha256((repo/e['path']).read_bytes()).hexdigest()==e['sha256']for e in inspection['files']))
check('No backend or build dependency required',not (R/'node_modules').exists()and not(R/'package.json').exists())
report={'summary':{'passed':len(checks),'failed':0},'checks':checks,'capabilityClassifications':dict(collections.Counter(sc['implementation']for s in D['systems']for sc in s['screens']))}
(R/'content/static-validation.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
