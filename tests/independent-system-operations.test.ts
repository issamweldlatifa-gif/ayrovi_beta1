import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import request from 'supertest';
import { beforeEach,afterEach,expect,it,vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { createHash,randomUUID } from 'node:crypto';
import { QatafoDatabase } from '../src/db/database';
import { hashPassword,createAdminSession,sessionCookieName } from '../src/admin/auth';
import { mountIndependentSystems } from '../src/independent-systems/routes';
import { setMembership } from '../src/independent-systems/access';
import { bootstrapCatalogue } from '../src/catalogue/bootstrap';
import { addCatalogueLine } from '../src/catalogue/cartAdd';
import { bootstrapCrm } from '../src/crm/bootstrap';
import { systemCapabilities } from '../shared/independentSystems';
import { createAdminRouter } from '../src/admin/routes';
import { createPublicRouter } from '../src/public/routes';
import { inspectDatabaseSchema } from '../src/db/schemaInspection';
import { backfillEmployeesFromAdminUsers } from '../src/erp-core/identity';

const password='OperationalFixture2026!',passwordHash=hashPassword(password);
const origin={Host:'systems.test',Origin:'http://systems.test'};
let db:QatafoDatabase,app:express.Express;
type Session={key:string,cookie:string,csrf:string};
const actor={id:'governor',name:'Explicit governor'};
function grant(userId:string,key:any,capabilities=systemCapabilities(key)) {setMembership(db,actor,{userId,systemKey:key,capabilities,active:true,reason:'Explicit synthetic operational test membership'});}
beforeEach(()=> {
 db=new QatafoDatabase(':memory:');bootstrapCatalogue(db);bootstrapCrm(db);
 const at=new Date().toISOString();
 for(const [id,role]of [['governor','SUPER_ADMIN'],['editor','CONTENT_MANAGER'],['orders','ORDER_MANAGER']])db.run('INSERT INTO admin_users(id,email,name,password_hash,role,active,created_at,updated_at) VALUES (?,?,?,?,?,1,?,?)',id,id+'@example.invalid',id,passwordHash,role,at,at);
 app=express();app.use(express.json());mountIndependentSystems(app,db,true);
 for(const key of ['catalogue','crm','cms'])grant('governor',key);
 app.use('/api/admin',createAdminRouter(db));app.use('/api/public',createPublicRouter(db));
});
afterEach(()=>db.close());
async function login(key='catalogue',user='governor'):Promise<Session>{const r=await request(app).post('/api/systems/'+key+'/auth/login').set(origin).send({email:user+'@example.invalid',password});expect(r.status,JSON.stringify(r.body)).toBe(200);return {key,cookie:r.headers['set-cookie'][0].split(';')[0],csrf:r.body.data.csrfToken};}
const read=(s:Session,path:string)=>request(app).get('/api/systems/'+s.key+'/operations/'+path).set('Cookie',s.cookie);
const command=(s:Session,name:string,input:any={},target?:any,key=randomUUID())=>request(app).post('/api/systems/'+s.key+'/operations/commands/'+name).set(origin).set('Cookie',s.cookie).set('x-csrf-token',s.csrf).set('Idempotency-Key',key).send({input,...(target?{targetId:target.id||target.party?.id,expectedRevision:target.revision}:{})});
async function createProduct(s:Session,name='Operational definition'){const r=await command(s,'product.create',{name});expect(r.status,JSON.stringify(r.body)).toBe(200);return (await read(s,'products/'+r.body.data.id)).body.data;}
const rows=(tables:string[])=>Object.fromEntries(tables.map(t=>[t,db.all(`SELECT * FROM ${t} ORDER BY 1`)]));
const effects=['orders','order_items','payments','order_refunds','inventory_stock_items','inventory_stock_movements','pricing_config'];

it('exposes implemented ownership/command contracts but no auto-provisioned capabilities',async()=>{
 const s=await login();const r=await read(s,'contracts');expect(r.status).toBe(200);expect(r.body.data.ownership.forbiddenProductWrites).toContain('final_price');expect(r.body.data.commands['product.create'].fields).not.toContain('final_price');
 grant('editor','catalogue',['catalogue:read']);const e=await login('catalogue','editor');expect((await command(e,'product.create',{name:'denied'})).status).toBe(403);
});
it('denied/scoped requests never initialize grants/sequences/business rows or command receipts',async()=>{
 const before=rows(['erp_role_permissions','erp_sequences','products','system_command_receipts']);
 expect((await request(app).post('/api/systems/catalogue/operations/commands/product.create').set(origin).send({input:{name:'unauthorized'}})).status).toBe(401);
 grant('orders','catalogue');const s=await login('catalogue','orders');expect((await command(s,'product.create',{name:'Denied by domain'})).status).toBe(403);
 expect(rows(Object.keys(before))).toEqual(before);
});
it('session CSRF, origin and exact system membership guard operational commands',async()=>{
 const s=await login();
 const url='/api/systems/catalogue/operations/commands/product.create';
 expect((await request(app).post(url).set(origin).set('Cookie',s.cookie).send({input:{name:'no csrf'}})).status).toBe(403);
 expect((await request(app).post(url).set({...origin,Origin:'http://evil.invalid'}).set('Cookie',s.cookie).set('x-csrf-token',s.csrf).send({input:{name:'evil'}})).status).toBe(403);
 expect((await request(app).get('/api/systems/crm/operations/parties').set('Cookie',s.cookie)).status).toBe(401);
 expect(db.all('SELECT * FROM system_command_receipts')).toEqual([]);
});
it('does not promote a narrow existing ERP grant to an unfiltered list',async()=>{
 grant('orders','crm',['crm:read']);db.run("DELETE FROM erp_role_permissions WHERE role='ORDER_MANAGER' AND module_key IN ('crm360','system')");
 const at=new Date().toISOString();db.run("INSERT INTO erp_role_permissions(id,role,module_key,action,resource_type,scope,granted,origin,created_at,updated_at) VALUES ('narrow','ORDER_MANAGER','crm360','view','party','own',1,'MANUAL',?,?)",at,at);
 expect((await read(await login('crm','orders'),'parties')).status).toBe(403);
});
it('Catalogue creates draft definitions, taxonomy, brand and attributes then variants/media/publish/archive with stable identities',async()=>{
 const s=await login();const before=rows(effects);
 const cat=await command(s,'category.create',{name:'Operational family'});expect(cat.status).toBe(200);
 const brand=await command(s,'brand.create',{name:'Operational brand'});expect(brand.status).toBe(200);
 const attr=await command(s,'attribute.create',{attribute_key:'op_material',label:'Material',target:'product',data_type:'TEXT'});expect(attr.status).toBe(200);
 const create=await command(s,'product.create',{name:'Operational product',category_id:cat.body.data.id,brand_id:brand.body.data.id,attributes:{op_material:'Cotton'}});expect(create.status,JSON.stringify(create.body)).toBe(200);
 const id=create.body.data.id;let p=(await read(s,'products/'+id)).body.data;expect(p.status).toBe('DRAFT');expect(p.attributes.op_material).toBe('Cotton');expect(p.category_id).toBe(cat.body.data.id);expect(p.product_code).toMatch(/^PRD-/);
 expect((await command(s,'variant.create',{sku:'OP-SKU-1',size:'M',color:'Black'},p)).status).toBe(200);p=(await read(s,'products/'+id)).body.data;
 expect((await command(s,'media.add',{url:'https://example.invalid/product.jpg',media_type:'IMAGE',is_primary:true},p)).status).toBe(200);p=(await read(s,'products/'+id)).body.data;
 expect((await command(s,'product.status',{status:'ACTIVE'},p)).status).toBe(200);p=(await read(s,'products/'+id)).body.data;expect(p.status).toBe('ACTIVE');expect(p.variants[0].sku).toBe('OP-SKU-1');expect(p.image).toBe('https://example.invalid/product.jpg');
 expect((await command(s,'product.archive',{reason:'Explicit fixture archive'},p)).status).toBe(200);expect(db.get<any>('SELECT status FROM products WHERE id=?',id).status).toBe('ARCHIVED');expect(db.get('SELECT id FROM catalogue_variants WHERE product_id=?',id)).toBeTruthy();expect(rows(effects)).toEqual(before);
});
it.each(['final_price','original_price','compare_at_price','currency','stock_status','express_available','visibility','id','product_code'])('rejects Catalogue writing foreign-owned/identity field %s without effects',async field=>{
 const s=await login(),before=rows(['products','erp_sequences','system_command_receipts']);const r=await command(s,'product.create',{name:'Must not write',[field]:1});expect(r.status).toBe(400);expect(r.body.code).toBe('FIELD_NOT_OWNED');expect(rows(Object.keys(before))).toEqual(before);
});
it('publishing requires an explicit approve capability, even with write permission',async()=>{
 const s=await login();const p=await createProduct(s);grant('governor','catalogue',['catalogue:read','catalogue:write']);const limited=await login();expect((await command(limited,'product.status',{status:'ACTIVE'},p)).status).toBe(403);expect((await command(limited,'product.update',{status:'ACTIVE'},p)).status).toBe(400);
});
it('replays a committed retry without duplicate sequences/audit/effects and rejects key reuse or changed authority',async()=>{
 const s=await login(),key=randomUUID();const first=await command(s,'product.create',{name:'Exactly once fixture'},undefined,key);expect(first.status).toBe(200);const before=rows(['products','erp_sequences','audit_logs','erp_events','system_command_receipts']);
 const again=await command(s,'product.create',{name:'Exactly once fixture'},undefined,key);expect(again.status).toBe(200);expect(again.body.replayed).toBe(true);expect(again.body.data.id).toBe(first.body.data.id);expect(rows(Object.keys(before))).toEqual(before);
 expect((await command(s,'product.create',{name:'Different payload'},undefined,key)).status).toBe(409);
 grant('governor','catalogue',['catalogue:read']);expect((await command(s,'product.create',{name:'Exactly once fixture'},undefined,key)).status).toBe(401);
});
it('requires optimistic revisions and detects legacy writes before any mutation',async()=>{
 const s=await login(),p=await createProduct(s);const r=await command(s,'product.update',{name:'Lost edit'},{id:p.id});expect(r.status).toBe(428);
 db.run('UPDATE products SET description=? WHERE id=?','Legacy concurrent update',p.id);const before=rows(['products','erp_sequences','system_command_receipts']);const stale=await command(s,'product.update',{name:'Lost edit'},p);expect(stale.status).toBe(409);expect(stale.body.code).toBe('STALE_REVISION');expect(rows(Object.keys(before))).toEqual(before);
});
it('rolls back product, sequence, attributes, audit and receipt on injected central-audit failure',async()=>{
 const s=await login(),tables=['products','erp_sequences','catalogue_attribute_values','audit_logs','erp_events','system_command_receipts'],before=rows(tables),run=db.run.bind(db);
 const spy=vi.spyOn(db,'run').mockImplementation((sql:string,...args:any[])=>{if(/INSERT INTO audit_logs/.test(sql))throw new Error('synthetic audit failure');return run(sql,...args);});
 try{expect((await command(s,'product.create',{name:'Atomic failed create'})).status).toBe(500);}finally{spy.mockRestore();}expect(rows(tables)).toEqual(before);
});
it('rolls back all domain effects if persisting the command receipt fails',async()=>{
 const s=await login(),tables=['products','erp_sequences','audit_logs','erp_events','system_command_receipts'],before=rows(tables),run=db.run.bind(db);const key=randomUUID();
 const spy=vi.spyOn(db,'run').mockImplementation((sql:string,...args:any[])=>{if(/INSERT INTO system_command_receipts/.test(sql))throw new Error('synthetic receipt failure');return run(sql,...args);});
 try{expect((await command(s,'product.create',{name:'Receipt failure'},undefined,key)).status).toBe(500);}finally{spy.mockRestore();}expect(rows(tables)).toEqual(before);expect((await command(s,'product.create',{name:'Receipt failure'},undefined,key)).status).toBe(200);
});
it('child edits cannot cross product aggregates; duplicate SKUs and private media are rejected',async()=>{
 const s=await login(),a=await createProduct(s,'Product Alpha'),b=await createProduct(s,'Product Beta');const v=await command(s,'variant.create',{sku:'ONE-ONLY'},a);expect(v.status).toBe(200);
 expect((await command(s,'variant.update',{variantId:v.body.data.id,color:'Stolen'},b)).status).toBe(404);
 expect((await command(s,'variant.create',{sku:'ONE-ONLY'},b)).status).toBe(409);
 expect((await command(s,'media.add',{url:'/uploads/payment-proofs/private.jpg'},b)).status).toBe(400);
});
it('CRM runs relationship → follow-up → completed task → activity/note/timeline without modifying identity/commerce',async()=>{
 const s=await login('crm'),before=rows([...effects,'customer_accounts','customers']);
 const created=await command(s,'party.create',{name:'Explicit relationship',kind:'PROSPECT',email:'relation@example.invalid'});expect(created.status,JSON.stringify(created.body)).toBe(200);const id=created.body.data.party.id;const p=(await read(s,'parties/'+id)).body.data;expect(p.legacy).toBeUndefined();
 const task=await command(s,'task.create',{partyId:id,title:'Call back',isFollowUp:true,dueAt:new Date(Date.now()+86400000).toISOString()});expect(task.status,JSON.stringify(task.body)).toBe(200);
 const t=(await read(s,'tasks/'+task.body.data.task.id)).body.data;expect((await command(s,'task.transition',{status:'COMPLETED'},t)).status).toBe(200);
 expect((await command(s,'activity.create',{partyId:id,kind:'CALL',subject:'Customer follow-up'})).status).toBe(200);
 expect((await command(s,'note.create',{partyId:id,content:'Synthetic relationship note'})).status).toBe(200);
 const timeline=await read(s,'parties/'+id+'/timeline');expect(timeline.status).toBe(200);expect(timeline.body.data.timeline.items.length).toBeGreaterThan(0);expect(rows([...effects,'customer_accounts','customers'])).toEqual(before);
});
it('CRM refuses an invented task transition and rolls back timeline/receipt effects',async()=>{
 const s=await login('crm');const created=await command(s,'task.create',{title:'Status fixture'});const task=(await read(s,'tasks/'+created.body.data.task.id)).body.data;
 expect((await command(s,'task.transition',{status:'COMPLETED'},task)).status).toBe(200);const completed=(await read(s,'tasks/'+task.id)).body.data;const before=rows(['crm360_tasks','crm360_status_events','system_command_receipts']);expect((await command(s,'task.transition',{status:'OPEN'},completed)).status).toBe(409);expect(rows(Object.keys(before))).toEqual(before);
});
it('CMS draft → schedule → publish → archive preserves legacy publication semantics and never changes product price',async()=>{
 const s=await login('cms'),before=rows(effects);const future=new Date(Date.now()+86400000).toISOString();const created=await command(s,'news.create',{title:'Operational editorial story',category:'INFORMATION',published_at:future,content:'Editorial fixture'});expect(created.status,JSON.stringify(created.body)).toBe(200);
 const id=created.body.data.id;let article=(await read(s,'news/'+id)).body.data;expect(article.status).toBe('DRAFT');expect((await command(s,'news.schedule',{published_at:future},article)).status).toBe(200);article=(await read(s,'news/'+id)).body.data;
 expect((await command(s,'news.publish',{},article)).status).toBe(200);article=(await read(s,'news/'+id)).body.data;expect(Date.parse(article.published_at)).toBeLessThanOrEqual(Date.now());expect(article.status).toBe('PUBLISHED');
 const publicNews=await request(app).get('/api/public/news');expect(publicNews.status).toBe(200);expect(JSON.stringify(publicNews.body)).toContain(id);
 expect((await command(s,'news.archive',{},article)).status).toBe(200);expect(JSON.stringify((await request(app).get('/api/public/news')).body)).not.toContain(id);expect(rows(effects)).toEqual(before);
});
it('CMS rejects invalid calendar dates, stale schedules, private media and forged domain fields',async()=>{
 const s=await login('cms');for(const input of [{published_at:'2026-02-30T12:00:00Z'},{image:'/uploads/payment-proofs/proof.jpg'},{final_price:1}]){
 const r=await command(s,'news.create',{title:'Invalid editorial',category:'INFORMATION',published_at:new Date().toISOString(),...input});expect(r.status).toBe(400);
 }
 const created=await command(s,'news.create',{title:'Cannot schedule past',category:'INFORMATION',published_at:new Date().toISOString()});const n=(await read(s,'news/'+created.body.data.id)).body.data;expect((await command(s,'news.schedule',{published_at:'2020-01-01T12:00:00Z'},n)).status).toBe(400);
});
it('CMS live edits and publishing cannot bypass explicit cms:publish membership',async()=>{
 const s=await login('cms');const created=await command(s,'news.create',{title:'Publishing authority',category:'INFORMATION',published_at:new Date().toISOString()});let n=(await read(s,'news/'+created.body.data.id)).body.data;expect((await command(s,'news.publish',{},n)).status).toBe(200);n=(await read(s,'news/'+n.id)).body.data;
 grant('governor','cms',['cms:read','cms:write']);const limited=await login('cms');expect((await command(limited,'news.publish',{},n)).status).toBe(403);expect((await command(limited,'news.update',{title:'Sneaky live edit'},n)).status).toBe(403);
});
it('legacy news endpoint uses the extracted unchanged lifecycle rules and sees the same identities',async()=>{
 const s=await login('cms'),old=createAdminSession(db,{id:'governor'});const future=new Date(Date.now()+86400000).toISOString();
 const legacy=await request(app).post('/api/admin/news').set('Cookie',sessionCookieName()+'='+old.token).set('x-csrf-token',old.csrfToken).send({title:'Legacy news parity',category:'INFORMATION',published_at:future,status:'PUBLISHED'});expect(legacy.status,JSON.stringify(legacy.body)).toBe(201);
 const row=(await read(s,'news/'+legacy.body.data.id)).body.data;expect(row.title).toBe('Legacy news parity');expect(Date.parse(row.published_at)).toBeLessThanOrEqual(Date.now());
});
it('operational receipts have indexed child references and consistent integrity',()=>{
 const table=inspectDatabaseSchema(db).find(t=>t.name==='system_command_receipts')!;expect(table.foreignKeys.every(f=>f.childLookupIndexed)).toBe(true);expect(db.get('PRAGMA integrity_check')).toEqual({integrity_check:'ok'});expect(db.all('PRAGMA foreign_key_check')).toEqual([]);
});
it.each(['products','brands','categories','attributes'])('bounds Catalogue %s lists and rejects noninteger pagination',async resource=>{
 const s=await login();expect((await read(s,resource+'?page=1.5')).status).toBe(400);const res=await read(s,resource+'?pageSize=2');expect(res.status).toBe(200);expect(res.body.data.items.length).toBeLessThanOrEqual(2);
});
async function domFor(s:Session,afterResponse?:(url:string,body:any)=>void) {
 const page=await request(app).get('/'+s.key);return new JSDOM(page.text,{url:'http://systems.test/'+s.key,runScripts:'dangerously',beforeParse(window){
 (window.crypto as any).randomUUID=randomUUID;
 (window as any).fetch=async(url:string,options:any={})=>{let call=(request(app) as any)[String(options.method||'GET').toLowerCase()](url).set(origin).set('Cookie',s.cookie);for(const [key,v]of Object.entries(options.headers||{}))call=call.set(key,String(v));const response=await call.send(options.body?JSON.parse(options.body):undefined);afterResponse?.(url,response.body);return {ok:response.status>=200&&response.status<300,status:response.status,json:async()=>response.body};};
 }});
}
it.each(['catalogue','crm','cms'])('%s operational UI creates real domain rows, not sample cards',async key=>{
 const s=await login(key),dom=await domFor(s);try{
 const doc=dom.window.document;await vi.waitFor(()=>expect(doc.querySelector('#operations')!.classList.contains('hidden')).toBe(false));
 if(key==='catalogue') { (doc.querySelector('#definition-name') as HTMLInputElement).value='DOM product definition';doc.querySelector('#definition-form')!.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));await vi.waitFor(()=>expect(db.get("SELECT id FROM products WHERE name='DOM product definition'")).toBeTruthy()); }
 else if(key==='crm'){(doc.querySelector('#party-name') as HTMLInputElement).value='DOM relationship';doc.querySelector('#party-form')!.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));await vi.waitFor(()=>expect(db.get("SELECT id FROM crm360_parties WHERE name='DOM relationship'")).toBeTruthy());}
 else {(doc.querySelector('#news-title') as HTMLInputElement).value='DOM editorial';(doc.querySelector('#news-date') as HTMLInputElement).value='2026-12-01T12:00';doc.querySelector('#news-form')!.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));await vi.waitFor(()=>expect(db.get("SELECT id FROM news_items WHERE title='DOM editorial'")).toBeTruthy());}
 }finally{dom.window.close();}
});
it('definition changes preserve a nonempty order/payment history and existing stock/price rows',async()=>{
 const s=await login();const p=await createProduct(s,'Historical agreed definition'),at=new Date().toISOString();
 db.run("UPDATE products SET status='ACTIVE',stock_status='AVAILABLE',final_price=79.5,original_price=50,currency=? WHERE id=?",'EUR',p.id);
 db.run('INSERT INTO inventory_stock_items(id,product_id,quantity,created_at,updated_at) VALUES (?,?,3,?,?)','op_stock',p.id,at,at);
 db.run("INSERT INTO customer_accounts(id,display_name,status,created_at,updated_at) VALUES ('op_owner','Synthetic owner','ACTIVE',?,?)",at,at);
 addCatalogueLine(db,{sessionId:'op_cart',accountId:'op_owner',productId:p.id,now:at,quantity:1,requestedSize:'',requestedColor:'',customerNote:''});
 const order=db.createOrderFromCart('op_cart',{name:'Synthetic owner',email:'owner@example.invalid',phone:'98123456',governorate:'Tunis',address:'Fixture only',paymentMethod:'BANK_TRANSFER',latitude:null,longitude:null,termsAcceptedAt:at,locale:'fr-TN'},'op_owner');
 expect(db.get('SELECT id FROM orders WHERE id=?',order.orderId)).toBeTruthy();
 expect(db.get<any>('SELECT product_id FROM order_items WHERE order_id=?',order.orderId).product_id).toBe(p.id);
 const before=rows([...effects,'customer_accounts','customers']);const current=(await read(s,'products/'+p.id)).body.data;
 expect((await command(s,'product.update',{name:'New definition, old agreement intact'},current)).status).toBe(200);
 expect(rows([...effects,'customer_accounts','customers'])).toEqual(before);expect(db.get<any>('SELECT final_price FROM products WHERE id=?',p.id).final_price).toBe(79.5);
});
it('same command key is isolated by principal and system, and live domain authority is rechecked on replay',async()=>{
 const s=await login(),key=randomUUID();expect((await command(s,'product.create',{name:'Principal first'},undefined,key)).status).toBe(200);
 grant('editor','catalogue');const e=await login('catalogue','editor');expect((await command(e,'product.create',{name:'Principal second'},undefined,key)).status).toBe(200);
 const cms=await login('cms');expect((await command(cms,'news.create',{title:'Separate system key',category:'INFORMATION',published_at:new Date().toISOString()},undefined,key)).status).toBe(200);
 db.run("UPDATE admin_users SET role='ORDER_MANAGER' WHERE id='governor'");expect((await command(s,'product.create',{name:'Principal first'},undefined,key)).status).toBe(403);
 expect(db.get<any>('SELECT COUNT(*) n FROM system_command_receipts WHERE command_key=?',key).n).toBe(3);
});
it('separate archive authority cannot be bypassed through variant/category/brand update status',async()=>{
 const s=await login(),p=await createProduct(s);const variant=await command(s,'variant.create',{sku:'ARCHIVE-BOUNDARY'},p);const cat=await command(s,'category.create',{name:'Archive family'}),brand=await command(s,'brand.create',{name:'Archive brand'});
 grant('governor','catalogue',['catalogue:read','catalogue:write']);const limited=await login();const latest=(await read(limited,'products/'+p.id)).body.data;
 for(const status of ['ARCHIVED',' archived '])expect((await command(limited,'variant.update',{variantId:variant.body.data.id,status},latest)).status).toBe(400);
 for(const [resource,id,commandName]of [['categories',cat.body.data.id,'category.update'],['brands',brand.body.data.id,'brand.update']]){
 const target=(await read(limited,resource+'/'+id)).body.data;for(const status of ['ARCHIVED',' archived '])expect((await command(limited,commandName,{status},target)).status).toBe(400);
 }
});
it('rejects oversized aggregates before unbounded child reads or command writes',async()=>{
 const s=await login(),p=await createProduct(s);const at=new Date().toISOString();db.transaction(()=>{for(let i=0;i<1001;i++)db.run('INSERT INTO catalogue_variants(id,product_id,sku,status,created_at,updated_at) VALUES (?,?,?,\'ACTIVE\',?,?)','bulk_'+i,p.id,'BULK-'+i,at,at);});
 const before=db.get<any>('SELECT COUNT(*) n FROM system_command_receipts').n;
 expect((await read(s,'products/'+p.id)).status).toBe(413);expect((await command(s,'product.update',{name:'No unbounded write'},p)).status).toBe(413);expect(db.get<any>('SELECT COUNT(*) n FROM system_command_receipts').n).toBe(before);
});
it('new command tables and receipts survive two database reopens and an HTTP retry without bootstrapping grants',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zayrovi-operational-reopen-')),filename=path.join(root,'fixture.sqlite'),originalApp=app;let local:QatafoDatabase|undefined;
 try{
 local=new QatafoDatabase(filename);bootstrapCatalogue(local);const at=new Date().toISOString();local.run("INSERT INTO admin_users(id,email,name,password_hash,role,active,created_at,updated_at) VALUES ('governor','governor@example.invalid','governor',?,'SUPER_ADMIN',1,?,?)",passwordHash,at,at);
 // Align this synthetic account with the existing constructor's employee backfill
 // before measuring command/reopen effects; do not remove that production behavior.
 backfillEmployeesFromAdminUsers(local);
 const mount=()=>{app=express();app.use(express.json());mountIndependentSystems(app,local!,true);};mount();setMembership(local,actor,{userId:'governor',systemKey:'catalogue',active:true,capabilities:systemCapabilities('catalogue'),reason:'Explicit reopen fixture'});
 const s=await login(),key=randomUUID();const created=await command(s,'product.create',{name:'Durable command fixture'},undefined,key);expect(created.status).toBe(200);const tables=['products','erp_sequences','erp_role_permissions','audit_logs','system_memberships','system_sessions','system_command_receipts'];const before=Object.fromEntries(tables.map(t=>[t,local!.all(`SELECT * FROM ${t} ORDER BY 1`)]));
 for(let i=0;i<2;i++){
 local.close();local=new QatafoDatabase(filename);mount();const retry=await command(s,'product.create',{name:'Durable command fixture'},undefined,key);expect(retry.status).toBe(200);expect(retry.body.replayed).toBe(true);for(const t of tables)expect(local.all(`SELECT * FROM ${t} ORDER BY 1`),t).toEqual(before[t]);expect(local.all('PRAGMA foreign_key_check')).toEqual([]);expect(local.get('PRAGMA integrity_check')).toEqual({integrity_check:'ok'});
 }
 }finally{app=originalApp;local?.close();fs.rmSync(root,{recursive:true,force:true});}
});
it('legacy calendar and lifecycle helpers were extracted byte-for-byte, not silently replaced',()=>{
 const source=fs.readFileSync('src/admin/routes.ts','utf8'),shared=fs.readFileSync('src/cms/publicationLifecycle.ts','utf8');
 expect(createHash('sha256').update(shared).digest('hex')).toBe('7d136182e5cfbf4843766200580be4103aa4b185381ee74efe5d27a7fa0a2381');
 expect(source).toContain("import { normalizeTimestamp, normalizePublicationLifecycle } from '../cms/publicationLifecycle'");expect(shared).toContain("if (resource !== 'news') return;");
});
it('Catalogue UI can safely reconfirm a command after the committed response is lost',async()=>{
 const s=await login();let loseOnce=true;const dom=await domFor(s,(url,body)=>{if(url.includes('/commands/')&&body.success&&loseOnce){loseOnce=false;throw new Error('Synthetic lost response after commit');}});
 try{
 const doc=dom.window.document;await vi.waitFor(()=>expect(doc.querySelector('#operations')!.classList.contains('hidden')).toBe(false));
 (doc.querySelector('#definition-name') as HTMLInputElement).value='Lost response UI fixture';doc.querySelector('#definition-form')!.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
 await vi.waitFor(()=>expect(doc.querySelector('#op-retry')!.classList.contains('hidden')).toBe(false));
 expect(db.get<any>("SELECT COUNT(*) n FROM products WHERE name='Lost response UI fixture'").n).toBe(1);
 (doc.querySelector('#op-retry') as HTMLButtonElement).click();await vi.waitFor(()=>expect(doc.querySelector('#op-retry')!.classList.contains('hidden')).toBe(true));
 await vi.waitFor(()=>expect(doc.querySelector('#op-list')!.textContent).toContain('Lost response UI fixture'));
 expect(db.get<any>("SELECT COUNT(*) n FROM products WHERE name='Lost response UI fixture'").n).toBe(1);
 expect(db.get<any>("SELECT COUNT(*) n FROM audit_logs WHERE module='CATALOGUE' AND action='CREATE'").n).toBe(1);
 }finally{dom.window.close();}
});
it('executes every declared operational command successfully and exports its real authorization/data contract',async()=>{
 const contracts:any={},covered:Record<string,Set<string>>={catalogue:new Set(),crm:new Set(),cms:new Set()};
 const sessions:Record<string,Session>={catalogue:await login(),crm:await login('crm'),cms:await login('cms')};
 const run=async(system:string,name:string,input:any={},resource?:string,id?:string)=>{
  const s=sessions[system],target=resource?(await read(s,resource+'/'+id)).body.data:undefined;
  const r=await command(s,name,input,target);expect(r.status,system+':'+name+' '+JSON.stringify(r.body)).toBe(200);covered[system].add(name);return r.body.data;
 };
 const cat=await run('catalogue','category.create',{name:'Full contract category'}),brand=await run('catalogue','brand.create',{name:'Full contract brand'});
 const attr=await run('catalogue','attribute.create',{attribute_key:'contract_attr',label:'Contract attribute',data_type:'TEXT',target:'product'});await run('catalogue','attribute.update',{label:'Renamed contract attribute'},'attributes',attr.id);
 const p=await run('catalogue','product.create',{name:'Full contract product',category_id:cat.id,brand_id:brand.id});
 await run('catalogue','product.update',{description:'Updated actual definition'},'products',p.id);
 const v=await run('catalogue','variant.create',{sku:'FULL-CONTRACT-SKU'},'products',p.id);
 await run('catalogue','variant.update',{variantId:v.id,color:'Black'},'products',p.id);
 await run('catalogue','variant.archive',{variantId:v.id},'products',p.id);
 const media=await run('catalogue','media.add',{url:'https://example.invalid/contract.jpg'},'products',p.id);
 await run('catalogue','media.primary',{mediaId:media.id},'products',p.id);await run('catalogue','media.remove',{mediaId:media.id},'products',p.id);
 await run('catalogue','category.update',{name:'Renamed contract category'},'categories',cat.id);expect(db.get<any>('SELECT category FROM products WHERE id=?',p.id).category).toBe('Renamed contract category');
 await run('catalogue','brand.update',{name:'Renamed contract brand'},'brands',brand.id);expect(db.get<any>('SELECT brand_name FROM products WHERE id=?',p.id).brand_name).toBe('Renamed contract brand');
 await run('catalogue','product.status',{status:'ACTIVE'},'products',p.id);await run('catalogue','product.update',{category_id:null},'products',p.id);
 await run('catalogue','category.archive',{},'categories',cat.id);await run('catalogue','brand.archive',{},'brands',brand.id);await run('catalogue','product.archive',{},'products',p.id);
 const party=await run('crm','party.create',{name:'Full contract relationship',kind:'PROSPECT'});const partyId=party.party.id;
 await run('crm','party.update',{name:'Renamed relationship'},'parties',partyId);
 const contact=await run('crm','contact.create',{firstName:'Explicit contact',email:'explicit-contact@example.invalid'},'parties',partyId);await run('crm','contact.update',{title:'Contract contact title'},'contacts',contact.contact.id);await run('crm','contact.delete',{},'contacts',contact.contact.id);
 await run('crm','party.link',{refType:'external',refId:'explicit-known-reference',note:'No automatic identity matching'},'parties',partyId);
 const task=await run('crm','task.create',{partyId,title:'Contract follow-up',isFollowUp:true});await run('crm','task.update',{partyId,title:'Updated follow-up'},'tasks',task.task.id);await run('crm','task.transition',{status:'COMPLETED'},'tasks',task.task.id);
 const act=await run('crm','activity.create',{partyId,kind:'CALL',subject:'Contract call'});await run('crm','activity.update',{subject:'Updated contract call'},'activities',act.activity.id);await run('crm','activity.transition',{status:'COMPLETED'},'activities',act.activity.id);const note=await run('crm','note.create',{partyId,content:'Contract note'});await run('crm','note.update',{content:'Updated contract note',isPinned:true},'notes',note.note.id);await run('crm','note.delete',{},'notes',note.note.id);await run('crm','party.archive',{},'parties',partyId);
 const future=new Date(Date.now()+86400000).toISOString();const n=await run('cms','news.create',{title:'Contract editorial',category:'INFORMATION',published_at:future});
 await run('cms','news.update',{summary:'Shared publication lifecycle'},'news',n.id);await run('cms','news.schedule',{published_at:future},'news',n.id);await run('cms','news.publish',{},'news',n.id);await run('cms','news.draft',{},'news',n.id);await run('cms','news.archive',{},'news',n.id);
 const publisher=db.get<any>('SELECT id FROM story_publishers LIMIT 1').id;const reel=await run('cms','reel.create',{title:'Contract Reel',channel_id:publisher,video_url:'https://example.invalid/video.mp4'});await run('cms','reel.update',{description:'Updated editorial'},'reels',reel.id);await run('cms','reel.schedule',{publish_at:future},'reels',reel.id);await run('cms','reel.publish',{},'reels',reel.id);await run('cms','reel.draft',{},'reels',reel.id);await run('cms','reel.archive',{},'reels',reel.id);
 const story=await run('cms','story.create',{title:'Contract Story',media_type:'IMAGE',media_url:'/media/stories/coffee.jpg',publish_at:future});await run('cms','story.update',{description:'Updated Story'},'stories',story.id);await run('cms','story.schedule',{publish_at:future},'stories',story.id);await run('cms','story.publish',{},'stories',story.id);await run('cms','story.draft',{},'stories',story.id);await run('cms','story.archive',{},'stories',story.id);
 for(const system of ['catalogue','crm','cms']){const r=await read(sessions[system],'contracts');expect(r.status).toBe(200);contracts[system]=r.body.data;expect([...covered[system]].sort()).toEqual(Object.keys(contracts[system].commands).sort());}
 if(process.env.G1_EVIDENCE_OUTPUT)fs.writeFileSync(path.join(process.env.G1_EVIDENCE_OUTPUT,'operational-contracts.json'),JSON.stringify({systems:contracts,successfulCommandCoverage:Object.fromEntries(Object.entries(covered).map(([k,v])=>[k,[...v].sort()])),syntheticOnly:true},null,2)+'\n');
});
it('CRM assignment/outbox effects also roll back and retry exactly once with the command',async()=>{
 backfillEmployeesFromAdminUsers(db);const owner=db.get<any>("SELECT id FROM erp_employees WHERE user_id='editor'").id,s=await login('crm');
 const tables=['crm360_tasks','crm360_status_events','erp_sequences','audit_logs','admin_notifications','erp_notification_deliveries','system_command_receipts'],before=rows(tables),run=db.run.bind(db),key=randomUUID();const input={title:'Atomic assigned follow-up',ownerEmployeeId:owner};
 const spy=vi.spyOn(db,'run').mockImplementation((sql:string,...args:any[])=>{if(/INSERT INTO system_command_receipts/.test(sql))throw new Error('Lost receipt');return run(sql,...args);});
 try{expect((await command(s,'task.create',input,undefined,key)).status).toBe(500);}finally{spy.mockRestore();}expect(rows(tables)).toEqual(before);
 expect((await command(s,'task.create',input,undefined,key)).status).toBe(200);const committed=rows(tables);expect((await command(s,'task.create',input,undefined,key)).body.replayed).toBe(true);expect(rows(tables)).toEqual(committed);expect(committed.admin_notifications.length).toBeGreaterThan(before.admin_notifications.length);
});
it('a write-only membership never inherits permission to read a target or its command result',async()=>{
 grant('governor','catalogue',['catalogue:write']);const s=await login();expect((await command(s,'product.create',{name:'No implicit read'})).status).toBe(403);expect((await read(s,'products')).status).toBe(403);
});
it.each(['', '2026-02-30T12:00:00Z'])('CMS rejects invalid/empty publication timestamp %j before writing a draft',async published_at=>{
 const s=await login('cms'),before=rows(['news_items','system_command_receipts']);expect((await command(s,'news.create',{title:'Invalid timestamp fixture',category:'INFORMATION',published_at})).status).toBe(400);expect(rows(Object.keys(before))).toEqual(before);
});
it('CRM timeline never reads or leaks linked Commerce orders or financial projections',async()=>{
 const s=await login('crm'),at=new Date().toISOString();db.run("INSERT INTO customer_accounts(id,display_name,status,created_at,updated_at) VALUES ('linked_account','Synthetic linked account','ACTIVE',?,?)",at,at);
 db.addItem('linked_cart',{store:'shein',url:'https://www.shein.com/link-fixture-p-54321.html',title:'Private order projection fixture',imageUrl:'/uploads/fixture.jpg',sourcePrice:50,sourceCurrency:'EUR',priceTND:200,quantity:1},'linked_account');
 const order=db.createOrderFromCart('linked_cart',{name:'Synthetic linked owner',email:'linked@example.invalid',phone:'98123457',governorate:'Tunis',address:'Fixture only',paymentMethod:'BANK_TRANSFER',latitude:null,longitude:null,termsAcceptedAt:at,locale:'fr-TN'},'linked_account');
 const created=await command(s,'party.create',{name:'Explicit account-linked relationship',kind:'CUSTOMER'}),id=created.body.data.party.id,p=(await read(s,'parties/'+id)).body.data;
 expect((await command(s,'party.link',{refType:'customer_account',refId:'linked_account'},p)).status).toBe(200);
 const calls:string[]=[];const all=db.all.bind(db),spy=vi.spyOn(db,'all').mockImplementation((sql:string,...args:any[])=>{calls.push(sql);return all(sql,...args) as any;});
 try{const r=await read(s,'parties/'+id+'/timeline');expect(r.status).toBe(200);const serialized=JSON.stringify(r.body);expect(serialized).not.toContain(order.orderId);expect(serialized).not.toContain('total_tnd');expect(calls.some(sql=>/FROM orders\b/i.test(sql))).toBe(false);}finally{spy.mockRestore();}
});
it('closed command/resource mappings reject prototype names and malformed envelopes',async()=>{
 const s=await login();for(const name of ['constructor','toString','__proto__','not-a-command'])expect((await command(s,name,{name:'No arbitrary dispatch'})).status).toBe(404);
 for(const resource of ['constructor','__proto__','users','payments'])expect((await read(s,resource)).status).toBe(404);
 const r=await request(app).post('/api/systems/catalogue/operations/commands/product.create').set(origin).set('Cookie',s.cookie).set('x-csrf-token',s.csrf).set('Idempotency-Key',randomUUID()).send({input:{name:'No unknown envelope'},role:'SUPER_ADMIN'});expect(r.status).toBe(400);expect(r.body.code).toBe('FIELD_NOT_OWNED');
});
it('records a bounded-list synthetic growth measurement without claiming device/production capacity',async()=>{
 const at=new Date().toISOString();db.transaction(()=>{for(let i=0;i<2000;i++)db.run("INSERT INTO products(id,name,status,created_at,updated_at) VALUES (?,?,'DRAFT',?,?)",'growth_'+i,'Synthetic growth product '+i,at,at);});
 const s=await login();const start=performance.now();const result=await read(s,'products?page=2&pageSize=30');const elapsedMs=performance.now()-start;expect(result.status).toBe(200);expect(result.body.data.items).toHaveLength(30);expect(result.body.data.pagination.pageSize).toBe(30);
 if(process.env.G1_EVIDENCE_OUTPUT)fs.writeFileSync(path.join(process.env.G1_EVIDENCE_OUTPUT,'synthetic-growth-measurement.json'),JSON.stringify({syntheticOnly:true,seededDefinitions:2000,page:2,pageSize:30,responseItems:result.body.data.items.length,elapsedMs,deviceMeasured:false,productionMeasured:false,concurrentLoadMeasured:false,capacityClaim:false},null,2)+'\n');
});

it('Catalogue replaces/clears product and variant attributes without clearing another owner',async()=>{
 const s=await login();await command(s,'attribute.create',{attribute_key:'batch_product',label:'Product attribute',data_type:'TEXT',target:'product'});await command(s,'attribute.create',{attribute_key:'batch_variant',label:'Variant attribute',data_type:'TEXT',target:'variant'});
 const p=await createProduct(s,'Attribute replacement fixture');expect((await command(s,'product.update',{attributes:{batch_product:'keep'}},p)).status).toBe(200);
 let latest=(await read(s,'products/'+p.id)).body.data;const v=await command(s,'variant.create',{sku:'ATTR-CLEAR',attributes:{batch_variant:'untouched'}},latest);expect(v.status).toBe(200);
 latest=(await read(s,'products/'+p.id)).body.data;expect((await command(s,'product.update',{attributes:{}},latest)).status).toBe(200);latest=(await read(s,'products/'+p.id)).body.data;expect(latest.attributes).toEqual({});expect(latest.variants[0].attributes).toEqual({batch_variant:'untouched'});
 expect((await command(s,'variant.update',{variantId:v.body.data.id,attributes:{}},latest)).status).toBe(200);expect((await read(s,'products/'+p.id)).body.data.variants[0].attributes).toEqual({});
 const before=rows(['catalogue_attribute_values','system_command_receipts']);latest=(await read(s,'products/'+p.id)).body.data;expect((await command(s,'product.update',{attributes:123},latest)).status).toBe(400);expect(rows(Object.keys(before))).toEqual(before);
});
it('taxonomy/attribute search and status filtering is bounded, stable and rejects invalid status',async()=>{
 const s=await login();await command(s,'category.create',{name:'Unique taxonomy search fixture'});await command(s,'category.create',{name:'Different taxonomy fixture'});
 const page=await read(s,'categories?search=Unique%20taxonomy&pageSize=1');expect(page.status).toBe(200);expect(page.body.data.items).toHaveLength(1);expect(page.body.data.pagination.total).toBe(1);expect((await read(s,'categories?status=INVENTED')).status).toBe(400);
 const created=await command(s,'attribute.create',{attribute_key:'metadata_lock',label:'Immutable validation attribute',target:'product',data_type:'SELECT',options:['A']});const a=(await read(s,'attributes/'+created.body.data.id)).body.data;
 expect((await command(s,'attribute.update',{data_type:'TEXT'},a)).status).toBe(400);expect((await command(s,'attribute.update',{label:'Updated label',section:'material',sort_order:2},a)).status).toBe(200);expect((await command(s,'attribute.update',{label:'Stale title'},a)).status).toBe(409);
});
it('CRM ordinary writes cannot bypass archive authority or reset contact fields and verification',async()=>{
 const s=await login('crm');const r=await command(s,'party.create',{kind:'PROSPECT',name:'Contact preservation parent'});const p=(await read(s,'parties/'+r.body.data.party.id)).body.data;
 const c=await command(s,'contact.create',{firstName:'Preserved',lastName:'Name',email:'preserve@example.invalid',isPrimary:true},p);const id=c.body.data.contact.id;db.run('UPDATE crm360_contacts SET phone_verified=1 WHERE id=?',id);
 const contact=(await read(s,'contacts/'+id)).body.data;expect((await command(s,'contact.update',{title:'New title'},contact)).status).toBe(200);const after=db.get<any>('SELECT * FROM crm360_contacts WHERE id=?',id);expect(after).toMatchObject({first_name:'Preserved',last_name:'Name',email:'preserve@example.invalid',phone_verified:1,is_primary:1,title:'New title'});
 grant('governor','crm',['crm:read','crm:write']);const limited=await login('crm');const latest=(await read(limited,'parties/'+p.party.id)).body.data;
 for(const status of ['ARCHIVED',' archived ']){expect((await command(limited,'party.update',{status},latest)).status).toBe(400);expect((await command(limited,'party.create',{name:'Archive bypass fixture',kind:'PROSPECT',status})).status).toBe(400);}
 expect((await command(limited,'contact.delete',{},(await read(limited,'contacts/'+id)).body.data)).status).toBe(403);
});
it('CRM contact-primary sibling edits stale the snapshot; completed activities remain immutable',async()=>{
 const s=await login('crm');const p0=await command(s,'party.create',{kind:'PROSPECT',name:'Primary sibling parent'}),id=p0.body.data.party.id;
 const a=await command(s,'contact.create',{firstName:'Primary A',isPrimary:true},(await read(s,'parties/'+id)).body.data);const snapshot=(await read(s,'contacts/'+a.body.data.contact.id)).body.data;
 expect((await command(s,'contact.create',{firstName:'Primary B',isPrimary:true},(await read(s,'parties/'+id)).body.data)).status).toBe(200);expect((await command(s,'contact.update',{title:'Stale sibling'},snapshot)).status).toBe(409);
 const act=await command(s,'activity.create',{partyId:id,kind:'CALL',subject:'Complete once'});let target=(await read(s,'activities/'+act.body.data.activity.id)).body.data;expect((await command(s,'activity.transition',{status:'COMPLETED'},target)).status).toBe(200);target=(await read(s,'activities/'+target.id)).body.data;expect((await command(s,'activity.update',{subject:'Cannot rewrite completed'},target)).status).toBe(400);
});
const governanceRead=(s:Session,resource:string)=>request(app).get('/api/systems/'+s.key+'/access/governance/'+resource).set('Cookie',s.cookie);
const governanceCommand=(s:Session,name:string,input:any,target?:any,key=randomUUID())=>request(app).post('/api/systems/'+s.key+'/access/governance/commands/'+name).set(origin).set('Cookie',s.cookie).set('x-csrf-token',s.csrf).set('Idempotency-Key',key).send({input,...(target?{targetId:target.id,expectedRevision:target.revision}:{})});
it('Administration reviews paginated identities/memberships/sessions/access history without exposing secrets',async()=>{
 grant('governor','admin');const s=await login('admin');await login();
 for(const resource of ['users','memberships','sessions','history']){const r=await governanceRead(s,resource+'?pageSize=1');expect(r.status,resource+JSON.stringify(r.body)).toBe(200);expect(r.body.data.items.length).toBeLessThanOrEqual(1);const text=JSON.stringify(r.body);for(const forbidden of ['password_hash','totp_secret','csrf_hash','identity_fingerprint',s.cookie.split('=')[1]])expect(text).not.toContain(forbidden);}
 expect((await governanceRead(s,'users?pageSize=101')).status).toBe(400);const other=await login();expect((await governanceRead(other,'users')).status).toBe(403);
 grant('editor','admin');const editor=await login('admin','editor');expect((await governanceRead(editor,'users')).status).toBe(403);
});
it('Administration membership changes are revisioned, audited, replay-safe and revoke only that system',async()=>{
 grant('governor','admin');const admin=await login('admin');const oldCatalogue=await login(),crm=await login('crm');const target=(await governanceRead(admin,'memberships/catalogue:governor')).body.data;
 const input={active:true,capabilities:['catalogue:read'],reason:'Explicit least privilege fixture'},key=randomUUID();const first=await governanceCommand(admin,'membership.update',input,target,key);expect(first.status,JSON.stringify(first.body)).toBe(200);
 const before=rows(['system_memberships','system_sessions','audit_logs','system_command_receipts']);expect((await governanceCommand(admin,'membership.update',input,target,key)).body.replayed).toBe(true);expect(rows(Object.keys(before))).toEqual(before);expect((await governanceCommand(admin,'membership.update',input,target)).status).toBe(409);
 expect((await read(oldCatalogue,'products')).status).toBe(401);expect((await read(crm,'parties')).status).toBe(200);expect((await governanceRead(admin,'history')).body.data.items.some((x:any)=>x.action==='SYSTEM_MEMBERSHIP_CHANGED')).toBe(true);
 const fresh=await login();expect((await command(fresh,'product.create',{name:'Membership does not imply write'})).status).toBe(403);
});
it('Administration receipt failure rolls back membership version, revocation, audit and receipt',async()=>{
 grant('governor','admin');const s=await login('admin'),cat=await login();const target=(await governanceRead(s,'memberships/catalogue:governor')).body.data,before=rows(['system_memberships','system_sessions','audit_logs','erp_events','system_command_receipts']),run=db.run.bind(db);
 const spy=vi.spyOn(db,'run').mockImplementation((sql:string,...args:any[])=>{if(/INSERT INTO system_command_receipts/.test(sql))throw new Error('Injected governance receipt failure');return run(sql,...args);});
 try{expect((await governanceCommand(s,'membership.update',{active:false,capabilities:[],reason:'Synthetic rollback revocation'},target)).status).toBe(500);}finally{spy.mockRestore();}expect(rows(Object.keys(before))).toEqual(before);expect((await read(cat,'products')).status).toBe(200);
});
it('Administration can revoke an exact session safely, while read-only access cannot mutate',async()=>{
 grant('governor','admin');const s=await login('admin');await login();const crm=await login('crm');const target=(await governanceRead(s,'sessions?systemKey=catalogue')).body.data.items[0];const input={reason:'Explicit isolated session revocation'},key=randomUUID();expect((await governanceCommand(s,'session.revoke',input,target,key)).status).toBe(200);expect((await governanceCommand(s,'session.revoke',input,target,key)).body.replayed).toBe(true);expect((await read(crm,'parties')).status).toBe(200);
 expect((await governanceCommand(s,'membership.create',{systemKey:'cms',userId:'editor',active:true,capabilities:['cms:read'],reason:'Explicit new membership'})).status).toBe(200);
 grant('governor','admin',['access:read']);const limited=await login('admin');expect((await governanceRead(limited,'sessions')).status).toBe(200);expect((await governanceCommand(limited,'session.revoke',input,target)).status).toBe(403);
});
it('Administration actual UI loads paginated review and a protected membership editor',async()=>{
 grant('governor','admin');const s=await login('admin'),dom=await domFor(s);try{const doc=dom.window.document;await vi.waitFor(()=>expect(doc.querySelector('#review-rows')!.textContent).toContain('governor'));expect(doc.querySelector('#member-load')).toBeTruthy();([...doc.querySelectorAll('#review-rows > div')].find(card=>card.textContent!.includes('governor@example.invalid'))!.querySelector('button') as HTMLButtonElement).click();(doc.querySelector('#member-system') as HTMLSelectElement).value='catalogue';(doc.querySelector('#member-user') as HTMLSelectElement).value='governor';(doc.querySelector('#member-load') as HTMLButtonElement).click();await vi.waitFor(()=>expect((doc.querySelector('#member-capabilities') as HTMLInputElement).value).toContain('catalogue:read'));(doc.querySelector('#member-reason') as HTMLTextAreaElement).value='Governance UI protected update';doc.querySelector('#membership-form')!.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));await vi.waitFor(()=>expect(db.get<any>("SELECT version FROM system_memberships WHERE system_key='catalogue' AND user_id='governor'").version).toBe(2));}finally{dom.window.close();}
});
it('Reels draft/schedule/publish/archive uses existing public visibility and cannot change product/financial records',async()=>{
 const s=await login('cms'),before=rows([...effects,'products']),channel=db.get<any>('SELECT id FROM story_publishers LIMIT 1').id;
 const created=await command(s,'reel.create',{title:'Independent Reel fixture',channel_id:channel,video_url:'https://example.invalid/fixture.mp4'});expect(created.status,JSON.stringify(created.body)).toBe(200);const id=created.body.data.id;
 const publicHas=async()=>{const r=await request(app).get('/api/public/social/reels');expect(r.status).toBe(200);return r.body.data.some((x:any)=>x.id===id);};expect(await publicHas()).toBe(false);
 let target=(await read(s,'reels/'+id)).body.data;const future=new Date(Date.now()+86400000).toISOString();expect((await command(s,'reel.schedule',{publish_at:future},target)).status).toBe(200);expect(await publicHas()).toBe(false);
 target=(await read(s,'reels/'+id)).body.data;expect((await command(s,'reel.publish',{},target)).status).toBe(200);expect(await publicHas()).toBe(true);
 target=(await read(s,'reels/'+id)).body.data;expect((await command(s,'reel.archive',{},target)).status).toBe(200);expect(await publicHas()).toBe(false);expect(rows([...effects,'products'])).toEqual(before);
});
it('Reel links are validated, mirrored atomically and never copy product price; engagement does not stale editorial revisions',async()=>{
 const at=new Date().toISOString();db.run("INSERT INTO products(id,name,status,final_price,created_at,updated_at) VALUES ('reel_product','Reel projection fixture','ACTIVE',67,?,?)",at,at);
 const s=await login('cms'),channel=db.get<any>('SELECT id FROM story_publishers LIMIT 1').id;const created=await command(s,'reel.create',{title:'Shoppable Reel fixture',channel_id:channel,video_url:'https://example.invalid/fixture.mp4',content_mode:'shoppable',product_ids:['reel_product']});expect(created.status).toBe(200);const id=created.body.data.id;let target=(await read(s,'reels/'+id)).body.data;
 expect(target.product_id).toBe('reel_product');expect(target.product_ids).toEqual(['reel_product']);expect(target.final_price).toBeUndefined();db.run('UPDATE reels SET views=views+5,likes=likes+2 WHERE id=?',id);
 expect((await command(s,'reel.update',{description:'Not an engagement overwrite'},target)).status).toBe(200);expect(db.get<any>('SELECT views,likes FROM reels WHERE id=?',id)).toEqual({views:5,likes:2});
 target=(await read(s,'reels/'+id)).body.data;const before=rows(['reels','content_products','system_command_receipts']);expect((await command(s,'reel.update',{product_ids:['missing_product']},target)).status).toBe(400);expect(rows(Object.keys(before))).toEqual(before);
 expect((await command(s,'reel.update',{content_mode:'normal',product_ids:[]},target)).status).toBe(200);const normal=(await read(s,'reels/'+id)).body.data;expect(normal.product_id).toBeNull();expect(normal.product_ids).toEqual([]);expect(db.get<any>("SELECT final_price FROM products WHERE id='reel_product'").final_price).toBe(67);
});
it('Reels publish requires its named capability and live edits cannot bypass it; private media/status/counters are rejected',async()=>{
 const s=await login('cms'),channel=db.get<any>('SELECT id FROM story_publishers LIMIT 1').id;const created=await command(s,'reel.create',{title:'Protected Reel fixture',channel_id:channel,video_url:'https://example.invalid/fixture.mp4'});const id=created.body.data.id;
 expect((await command(s,'reel.publish',{},(await read(s,'reels/'+id)).body.data)).status).toBe(200);grant('governor','cms',['cms:read','cms:write']);const limited=await login('cms'),live=(await read(limited,'reels/'+id)).body.data;
 expect((await command(limited,'reel.update',{description:'Bypass attempt'},live)).status).toBe(403);expect((await command(limited,'reel.publish',{},live)).status).toBe(403);
 for(const field of ['status','views','likes','final_price'])expect((await command(limited,'reel.create',{title:'Forbidden write',channel_id:channel,video_url:'https://example.invalid/fixture.mp4',[field]:1})).status).toBe(400);
 expect((await command(limited,'reel.create',{title:'Private media denied',channel_id:channel,video_url:'/uploads/payment-proofs/private.mp4'})).status).toBe(400);
});
it('Reel link mutation and editorial/audit rows roll back on receipt failure and same-key retry commits once',async()=>{
 const s=await login('cms'),channel=db.get<any>('SELECT id FROM story_publishers LIMIT 1').id,input={title:'Atomic Reel receipt fixture',channel_id:channel,video_url:'https://example.invalid/fixture.mp4'},key=randomUUID();const before=rows(['reels','content_products','audit_logs','erp_events','system_command_receipts']),run=db.run.bind(db);
 const spy=vi.spyOn(db,'run').mockImplementation((sql:string,...args:any[])=>{if(/INSERT INTO system_command_receipts/.test(sql))throw new Error('Injected Reel receipt failure');return run(sql,...args);});try{expect((await command(s,'reel.create',input,undefined,key)).status).toBe(500);}finally{spy.mockRestore();}expect(rows(Object.keys(before))).toEqual(before);expect((await command(s,'reel.create',input,undefined,key)).status).toBe(200);const committed=rows(Object.keys(before));expect((await command(s,'reel.create',input,undefined,key)).body.replayed).toBe(true);expect(rows(Object.keys(before))).toEqual(committed);
});
it('Reel UI creates an actual editorial draft and shows its detail without using News fields',async()=>{
 const s=await login('cms'),dom=await domFor(s);try{const doc=dom.window.document;await vi.waitFor(()=>expect(doc.querySelector('#operations')!.classList.contains('hidden')).toBe(false));const resource=doc.querySelector('#op-resource') as HTMLSelectElement;resource.value='reels';resource.dispatchEvent(new dom.window.Event('change'));await vi.waitFor(()=>expect(doc.querySelector('#reel-editor')!.classList.contains('hidden')).toBe(false));(doc.querySelector('#reel-title') as HTMLInputElement).value='DOM Reel actual draft';(doc.querySelector('#reel-video') as HTMLInputElement).value='https://example.invalid/dom.mp4';doc.querySelector('#reel-form')!.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));await vi.waitFor(()=>expect(db.get("SELECT id FROM reels WHERE title='DOM Reel actual draft'")).toBeTruthy());await vi.waitFor(()=>expect(doc.querySelector('#op-result')!.textContent).toContain('DOM Reel actual draft'));}finally{dom.window.close();}
});
it('unknown prototype-named attributes fail validation rather than throwing or mutating anything',async()=>{
 const s=await login(),p=await createProduct(s,'Prototype attribute fixture');const before=rows(['products','catalogue_attribute_values','system_command_receipts']);for(const key of ['__proto__','toString']){const input=JSON.parse('{"attributes":{"'+key+'":"not-declared"}}');expect((await command(s,'product.update',input,p)).status).toBe(400);}expect(rows(Object.keys(before))).toEqual(before);
});
it('activity reparenting cannot retain an incompatible old contact through the legacy null fallback',async()=>{
 const s=await login('crm');const p1=await command(s,'party.create',{kind:'PROSPECT',name:'Activity parent Alpha'}),p2=await command(s,'party.create',{kind:'PROSPECT',name:'Activity parent Beta'});const contact=await command(s,'contact.create',{firstName:'Bound to Alpha'},(await read(s,'parties/'+p1.body.data.party.id)).body.data);
 const created=await command(s,'activity.create',{partyId:p1.body.data.party.id,contactId:contact.body.data.contact.id,kind:'CALL',subject:'Cannot reparent across contact'});const target=(await read(s,'activities/'+created.body.data.activity.id)).body.data,before=rows(['crm360_activities','system_command_receipts']);expect((await command(s,'activity.update',{partyId:p2.body.data.party.id,contactId:null},target)).status).toBe(400);expect(rows(Object.keys(before))).toEqual(before);
});
it('Administration starts with bounded review only and explicitly selects a searched user beyond the first page',async()=>{
 const at=new Date().toISOString();db.transaction(()=>{for(let i=0;i<61;i++)db.run('INSERT INTO admin_users(id,email,name,password_hash,role,active,created_at,updated_at) VALUES (?,?,?,?,\'CONTENT_MANAGER\',1,?,?)','paged_'+i,'paged'+i+'@example.invalid','User page fixture '+String(i).padStart(3,'0'),passwordHash,at,at);});
 grant('governor','admin');const s=await login('admin'),calls:string[]=[],dom=await domFor(s,url=>{calls.push(url);});
 try{const doc=dom.window.document;await vi.waitFor(()=>expect(doc.querySelectorAll('#review-rows > div').length).toBeGreaterThan(0));
 expect(doc.querySelectorAll('#review-rows > div').length).toBeLessThanOrEqual(50);expect((doc.querySelector('#member-user') as HTMLSelectElement).value).toBe('');expect((doc.querySelector('#member-capabilities') as HTMLInputElement).value).toBe('');
 expect(calls.some(url=>url==='/api/systems/admin/access/users'||url==='/api/systems/admin/access/memberships')).toBe(false);
 (doc.querySelector('#member-load') as HTMLButtonElement).click();await vi.waitFor(()=>expect(doc.querySelector('#notice')!.textContent).toContain('اختر المستخدم صراحة'));
 const search=doc.querySelector('#review-search') as HTMLInputElement;search.value='paged60@example.invalid';search.dispatchEvent(new dom.window.Event('change'));
 await vi.waitFor(()=>expect(doc.querySelector('#review-rows')!.textContent).toContain('paged60@example.invalid'));expect(doc.querySelectorAll('#review-rows > div').length).toBe(1);(doc.querySelector('#review-rows button') as HTMLButtonElement).click();
 expect((doc.querySelector('#member-user') as HTMLSelectElement).value).toBe('paged_60');(doc.querySelector('#member-system') as HTMLSelectElement).value='catalogue';(doc.querySelector('#member-load') as HTMLButtonElement).click();
 await vi.waitFor(()=>expect(doc.querySelector('#notice')!.textContent).toContain('عضوية جديدة'));expect((doc.querySelector('#member-capabilities') as HTMLInputElement).value).toBe('');expect(db.get("SELECT * FROM system_memberships WHERE user_id='paged_60'")).toBeFalsy();
 }finally{dom.window.close();}
});
it('Administration read-only review exposes no membership selection or session mutation controls',async()=>{
 grant('governor','admin',['access:read']);const s=await login('admin'),dom=await domFor(s);try{const doc=dom.window.document;await vi.waitFor(()=>expect(doc.querySelectorAll('#review-rows > div').length).toBeGreaterThan(0));expect(doc.querySelector('#membership-form')!.classList.contains('hidden')).toBe(true);expect(doc.querySelector('#review-rows button')).toBeNull();const resource=doc.querySelector('#review-resource') as HTMLSelectElement;resource.value='sessions';resource.dispatchEvent(new dom.window.Event('change'));await vi.waitFor(()=>expect(doc.querySelector('#review-rows')!.textContent).toContain('revoked_at'));expect(doc.querySelector('#review-rows button')).toBeNull();}finally{dom.window.close();}
});
