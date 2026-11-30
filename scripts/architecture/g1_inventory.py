#!/usr/bin/env python3
"""Source-only G1 candidate inventory. No JS/TS execution or environment reads.
Regex evidence is a navigation aid, NOT a runtime route/SQL/authorization graph.
Computed paths, generic resources, inherited middleware, imports via aliases,
transactions and semantic data ownership always require targeted review.
"""
import argparse
import csv
import json
from pathlib import Path
import re
import subprocess

from g1_baseline import digest

DOMAIN_PREFIXES = [
    ('src/catalogue/', 'IS04'), ('src/inventory/', 'IS05'),
    ('src/purchasing/', 'IS06'), ('src/arrival-ingestion/', 'IS07'),
    ('src/shipping/', 'IS07'), ('src/crm/', 'IS08'),
    ('src/zayrovix/', 'IS09'), ('src/zsourcing/', 'IS09'),
    ('src/sbase/', 'IS09'), ('src/ocerex/', 'IS09'),
    ('src/aywebs/', 'IS10'), ('src/magazine/', 'IS11'),
    ('src/social-commerce/', 'IS11'), ('src/finance/', 'IS03'),
    ('src/ai-core/', 'IS14'), ('src/ai-observability/', 'IS14'),
    ('src/analytics/', 'IS01'),
]

def domain(path):
    return next((system for prefix, system in DOMAIN_PREFIXES if path.startswith(prefix)), 'MIXED_OR_SUPPORT_REVIEW_REQUIRED')


def scan(root, output):
    root, output = Path(root).resolve(), Path(output).resolve()
    if output.exists():raise ValueError('NEW_INVENTORY_OUTPUT_REQUIRED')
    names = sorted(set(subprocess.check_output(['git','ls-files','--cached','--others','--exclude-standard','-z'],cwd=root).decode().split('\0'))-{''})
    files=[];imports=[];routes=[];sql=[];functions=[];effects=[]
    for name in names:
        path=root/name
        if path.suffix not in ('.ts','.tsx','.mjs','.js') or not path.is_file() or path.is_symlink():continue
        if not any(name.startswith(p) for p in ('src/','shared/','client/src/admin/','web/runtime/','scripts/','apps/mobile/src/api/')):continue
        text=path.read_text(encoding='utf-8');owner=domain(name)
        files.append(dict(path=name,sha256=digest(path),lines=len(text.splitlines()),system_candidate=owner,classification='STATIC_SOURCE_NOT_DEPLOYMENT'))
        def line(pos):return text.count('\n',0,pos)+1
        # Import-from and side-effect import literals; aliases remain unresolved.
        for m in re.finditer(r'''(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s*)['"]([^'"\n]+)['"]''',text):
            spec=m.group(1);resolved='EXTERNAL_OR_ALIAS';target_domain='REVIEW_REQUIRED'
            if spec.startswith('.'):
                base=(path.parent/spec)
                for candidate in [base,Path(str(base)+'.ts'),Path(str(base)+'.tsx'),Path(str(base)+'.mjs'),Path(str(base)+'.js'),base/'index.ts',base/'index.tsx']:
                    if candidate.is_file() and candidate.resolve().is_relative_to(root):
                        resolved=str(candidate.resolve().relative_to(root));target_domain=domain(resolved);break
            imports.append(dict(source=name,line=line(m.start()),specifier=spec,resolved=resolved,source_system_candidate=owner,target_system_candidate=target_domain,status='STATIC_LITERAL_IMPORT_NOT_CALL_GRAPH'))
        for m in re.finditer(r'''\b([A-Za-z_$][\w$]*)\.(get|post|put|patch|delete|use|all)\(\s*['"]([^'"\n]+)['"]''',text):
            receiver,verb,pattern=m.groups()
            if receiver not in ('router','app') and not receiver.lower().endswith('router'):continue
            window=text[m.end():m.end()+420]
            guard_tokens=sorted(set(re.findall(r'\b(?:require\w+|can\w*|hasPermission|servePrivateDocument)\b',window)))
            routes.append(dict(source=name,line=line(m.start()),receiver=receiver,method=verb.upper(),path_literal=pattern,nearby_guard_tokens=';'.join(guard_tokens),system_candidate=owner,review='GUARD_TOKENS_ARE_HINTS_ONLY; inherited/multi-line/generic middleware and mount composition unresolved'))
        for m in re.finditer(r'''\b(CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?|INSERT(?:\s+OR\s+\w+)?\s+INTO|UPDATE|DELETE\s+FROM|ALTER\s+TABLE|FROM|JOIN|REFERENCES)\s+["`\[]?([A-Za-z_][A-Za-z0-9_]*)''',text,re.I):
            operation=' '.join(m.group(1).upper().split());table=m.group(2)
            sql.append(dict(source=name,line=line(m.start()),operation=operation,table_candidate=table,system_candidate=owner,evidence='REGEX_CANDIDATE_MAY_INCLUDE_COMMENTS_OR_NON_SQL; dynamic identifiers not resolved'))
        for m in re.finditer(r'\b(export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(',text):
            functions.append(dict(source=name,line=line(m.start()),symbol=m.group(2),exported=bool(m.group(1)),system_candidate=owner,status='NAMED_FUNCTION_ONLY; arrows/classes/closures are not exhaustively indexed'))
        patterns={'TIMER_OR_SCHEDULER':r'\b(?:setInterval|setTimeout|cron\.schedule)\s*\(', 'FILE_ACCESS':r'\b(?:readFileSync|writeFileSync|createReadStream|createWriteStream|unlinkSync|mkdirSync|servePrivateDocument)\s*\(', 'TRANSACTION':r'\b(?:withSavepoint|transaction)\s*\(|\b(?:SAVEPOINT|BEGIN\s+TRANSACTION)\b', 'NETWORK_OR_PROVIDER':r'\b(?:fetch|axios\.(?:get|post)|dispatchPushNotifications|sendMail)\s*\(', 'AUTHORIZATION':r'\b(?:requireAdmin|requireErpPermission|requireCatalogue|hasPermission|canEmployee)\s*\('}
        for kind,pattern in patterns.items():
            for m in re.finditer(pattern,text):effects.append(dict(source=name,line=line(m.start()),kind=kind,symbol=m.group(0).strip(' ('),system_candidate=owner,status='STATIC_HINT_REQUIRES_CONTEXT_REVIEW'))
    output.mkdir(parents=True)
    results={'source-files':files,'imports':imports,'route-candidates':routes,'sql-candidates':sql,'named-functions':functions,'side-effect-candidates':effects}
    for name,rows in results.items():
        (output/(name+'.json')).write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
        if rows:
            with (output/(name+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
                writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
    summary=dict(counts={k:len(v) for k,v in results.items()},runtime_verified=False,live_database_inspected=False,
                 limitations=['Regex may match comments and non-SQL text; no automatic ownership/permission verdict.', 'Dynamic routes, generic resource loops, aliases and inherited middleware require review.', 'Named function declarations are not a full function inventory.', 'No application imports, DB constructor, environment, secrets, provider or HTTP execution.'])
    (output/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');return summary


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--root',type=Path,default=Path.cwd());p.add_argument('--output',type=Path,required=True)
    a=p.parse_args();print(json.dumps(scan(a.root,a.output),indent=2))
