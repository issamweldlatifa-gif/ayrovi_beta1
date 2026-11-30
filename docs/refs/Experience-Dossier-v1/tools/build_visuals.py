#!/usr/bin/env python3
"""Original vector diagrams and product silhouettes; no vendor UI/assets copied."""
from pathlib import Path
import json,html,math
R=Path(__file__).resolve().parents[1]
def svg(path,body,w=800,h=400):
 (R/path).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img"><rect width="100%" height="100%" fill="#f2f2ee"/>{body}</svg>')
def text(x,y,t,size=12,color='#0a0a0a',anchor='start'):
 return f'<text x="{x}" y="{y}" font-family="Arial,sans-serif" font-size="{size}" fill="{color}" text-anchor="{anchor}">{html.escape(t)}</text>'
svg('assets/mark.svg','<rect width="64" height="64" rx="14" fill="#0a0a0a"/><path d="M15 18h33L18 45h31" fill="none" stroke="white" stroke-width="5"/>',64,64)
body='<rect width="600" height="450" fill="#0a0a0a"/>'
for i in range(16):
 a=i*math.pi/8;x=300+173*math.cos(a);y=218+173*math.sin(a)
 body+=f'<path d="M300 218L{x} {y}" stroke="#474742"/><circle cx="{x}" cy="{y}" r="23" fill="#0a0a0a" stroke="#bbbbae"/>'+text(x,y+4,f'{i+1:02}',11,'#eeeeea','middle')
body+='<circle cx="300" cy="218" r="63" fill="#0a0a0a" stroke="#efefe8"/>'+text(300,212,'ONE IDENTITY',12,'#fff','middle')+text(300,233,'EXPLICIT ACCESS',9,'#babaae','middle')
svg('assets/ecosystem.svg',body,600,450)
product=['<path d="M130 110h140l17 165H113z" fill="#a5a598" stroke="#37372e" stroke-width="2"/><path d="M161 122V93c0-52 78-52 78 0v29" fill="none" stroke="#494938" stroke-width="8"/><path d="M131 145h140" stroke="#808071"/>','<path d="M90 210l44-12 25-66 58 17 12 31 65 36 22 28-23 18H100l-16-19z" fill="#c7c7bb" stroke="#45453b" stroke-width="2"/><path d="M94 240h213M163 166l53 20M155 181l54 20M146 195l53 20" stroke="#737368" stroke-width="5"/><path d="M96 259h201" stroke="#0a0a0a" stroke-width="6"/>','<path d="M159 73l-56 39 30 55 24-17v125h99V150l25 17 29-55-56-39-47 19z" fill="#d0cfc3" stroke="#505044" stroke-width="2"/><path d="M176 82c0 32 62 32 62 0M204 110v162" fill="none" stroke="#9c9b90" stroke-width="2"/>']
product.append('<path d="M120 152l50-83h70l48 83z" fill="#b2b1a3" stroke="#47473c" stroke-width="2"/><path d="M204 152v115" stroke="#555549" stroke-width="8"/><ellipse cx="204" cy="274" rx="70" ry="10" fill="#555549"/>')
for i,p in enumerate(product):svg(f'assets/product-{i}.svg','<ellipse cx="202" cy="288" rx="120" ry="13" fill="#d7d7cb"/>'+p,400,320)
svg('assets/editorial.svg','<rect x="70" y="35" width="260" height="250" rx="3" fill="#d7d6cb"/><circle cx="190" cy="150" r="80" fill="#a1a092"/><path d="M70 250l190-190 70 70v155H70z" fill="#34342c"/>'+text(96,269,'Z. / MATERIAL STUDY',12,'#fff'),400,320)
patterns=[]
for name,title in [('record','Collection → object → review'),('table','Search · filter · compare · inspect'),('split','Keep context beside the evidence'),('reconcile','Evidence is not the agreement'),('timeline','Actor · reference · time · next action'),('publish','Draft ≠ preview ≠ confirmed schedule'),('mobile','Stable destinations, focused tasks'),('access','Explicit system + operation scope'),('compare','Baseline and proposal stay distinct'),('receive','Scan / manual entry → variance review')]:
 b=f'<view id="{name}" viewBox="0 0 800 260"/>'+text(26,31,title,17)+text(26,52,'ORIGINAL PATTERN STUDY · NOT A VENDOR SCREENSHOT',9,'#62625e')
 if name=='mobile':
  for i,t in enumerate(['HOME','TASK','REVIEW']):
   x=95+i*220;b+=f'<rect x="{x}" y="70" width="150" height="167" rx="16" fill="white" stroke="#444"/><rect x="{x+14}" y="91" width="80" height="9" fill="#111"/><rect x="{x+14}" y="117" width="122" height="63" fill="#e5e5dc"/><path d="M{x+14} 210h122" stroke="#111"/>'+text(x+18,198,t,9)
 else:
  b+='<rect x="26" y="72" width="748" height="163" rx="8" fill="white" stroke="#b6b6ac"/><rect x="40" y="86" width="86" height="135" rx="3" fill="#222"/>'
  if name in ['reconcile','compare','access','split']:
   for i in range(2):
    x=145+i*309;b+=f'<rect x="{x}" y="86" width="293" height="135" fill="#f2f2ec" stroke="#d9d9cf"/>'+text(x+13,107,['SOURCE / SCOPE','PROPOSAL / ACTION'][i],10)
    for y in [124,151,178]:b+=f'<path d="M{x+12} {y}h267" stroke="#bcbcb0"/>'
  else:
   for i,y in enumerate([91,124,157,190]):b+=f'<rect x="145" y="{y}" width="610" height="22" rx="3" fill="{["#e8e8df","#f2f2ed"][i%2]}"/>'+text(157,y+15,['Selected reference / current authority','State and evidence context','History with explicit ownership','Deliberate next step, never an implicit effect'][i],10)
 svg(f'assets/pattern-{name}.svg',b,800,260)
 patterns.append(name)
# Each reference points to its own standalone original pattern illustration.
p=R/'content/references.json';refs=json.loads(p.read_text())
for ref in refs:ref['visual']=('assets/pattern-'+ref['visual'].split('#')[-1]+'.svg') if '#' in ref['visual'] else ref['visual']
p.write_text(json.dumps(refs,ensure_ascii=False,indent=2)+'\n')
systems=json.loads((R/'content/dossier.json').read_text())['systems']
b=text(30,35,'INDEPENDENT SYSTEMS / EXPLICIT OWNER-TO-OWNER LINKS',18)+text(30,57,'Design relationship map — arrows are references/handoffs, never automatic permission inheritance.',12,'#62625e')
positions={s['key']:(30+(i%4)*280,90+(i//4)*118)for i,s in enumerate(systems)}
for i,s in enumerate(systems):
 x,y=positions[s['key']];b+=f'<rect x="{x}" y="{y}" width="260" height="96" rx="9" fill="white" stroke="#bdbdb3"/>'+text(x+15,y+23,s['id']+' / '+s['title'],14)+text(x+15,y+45,'References / handoffs to:',10,'#62625e')
 names=[next(z['title'] for z in systems if z['key']==k)for k in s['links']]
 b+=text(x+15,y+63,' · '.join(names[:3]),10)+text(x+15,y+80,' · '.join(names[3:]),10)
b+=text(30,600,'ONE IDENTITY ≠ ALL SYSTEM ACCESS. System and operation authorization must be checked at each handoff.',12)
svg('diagrams/cross-system.svg',b,1160,635)
b=text(30,35,'ADMIN / IDENTITY, MEMBERSHIP, SESSION, AUDIT',20)
for i,(t,c)in enumerate([('Identity','Who signed in?'),('Membership','Which independent system?'),('Operation','What action on this resource?'),('Session','Current, scoped, revocable?')]):
 x=30+i*272;b+=f'<rect x="{x}" y="80" width="244" height="145" rx="12" fill="white" stroke="#aaa"/>'+text(x+18,113,t,19)+text(x+18,145,c,12)+text(x+18,191,'Explicit review; no inferred grant',11,'#62625e')
 if i<3:b+=text(x+249,154,'→',18)
b+=text(30,270,'WEB: directory → membership difference → independent review → revocation impact → audit.',14)+text(30,299,'MOBILE: sign-in → authorized memberships → task → current action check → receipt / uncertainty.',14)+text(30,337,'A shared identity does not define token reuse, cross-origin trust, role inheritance or business permissions.',12,'#62625e')
svg('diagrams/identity-access.svg',b,1120,375)
print('Original assets and diagrams generated.')

# Original per-journey arrow maps, editable without a diagramming dependency.
for f in json.loads((R/'content/dossier.json').read_text())['flows']:
 b=text(30,32,f['title'],20)+text(30,55,'PROPOSED REVIEW JOURNEY — NOT AN EXECUTED PRODUCTION WORKFLOW',10,'#62625e')
 for i,(key,slug,label) in enumerate(f['steps']):
  x=30+i*258
  b+=f'<rect x="{x}" y="85" width="228" height="128" rx="10" fill="white" stroke="#aaa"/>'+text(x+14,109,f'{i+1:02} / '+key,12)
  # Wrap authored step labels into short lines.
  words=label.split();a=[];line=''
  for word in words:
   if len(line)+len(word)>28:a.append(line);line=word
   else:line=(line+' '+word).strip()
  if line:a.append(line)
  for j,line in enumerate(a):b+=text(x+14,140+j*17,line,12)
  b+=text(x+14,195,slug,10,'#62625e')
  if i<len(f['steps'])-1:b+=text(x+235,155,'→',18)
 b+=text(30,248,f['guard'],12)
 svg('diagrams/journey-'+f['id']+'.svg',b,max(1120,60+258*len(f['steps'])),280)
