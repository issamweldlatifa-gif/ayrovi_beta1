/** Synthetic file-backed recovery and same-process contention, never production acceptance. */
import express from 'express';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { performance, monitorEventLoopDelay } from 'node:perf_hooks';
import { spawnSync } from 'node:child_process';
import { it, expect } from 'vitest';
import { QatafoDatabase } from '../src/db/database';
import { hashPassword } from '../src/admin/auth';
import { backfillEmployeesFromAdminUsers } from '../src/erp-core/identity';
import { bootstrapCatalogue } from '../src/catalogue/bootstrap';
import { bootstrapCrm } from '../src/crm/bootstrap';
import { mountIndependentSystems } from '../src/independent-systems/routes';
import { setMembership, ensureSystemAccessSchema } from '../src/independent-systems/access';
import { systemCapabilities } from '../shared/independentSystems';

const origin={Host:'recovery.test',Origin:'http://recovery.test'},password='SyntheticRecoveryOnly2026!';
const digest=(p:string)=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const evidence:any={syntheticOnly:true,realRuntime:false,productionAcceptance:false,restoredOverLiveDatabase:false,checks:[]};
function saveEvidence(){if(process.env.G1_EVIDENCE_OUTPUT)fs.writeFileSync(path.join(process.env.G1_EVIDENCE_OUTPUT,'recovery-and-contention.json'),JSON.stringify(evidence,null,2)+'\n');}
function mount(db:QatafoDatabase){const app=express();app.use(express.json());mountIndependentSystems(app,db,true);return app;}
async function login(app:express.Express,key:string){const r=await request(app).post('/api/systems/'+key+'/auth/login').set(origin).send({email:'recovery@example.invalid',password});expect(r.status).toBe(200);return {key,cookie:r.headers['set-cookie'][0].split(';')[0],csrf:r.body.data.csrfToken};}
type Session=Awaited<ReturnType<typeof login>>;
function command(app:express.Express,s:Session,name:string,input:any,target?:any,key=randomUUID()){return request(app).post('/api/systems/'+s.key+'/operations/commands/'+name).set(origin).set('Cookie',s.cookie).set('x-csrf-token',s.csrf).set('Idempotency-Key',key).send({input,...(target?{targetId:target.id,expectedRevision:target.revision}:{})});}
function read(app:express.Express,s:Session,resource:string){return request(app).get('/api/systems/'+s.key+'/operations/'+resource).set('Cookie',s.cookie);}
function seed(filename:string){
 const db=new QatafoDatabase(filename);bootstrapCatalogue(db);bootstrapCrm(db);const at=new Date().toISOString();
 db.run("INSERT INTO admin_users(id,email,name,password_hash,role,active,created_at,updated_at) VALUES ('recovery','recovery@example.invalid','Synthetic recovery owner',?,'SUPER_ADMIN',1,?,?)",hashPassword(password),at,at);
 backfillEmployeesFromAdminUsers(db);ensureSystemAccessSchema(db);
 for(const key of ['catalogue','crm','cms'] as const)setMembership(db,{id:'recovery',name:'Synthetic recovery owner'},{userId:'recovery',systemKey:key,capabilities:systemCapabilities(key),active:true,reason:'Explicit synthetic recovery fixture'});
 return db;
}
const capture=(db:QatafoDatabase,tables:string[])=>Object.fromEntries(tables.map(t=>[t,db.all('SELECT * FROM '+t+' ORDER BY 1')]));

it('backs up committed WAL + file bytes, reopens only a new restore target, and reconciles newer source commands without overwriting them',async()=>{
 if(process.env.G1_ISOLATED_ROOT!==process.cwd())throw new Error('EXPLICIT_ISOLATED_RECOVERY_REQUIRED');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zayrovi-command-recovery-'));fs.chmodSync(root,0o700);
 const filename=path.join(root,'active.sqlite'),backupDir=path.join(root,'backups'),sourceFiles=path.join(root,'active-files'),restoreFiles=path.join(root,'restore-files');let source:QatafoDatabase|undefined,restored:QatafoDatabase|undefined;
 try{
  source=seed(filename);let app=mount(source);const cat=await login(app,'catalogue'),crm=await login(app,'crm'),cms=await login(app,'cms');
  const input={name:'WAL backed definition'},key=randomUUID(),created=await command(app,cat,'product.create',input,undefined,key);expect(created.status).toBe(200);const productId=created.body.data.id;
  fs.mkdirSync(path.join(sourceFiles,'hero'),{recursive:true});const media=path.join(sourceFiles,'hero/synthetic-product.svg');fs.writeFileSync(media,'<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><rect width="2" height="2" fill="black"/></svg>');
  const target=(await read(app,cat,'products/'+productId)).body.data;expect((await command(app,cat,'media.add',{url:'/uploads/hero/synthetic-product.svg',media_type:'IMAGE',is_primary:true},target)).status).toBe(200);
  const party=await command(app,crm,'party.create',{kind:'PROSPECT',name:'Recovery linked relationship'});expect(party.status).toBe(200);expect((await command(app,crm,'note.create',{partyId:party.body.data.party.id,content:'Synthetic durable recovery note'})).status).toBe(200);
  const channel=source.get<any>('SELECT id FROM story_publishers LIMIT 1').id;expect((await command(app,cms,'reel.create',{title:'Recovery editorial draft',channel_id:channel,video_url:'https://example.invalid/recovery.mp4'})).status).toBe(200);
  const tables=['products','catalogue_media','catalogue_variants','crm360_parties','crm360_notes','reels','content_products','system_command_receipts','system_memberships','system_sessions','audit_logs','erp_events','erp_role_permissions'];const before=capture(source,tables);
  // Invoke the actual backup script with the runner's clean test environment.
  const backup=spawnSync(process.execPath,['scripts/backup-sqlite.mjs'],{cwd:process.cwd(),env:{...process.env,DATABASE_PATH:filename,BACKUP_DIR:backupDir,BACKUP_REQUIRE_EXTERNAL:'false'},encoding:'utf8',timeout:30000});expect(backup.status,backup.stderr).toBe(0);
  const copies=fs.readdirSync(backupDir).filter(n=>n.startsWith('zayrovi-')&&n.endsWith('.sqlite'));expect(copies).toHaveLength(1);const backupPath=path.join(backupDir,copies[0]),backupHash=digest(backupPath);
  const verify=spawnSync(process.execPath,['scripts/verify-sqlite-backup.mjs',backupPath],{encoding:'utf8',timeout:30000});expect(verify.status,verify.stderr).toBe(0);expect(JSON.parse(verify.stdout)).toMatchObject({success:true,integrity:'ok',foreignKeyViolations:0});
  // Simulate a later legitimate transaction. It must remain in the source.
  const newerKey=randomUUID();expect((await command(app,cat,'product.create',{name:'Newer transaction must survive'},undefined,newerKey)).status).toBe(200);
  const sourceAfter=capture(source,tables);const destination=path.join(root,'restored.sqlite');expect(fs.existsSync(destination)).toBe(false);fs.copyFileSync(backupPath,destination,fs.constants.COPYFILE_EXCL);fs.cpSync(sourceFiles,restoreFiles,{recursive:true,errorOnExist:true,force:false});expect(digest(path.join(restoreFiles,'hero/synthetic-product.svg'))).toBe(digest(media));
  for(let i=0;i<2;i++){
   restored=new QatafoDatabase(destination);app=mount(restored);expect(capture(restored,tables)).toEqual(before);const replay=await command(app,cat,'product.create',input,undefined,key);expect(replay.status).toBe(200);expect(replay.body.replayed).toBe(true);expect(capture(restored,tables)).toEqual(before);expect(restored.get("SELECT id FROM products WHERE name='Newer transaction must survive'")).toBeFalsy();expect(restored.get('PRAGMA integrity_check')).toEqual({integrity_check:'ok'});expect(restored.all('PRAGMA foreign_key_check')).toEqual([]);restored.close();restored=undefined;
  }
  expect(capture(source,tables)).toEqual(sourceAfter);expect(source.get('SELECT command_key FROM system_command_receipts WHERE command_key=?',newerKey)).toBeTruthy();expect(digest(backupPath)).toBe(backupHash);
  evidence.checks.push({backupScript:true,backupVerificationScript:true,fileBacked:true,walCommittedRowsRecovered:true,restoredReopens:2,receiptReplayWithoutDuplicate:true,fileManifest:{files:1,bytes:fs.statSync(media).size,sha256:digest(media)},sourceNewerTransactionsPreserved:true,newerSourceCommandsRequiringReconciliation:1,backupSha256:backupHash,integrity:'ok',foreignKeyViolations:0});
 }finally{restored?.close();source?.close();fs.rmSync(root,{recursive:true,force:true});saveEvidence();}
},90000);

it('serves bounded reads during same-process contention and commits one same-key command and one same-revision writer',async()=>{
 if(process.env.G1_ISOLATED_ROOT!==process.cwd())throw new Error('EXPLICIT_ISOLATED_RECOVERY_REQUIRED');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zayrovi-command-contention-'));let db:QatafoDatabase|undefined;const delay=monitorEventLoopDelay({resolution:10});
 try{
  db=seed(path.join(root,'fixture.sqlite'));const app=mount(db),s=await login(app,'catalogue'),key=randomUUID(),input={name:'Concurrent same key fixture'};const beforeReceipts=db.get<any>('SELECT COUNT(*) n FROM system_command_receipts').n;
  const duplicate=await Promise.all(Array.from({length:12},()=>command(app,s,'product.create',input,undefined,key)));expect(duplicate.map(r=>r.status)).toEqual(Array(12).fill(200));expect(duplicate.filter(r=>!r.body.replayed)).toHaveLength(1);expect(db.get<any>('SELECT COUNT(*) n FROM system_command_receipts').n).toBe(beforeReceipts+1);expect(new Set(duplicate.map(r=>r.body.data.id)).size).toBe(1);
  const target=(await read(app,s,'products/'+duplicate[0].body.data.id)).body.data;const revisions=await Promise.all(Array.from({length:12},(_,i)=>command(app,s,'product.update',{description:'Concurrent edit '+i},target)));expect(revisions.filter(r=>r.status===200)).toHaveLength(1);expect(revisions.filter(r=>r.status===409&&r.body.code==='STALE_REVISION')).toHaveLength(11);
  const memoryBefore=process.memoryUsage(),cpuBefore=process.cpuUsage(),start=performance.now(),latencies:number[]=[];delay.enable();let index=0;
  await Promise.all(Array.from({length:8},async()=>{while(index++<160){const t=performance.now(),r=await read(app,s,'products?pageSize=10');latencies.push(performance.now()-t);expect(r.status).toBe(200);expect(r.body.data.items.length).toBeLessThanOrEqual(10);}}));delay.disable();latencies.sort((a,b)=>a-b);expect(latencies).toHaveLength(160);
  const cpu=process.cpuUsage(cpuBefore);expect(db.all('PRAGMA foreign_key_check')).toEqual([]);expect(db.get('PRAGMA integrity_check')).toEqual({integrity_check:'ok'});
  evidence.checks.push({contentionModel:'same-process HTTP/SQLite serialization; NOT multi-process or production capacity',simultaneousSameKeyRequests:12,committedSameKeyWrites:1,sameRevisionRequests:12,staleWritersRejected:11,readRequests:160,parallelReadClients:8,pageSize:10,elapsedMs:performance.now()-start,p50Ms:latencies[Math.floor(latencies.length*.5)],p95Ms:latencies[Math.floor(latencies.length*.95)],maxMs:latencies.at(-1),rssBefore:memoryBefore.rss,rssAfter:process.memoryUsage().rss,cpuUserMicroseconds:cpu.user,cpuSystemMicroseconds:cpu.system,eventLoopP95Ms:delay.percentile(95)/1e6,productionLatencySloEstablished:false});
 }finally{delay.disable();db?.close();fs.rmSync(root,{recursive:true,force:true});saveEvidence();}
},90000);
