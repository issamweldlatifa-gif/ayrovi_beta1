import { legacyStoryPreparation } from './fixtures/legacy-story-baseline';
import { prepareStoryMutation } from '../src/cms/storyMutation';
import express from 'express';
import request from 'supertest';
import { beforeEach,afterEach,it,expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import { QatafoDatabase } from '../src/db/database';
import { hashPassword,createAdminSession,sessionCookieName } from '../src/admin/auth';
import { mountIndependentSystems } from '../src/independent-systems/routes';
import { setMembership } from '../src/independent-systems/access';
import { createAdminRouter } from '../src/admin/routes';
import { createPublicRouter } from '../src/public/routes';
import { systemCapabilities } from '../shared/independentSystems';
import { revisionOf } from '../src/independent-systems/commands';
import { readSocialFeed } from '../src/social-commerce/feed';
import { readShareCard } from '../src/magazine/publicShare';
import { storySnapshot } from '../src/cms/stories';
const pass='SyntheticStories2026!',ph=hashPassword(pass),origin={Host:'stories.test',Origin:'http://stories.test'};
let db:QatafoDatabase,app:express.Express,legacy:{cookie:string;csrf:string};
const actor={id:'story-governor',name:'Explicit Story governor'};
type Session={cookie:string;csrf:string};
function mount(){app=express();app.use(express.json({limit:'10mb'}));mountIndependentSystems(app,db,true);app.use('/api/admin',createAdminRouter(db));app.use('/api/public',createPublicRouter(db));}
function grant(id:string,caps=systemCapabilities('cms')){setMembership(db,actor,{userId:id,systemKey:'cms',capabilities:caps,active:true,reason:'Explicit isolated Story test membership'});}
beforeEach(()=>{db=new QatafoDatabase(':memory:');const at=new Date().toISOString();for(const [id,role]of [['story-governor','SUPER_ADMIN'],['story-editor','CONTENT_MANAGER'],['story-orders','ORDER_MANAGER']])db.run('INSERT INTO admin_users(id,email,name,password_hash,role,active,created_at,updated_at) VALUES (?,?,?,?,?,1,?,?)',id,id+'@example.invalid',id,ph,role,at,at);mount();grant(actor.id);const sess=createAdminSession(db,db.get('SELECT * FROM admin_users WHERE id=?',actor.id),true);legacy={cookie:sessionCookieName()+'='+sess.token,csrf:sess.csrfToken};});
afterEach(()=>db.close());
async function login(id=actor.id):Promise<Session>{const r=await request(app).post('/api/systems/cms/auth/login').set(origin).send({email:id+'@example.invalid',password:pass});expect(r.status,JSON.stringify(r.body)).toBe(200);return {cookie:r.headers['set-cookie'][0].split(';')[0],csrf:r.body.data.csrfToken};}
const get=(s:Session,p:string)=>request(app).get('/api/systems/cms/operations/'+p).set('Cookie',s.cookie);
const cmd=(s:Session,name:string,input:any={},target?:any,key=randomUUID())=>request(app).post('/api/systems/cms/operations/commands/'+name).set(origin).set('Cookie',s.cookie).set('x-csrf-token',s.csrf).set('Idempotency-Key',key).send({input,...(target?{targetId:target.id,expectedRevision:target.revision}:{})});
const old=(method:'get'|'post'|'put'|'delete',p:string,input?:any)=>request(app)[method]('/api/admin/stories'+p).set('Cookie',legacy.cookie).set('x-csrf-token',legacy.csrf).send(input);
const base=()=>({title:'Story lifecycle fixture',media_type:'IMAGE',media_url:'/media/stories/coffee.jpg',publish_at:new Date(Date.now()-10000).toISOString()});
const editor=(product?:string)=>({version:1,slides:[{layout:product?'product':'cover',media:{kind:'image',url:'/media/stories/coffee.jpg'},title:{text:'Title',textAr:'عنوان'},caption:{text:'Caption'},...(product?{productId:product}:{})}]});
async function create(s:Session,input:any={}){const r=await cmd(s,'story.create',{...base(),...input});expect(r.status,JSON.stringify(r.body)).toBe(200);return (await get(s,'stories/'+r.body.data.id)).body.data;}
const effects=['stories','content_products','audit_logs','erp_audit_changes','erp_events','system_command_receipts'];
const rows=(tables=effects)=>Object.fromEntries(tables.map(t=>[t,db.all(`SELECT * FROM ${t} ORDER BY 1`)]));
function products(){return db.all<any>("SELECT id FROM products WHERE status='ACTIVE' AND visibility='CATALOG' AND final_price>0 ORDER BY id LIMIT 3").map(p=>p.id);}
async function pub(id:string){return request(app).get('/api/public/stories/'+id+'/editorial');}

it('creates, reads, updates and publishes the same bilingual editorial/product aggregate, preserving foreign domains',async()=>{
 const s=await login(),p=products(),foreign=rows(['products','orders','payments','inventory_stock_items','pricing_config']);expect(p.length).toBe(3);
 let r=await create(s,{category:'STYLE',description:'Summary',title_ar:'عنوان',description_ar:'وصف',secondary_images:['/media/stories/inside.jpg'],product_ids:p.slice(0,2),editorial:editor(p[1]),priority:2.6});
 expect(r.status).toBe('DRAFT');expect(r.priority).toBe(3);expect(r.product_id).toBe(p[0]);expect(r.product_ids).toEqual(p.slice(0,2));expect(r.revision).toBe(revisionOf(storySnapshot(db,r.id)));expect((await pub(r.id)).status).toBe(404);
 const json=r.editorial_json;expect((await cmd(s,'story.update',{title:'Edited draft'},r)).status).toBe(200);r=(await get(s,'stories/'+r.id)).body.data;expect(r.editorial_json).toBe(json);expect(r.title_ar).toBe('عنوان');
 expect((await cmd(s,'story.publish',{},r)).status).toBe(200);const published=await pub(r.id);expect(published.status).toBe(200);expect(published.body.data.editorial).toEqual(editor(p[1]));expect(published.body.data.products.map((x:any)=>x.id)).toEqual(p.slice(0,2));
 const gallery=await request(app).get('/api/public/stories');const card=gallery.body.data.find((x:any)=>x.id===r.id);expect(card.title).toBe('Edited draft');expect(card).not.toHaveProperty('editorial_json');expect(card.products.map((x:any)=>x.id)).toEqual(p.slice(0,2));expect(rows(Object.keys(foreign))).toEqual(foreign);
});
it('compares old and new normalized fields, links, raw editorial, publication and EXPIRED archival without deleting either route',async()=>{
 const s=await login(),p=products(),input={...base(),title:'Shared validator',title_ar:'عربي',category:'STYLE',secondary_images:['/media/stories/inside.jpg'],product_ids:[p[1],p[0]],editorial:editor(p[0]),priority:4.7,expires_at:null,cta:'Découvrir',target_url:'/stories'};
 const a=await old('post','',{...input,status:'DRAFT'});expect(a.status,JSON.stringify(a.body)).toBe(201);const b=await create(s,input);
 const normalize=(r:any)=>{const {id,created_at,updated_at,product_links,...rest}=storySnapshot(db,r.id);return {...rest,product_links:product_links.map(({product_id,sort_order}:any)=>({product_id,sort_order}))};};expect(normalize(a.body.data)).toEqual(normalize(b));
 await old('put','/'+a.body.data.id,{status:'PUBLISHED'}).expect(200);await cmd(s,'story.publish',{},b).expect(200);
 const pa=(await pub(a.body.data.id)).body.data,pb=(await pub(b.id)).body.data;delete pa.id;delete pb.id;expect(pa).toEqual(pb);
 await old('delete','/'+a.body.data.id).expect(200);const detail=(await get(s,'stories/'+b.id)).body.data;await cmd(s,'story.archive',{},detail).expect(200);expect(normalize(a.body.data)).toEqual(normalize(b));expect(db.get('SELECT id FROM stories WHERE id=?',b.id)).toBeTruthy();expect((await pub(b.id)).status).toBe(404);
});
it('preserves SCHEDULED behavior (no invented worker), future PUBLISHED window, expiry and null-expiry semantics',async()=>{
 const s=await login(),future=new Date(Date.now()+3600000).toISOString();let r=await create(s);
 await cmd(s,'story.schedule',{publish_at:future},r).expect(200);r=(await get(s,'stories/'+r.id)).body.data;expect(r.status).toBe('SCHEDULED');expect((await pub(r.id)).status).toBe(404);
 await cmd(s,'story.publish',{},r).expect(200);r=(await get(s,'stories/'+r.id)).body.data;expect(r.publish_at).toBe(future);expect((await pub(r.id)).status).toBe(404);
 await cmd(s,'story.update',{publish_at:new Date(Date.now()-20000).toISOString(),expires_at:new Date(Date.now()-5000).toISOString()},r).expect(200);r=(await get(s,'stories/'+r.id)).body.data;expect((await pub(r.id)).status).toBe(404);expect(r.status).toBe('PUBLISHED');
 await cmd(s,'story.update',{expires_at:null},r).expect(200);expect((await pub(r.id)).status).toBe(200);r=(await get(s,'stories/'+r.id)).body.data;
 await cmd(s,'story.schedule',{publish_at:r.publish_at},r).expect(200);expect((await pub(r.id)).status).toBe(404); // legacy SCHEDULED with past time still is not PUBLISHED
});
it.each([
 {status:'PUBLISHED'}, {final_price:1}, {editorial_json:'{}'}, {media_type:'AUDIO'}, {publish_at:'2026-02-30T12:00'},
 {expires_at:'2000-01-01T00:00:00Z'}, {editorial:{version:99,slides:[]}}, {product_ids:['missing']}, {product_ids:42}, {priority:'bad'}, {secondary_images:{}}, {title:{bad:true}},
])('rejects invalid or foreign-owned Story input without row/link/audit/receipt effects: %j',async input=>{
 const s=await login(),before=rows();const r=await cmd(s,'story.create',{...base(),...input});expect(r.status,JSON.stringify(r.body)).toBe(400);expect(rows()).toEqual(before);
});
it('rejects mismatched product slides, preserves explicit list precedence and detects link-only legacy edits',async()=>{
 const s=await login(),p=products(),before=rows();await cmd(s,'story.create',{...base(),product_ids:[p[0]],editorial:editor(p[1])}).expect(400);expect(rows()).toEqual(before);
 let r=await create(s,{product_ids:[p[0],p[1]],editorial:editor(p[1])});await cmd(s,'story.update',{product_ids:[p[0]]},r).expect(400);
 db.run("UPDATE content_products SET sort_order=sort_order+10 WHERE content_kind='story' AND content_id=?",r.id);
 await cmd(s,'story.update',{title:'Would overwrite link change'},r).expect(409);r=(await get(s,'stories/'+r.id)).body.data;await cmd(s,'story.update',{title:'After explicit reread'},r).expect(200);
});
it.each(['/uploads/invoices/secret.pdf','/uploads/deposits/secret.png','/uploads/%69nvoices/secret.png','/private/documents/a.png','/api/admin/private/a.png','https://stories.test/uploads/invoices/secret.png'])('does not introduce or publicly expose private media %s',async url=>{
 const s=await login(),before=rows();await cmd(s,'story.create',{...base(),media_url:url}).expect(400);expect(rows()).toEqual(before);
 // An existing historical writer may have stored an unsafe reference. Guard the
 // public projection as well; do not rewrite/delete the stored legacy record.
 const r=await create(s);db.run("UPDATE stories SET media_url=?,status='PUBLISHED' WHERE id=?",url,r.id);expect((await pub(r.id)).status).toBe(404);expect((await request(app).get('/api/public/stories')).body.data.some((x:any)=>x.id===r.id)).toBe(false);expect((await request(app).get('/api/public/home')).body.data.stories.some((x:any)=>x.id===r.id)).toBe(false);
 const feed=readSocialFeed(db,'stories',undefined);expect(feed.items.some(x=>x.id===r.id)).toBe(false);expect(readShareCard(db,'story',r.id,new Date().toISOString())?.image||'').toBe('');
 expect(db.get<any>('SELECT media_url FROM stories WHERE id=?',r.id).media_url).toBe(url);
});
it('checks secondary and nested editorial media, while retaining valid Cloudinary video normalization',async()=>{
 const s=await login();await cmd(s,'story.create',{...base(),secondary_images:['/uploads/invoices/s.png']}).expect(400);const e=editor();e.slides[0].media.url='/uploads/deposits/s.png';await cmd(s,'story.create',{...base(),editorial:e}).expect(400);
 const r=await create(s,{media_type:'VIDEO',media_url:'https://player.cloudinary.com/embed/?cloud_name=demo&public_id=clips/story'});expect(r.media_url).toBe('https://res.cloudinary.com/demo/video/upload/clips/story.mp4');
});
it('requires current session, origin, CSRF, system membership, read AND resource-specific action authority',async()=>{
 const s=await login();const url='/api/systems/cms/operations/commands/story.create';await request(app).post(url).set(origin).send({input:base()}).expect(401);
 await request(app).post(url).set(origin).set('Cookie',s.cookie).send({input:base()}).expect(403);
 await request(app).post(url).set({...origin,Origin:'http://evil.invalid'}).set('Cookie',s.cookie).set('x-csrf-token',s.csrf).send({input:base()}).expect(403);
 grant('story-orders');const o=await login('story-orders');await cmd(o,'story.create',base()).expect(403);
 // ORDER_MANAGER has no legacy CMS grant. A news-only resource grant must not
 // become a Story grant. CONTENT_MANAGER's existing module authority is retained.
 const at=new Date().toISOString();for(const action of ['read','write'])db.run("INSERT INTO erp_role_permissions(id,role,module_key,action,resource_type,scope,granted,origin,created_at,updated_at) VALUES (?, 'ORDER_MANAGER','cms',?,'news','all',1,'MANUAL',?,?)",'story-news-'+action,action,at,at);
 await get(o,'news').expect(200);await get(o,'stories').expect(403);await cmd(o,'story.create',base()).expect(403);
 // No grants are created as a consequence of a denied operation.
 expect(db.get<any>('SELECT COUNT(*) n FROM system_command_receipts').n).toBe(0);
});
it('separates write, publish and archive capabilities, including edits of published/scheduled content and revoked replay',async()=>{
 const s=await login();let r=await create(s);grant(actor.id,['cms:read','cms:write']);const limited=await login();await cmd(limited,'story.publish',{},r).expect(403);await cmd(limited,'story.archive',{},r).expect(403);await cmd(limited,'story.update',{title:'Draft permitted'},r).expect(200);
 grant(actor.id);const all=await login();r=(await get(all,'stories/'+r.id)).body.data;await cmd(all,'story.publish',{},r).expect(200);
 grant(actor.id,['cms:read','cms:write']);const editorSession=await login();r=(await get(editorSession,'stories/'+r.id)).body.data;await cmd(editorSession,'story.update',{title:'Published edit denied'},r).expect(403);await cmd(editorSession,'story.draft',{},r).expect(403);
 grant(actor.id,['cms:read','cms:archive']);const archive=await login();r=(await get(archive,'stories/'+r.id)).body.data;await cmd(archive,'story.archive',{},r).expect(200);
});
it('replays one committed response, rejects changed-payload/key/stale revisions and denies revoked receipt replay',async()=>{
 const s=await login(),key=randomUUID(),input=base();const a=await cmd(s,'story.create',input,undefined,key);expect(a.status).toBe(200);const before=rows();const again=await cmd(s,'story.create',input,undefined,key);expect(again.status).toBe(200);expect(again.body.replayed).toBe(true);expect(again.body.data).toEqual(a.body.data);expect(rows()).toEqual(before);
 await cmd(s,'story.create',{...input,title:'Changed'},undefined,key).expect(409);
 const r=(await get(s,'stories/'+a.body.data.id)).body.data;await old('put','/'+r.id,{title:'Legacy changed revision'}).expect(200);await cmd(s,'story.update',{title:'Stale'},r).expect(409);
 grant(actor.id,['cms:read']);await cmd(s,'story.create',input,undefined,key).expect(401); // old session invalidated, receipt does not grant authority
});
it.each(['row','links','audit','audit-fields','receipt'])('rolls back mutation, ordered links, audit/events AND receipt when %s fails, then retries the same key safely',async failure=>{
 const s=await login(),p=products(),key=randomUUID(),input={...base(),product_ids:p.slice(0,2),editorial:editor(p[1])},before=rows();
 const table=failure==='row'?'stories':failure==='links'?'content_products':failure==='audit'?'audit_logs':failure==='audit-fields'?'erp_audit_changes':'system_command_receipts';db.run(`CREATE TEMP TRIGGER fail_story BEFORE INSERT ON ${table} BEGIN SELECT RAISE(ABORT,'synthetic Story failure'); END`);
 await cmd(s,'story.create',input,undefined,key).expect(409);expect(rows()).toEqual(before);db.run('DROP TRIGGER fail_story');await cmd(s,'story.create',input,undefined,key).expect(200);expect(db.get<any>('SELECT COUNT(*) n FROM system_command_receipts WHERE command_key=?',key).n).toBe(1);
});
it('accepts the existing bounded editorial document above the generic 64KB command limit',async()=>{
 const s=await login(),doc:any=editor();doc.slides[0].action='read';doc.article={cover:'',title:{text:'Article'},intro:{text:''},author:'QA',selectionTitle:{text:''},blocks:Array.from({length:20},()=>({type:'text',content:{text:'ع'.repeat(2900)}}))};expect(Buffer.byteLength(JSON.stringify(doc))).toBeGreaterThan(65536);const r=await create(s,{editorial:doc});expect(JSON.parse(r.editorial_json)).toEqual(doc);
});
it('retains product fallback, expiry, missing product suppression, and archive remains possible for a now-invalid reference',async()=>{
 const s=await login(),p=products(),r=await create(s,{content_mode:'shoppable',product_id:p[0]});expect(r.product_ids).toEqual([]);await cmd(s,'story.publish',{},r).expect(200);expect((await pub(r.id)).body.data.products[0].id).toBe(p[0]);db.run("UPDATE products SET status='ARCHIVED' WHERE id=?",p[0]);expect((await pub(r.id)).body.data.products).toEqual([]);const current=(await get(s,'stories/'+r.id)).body.data;await cmd(s,'story.archive',{},current).expect(200);
});
it('reopens an isolated file DB twice and reconciles a committed lost response without overwriting a newer Story',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'story-reopen-')),file=path.join(root,'fixture.sqlite'),restored=path.join(root,'restored-new.sqlite');
 try{
  db.close();db=new QatafoDatabase(file);const at=new Date().toISOString();db.run('INSERT INTO admin_users(id,email,name,password_hash,role,active,created_at,updated_at) VALUES (?,?,?,?,?,1,?,?)',actor.id,actor.id+'@example.invalid',actor.name,ph,'SUPER_ADMIN',at,at);mount();grant(actor.id);const s=await login(),key=randomUUID(),input=base(),first=await cmd(s,'story.create',input,undefined,key);expect(first.status).toBe(200);
  db.close();fs.copyFileSync(file,restored);db=new QatafoDatabase(file);mount();const newer=await create(await login(),{title:'Newer transaction must stay'});db.close();db=new QatafoDatabase(restored);mount();const again=await cmd(s,'story.create',input,undefined,key);expect(again.body.replayed).toBe(true);db.close();db=new QatafoDatabase(restored);mount();expect((await cmd(s,'story.create',input,undefined,key)).body.data.id).toBe(first.body.data.id);db.close();db=new QatafoDatabase(file);expect(db.get<any>('SELECT title FROM stories WHERE id=?',newer.id).title).toBe('Newer transaction must stay');
 }finally{db.close();db=new QatafoDatabase(':memory:');fs.rmSync(root,{recursive:true,force:true});}
});

it('pages and filters the real Story list, not News, without exporting the editorial document',async()=>{
 const s=await login();for(let n=0;n<3;n++)await create(s,{title:'Unique page story '+n,editorial:editor()});
 const a=await get(s,'stories?search=Unique%20page%20story&pageSize=2&page=1&status=DRAFT');expect(a.status).toBe(200);expect(a.body.data.pagination).toMatchObject({total:3,totalPages:2,pageSize:2,page:1});expect(a.body.data.items).toHaveLength(2);expect(a.body.data.items[0]).not.toHaveProperty('editorial_json');
 const b=await get(s,'stories?search=Unique%20page%20story&pageSize=2&page=2');expect(b.body.data.items).toHaveLength(1);expect(new Set([...a.body.data.items,...b.body.data.items].map((x:any)=>x.id)).size).toBe(3);await get(s,'stories?status=ARCHIVED').expect(400);
});
it('requires BOTH Story read and write grants, not a grant on another resource or a session alone',async()=>{
 grant('story-orders');const s=await login('story-orders'),at=new Date().toISOString();
 const permission=(id:string,action:string)=>db.run("INSERT INTO erp_role_permissions(id,role,module_key,action,resource_type,scope,granted,origin,created_at,updated_at) VALUES (?, 'ORDER_MANAGER','cms',?,'story','all',1,'MANUAL',?,?)",id,action,at,at);
 permission('story-write-only','write');await cmd(s,'story.create',base()).expect(403);await get(s,'stories').expect(403);
 permission('story-read','read');await get(s,'stories').expect(200);const r=await create(s);expect(r.status).toBe('DRAFT');
 db.run("DELETE FROM erp_role_permissions WHERE id='story-write-only'");await cmd(s,'story.update',{title:'Read cannot write'},r).expect(403);
 expect(db.get<any>('SELECT COUNT(*) n FROM system_command_receipts').n).toBe(1);
});

it('progresses the social cursor past a complete page of unsafe legacy Story references',async()=>{
 const s=await login();const r=await create(s);db.run("UPDATE stories SET status='PUBLISHED' WHERE id=?",r.id);const at=new Date(Date.now()-1000).toISOString();
 for(let n=0;n<26;n++)db.run("INSERT INTO stories(id,media_type,media_url,title,publish_at,status,created_at,updated_at) VALUES (?,'IMAGE','/uploads/invoices/secret.png','Unsafe legacy',?,'PUBLISHED',?,?)",'unsafe_story_'+n,at,at,at);
 let cursor:any=undefined,found=false;const seen=new Set();for(let n=0;n<5;n++){const page=readSocialFeed(db,'stories',cursor);expect(page.items.every(x=>!x.id.startsWith('unsafe_story_'))).toBe(true);found ||= page.items.some(x=>x.id===r.id);if(!page.nextCursor)break;expect(seen.has(page.nextCursor)).toBe(false);seen.add(page.nextCursor);cursor=page.nextCursor;}expect(found).toBe(true);
});
it('retains the existing best-effort ERP event policy without treating it as a durable delivery receipt',async()=>{
 const s=await login();db.run("CREATE TEMP TRIGGER no_event BEFORE INSERT ON erp_events BEGIN SELECT RAISE(ABORT,'isolated missing optional event'); END");
 const r=await create(s);expect(db.get<any>("SELECT COUNT(*) n FROM audit_logs WHERE resource_id=?",r.id).n).toBe(1);expect(db.get<any>('SELECT COUNT(*) n FROM system_command_receipts').n).toBe(1);expect(db.get<any>("SELECT COUNT(*) n FROM erp_events WHERE resource_id=?",r.id).n).toBe(0);db.run('DROP TRIGGER no_event');
});

it('compares extraction against a frozen pre-Order02 legacy sanitizer, not merely two routes sharing the new helper',async()=>{
 const s=await login(),p=products(),existing=await create(s,{product_ids:p.slice(0,2),editorial:editor(p[1])});
 const result=(fn:()=>any)=>{try{return {ok:true,value:fn()};}catch(error:any){return {ok:false,error:error.message};}};
 const cases:any[]=[{...base(),status:'DRAFT'}, {...base(),status:'PUBLISHED',title:'  Legacy title  ',priority:4.6,secondary_images:[' /media/a.jpg ',...Array(51).fill('/media/b.jpg')]}, {...base(),status:'DRAFT',title:'ع'.repeat(4100),product_ids:[p[1],p[0]],editorial:editor(p[0])}, {...base(),status:'DRAFT',publish_at:'2026-11-29T12:00:00+01:00'}, {...base(),status:'DRAFT',media_type:'VIDEO',media_url:'https://player.cloudinary.com/embed/?cloud_name=demo&public_id=clips/story'}, {status:'WRONG'}, {priority:'bad'}, {publish_at:'2026-02-30T12:00'}, {product_ids:['missing']}, {editorial:{version:99}}, {secondary_images:{}}, {expires_at:null}, {editorial:null,product_ids:[]}, {}, {title:'Changed while keeping editorial'}];
 for(const before of [undefined,existing])for(const input of cases)expect(result(()=>prepareStoryMutation(db,input,before)),JSON.stringify({input,partial:!!before})).toEqual(result(()=>legacyStoryPreparation(db,input,before)));
});
