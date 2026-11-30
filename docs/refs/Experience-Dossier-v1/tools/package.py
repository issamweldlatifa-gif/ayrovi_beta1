#!/usr/bin/env python3
"""Package ONLY the local design dossier; never imports or modifies production code.
Usage: python3 tools/package.py --output /path/outside/dossier/ZAYROVI-Experience-Dossier-v1.zip
Creates MANIFEST.json inside the dossier and an archive seal beside the ZIP.
"""
from pathlib import Path
import argparse,hashlib,json,zipfile
R=Path(__file__).resolve().parents[1]
a=argparse.ArgumentParser();a.add_argument('--output',required=True);args=a.parse_args();out=Path(args.output).resolve()
if R==out.parent or R in out.parents:raise SystemExit('Choose output outside the design dossier to avoid self-inclusion.')
qa=json.loads((R/'content/qa-results.json').read_text());static=json.loads((R/'content/static-validation.json').read_text());assert qa['summary']['failed']==static['summary']['failed']==0
files=sorted(p for p in R.rglob('*')if p.is_file()and '__pycache__'not in p.parts and p.name!='MANIFEST.json'and p.suffix not in {'.zip','.pyc'})
manifest={'scope':'Design/research/prototype only — not a production checkout or deployment bundle','algorithm':'sha256','excludes':['MANIFEST.json (self-reference)','__pycache__','*.pyc','*.zip'],'files':[{'path':str(p.relative_to(R)),'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}for p in files]}
(R/'MANIFEST.json').write_text(json.dumps(manifest,indent=2)+'\n');files.append(R/'MANIFEST.json');out.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=8)as z:
 for p in files:z.write(p,Path('ZAYROVI-Experience-Dossier-v1')/p.relative_to(R))
with zipfile.ZipFile(out)as z:
 assert z.testzip()is None
 for e in manifest['files']:
  b=z.read('ZAYROVI-Experience-Dossier-v1/'+e['path']);assert len(b)==e['bytes']and hashlib.sha256(b).hexdigest()==e['sha256']
seal={'name':out.name,'bytes':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'md5':hashlib.md5(out.read_bytes()).hexdigest(),'archiveFiles':len(files),'manifestEntries':len(manifest['files']),'browser':qa['summary'],'static':static['summary'],'crcAndManifestReadback':'PASS'}
out.with_suffix('.seal.json').write_text(json.dumps(seal,indent=2)+'\n');print(json.dumps(seal,indent=2))
