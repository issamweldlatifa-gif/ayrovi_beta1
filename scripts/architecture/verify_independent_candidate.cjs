#!/usr/bin/env node
/** Verify the actual built bundle on synthetic in-memory data, never a live service. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const root=process.cwd(),mode=process.env.ZAYROVI_INDEPENDENT_SYSTEMS;
if(process.env.NODE_ENV!=='test'||process.env.G1_ISOLATED_ROOT!==root||fs.existsSync(path.join(root,'.git'))||fs.existsSync(path.join(root,'.env'))||!fs.existsSync(path.join(root,'.g1-isolated-worktree.json'))||!['on','off'].includes(mode)||!process.env.G1_EVIDENCE_OUTPUT)throw new Error('EXPLICIT_ISOLATED_BUNDLE_VERIFICATION_REQUIRED');
const request=require('supertest'),file=path.join(root,'dist/server.js');
const hash=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const systems=['control','commerce','finance','catalogue','inventory','purchasing','logistics','crm','discovery','aywebs-ops','cms','merchant-ops','ads-ops','intelligence','admin','platform'];
const {app,db}=require(file);
(async()=>{
 try{
  const ready=await request(app).get('/api/ready');assert.equal(ready.status,200);assert.equal(ready.body.database,'ok');
  for(const url of ['/api/public/hero-slides','/api/public/stories','/api/public/social/reels']){const r=await request(app).get(url);assert.equal(r.status,200,url);assert.match(r.headers['content-type'],/application\/json/);}
  assert.equal((await request(app).get('/api/admin/orders')).status,401);
  const privateFile=await request(app).get('/uploads/payment-proofs/synthetic-missing.pdf');assert.equal(privateFile.status,403);assert.equal(privateFile.body.code,'PRIVATE_DOCUMENT_NOT_PUBLIC');
  const legacy=await request(app).get('/admin?section=products');assert.equal(legacy.status,200);assert.match(legacy.text,/<!doctype html>/i);assert(!legacy.text.includes('zayrovi:test-spa-shell'));
  for(const key of systems){
   assert.equal((await request(app).get('/api/systems/'+key+'/auth/me')).status,mode==='on'?401:404,key);
   if(mode==='on'){const r=await request(app).get('/'+key+'/login');assert.equal(r.status,200,key);assert.match(r.headers['content-security-policy'],/script-src 'nonce-/);assert(r.text.includes('"key":"'+key+'"'));}
  }
  if(mode==='on'){assert.equal(db.get('SELECT COUNT(*) n FROM system_memberships').n,0);assert.equal(db.get('SELECT COUNT(*) n FROM system_command_receipts').n,0);}
  else assert.equal(db.get("SELECT name FROM sqlite_master WHERE name='system_memberships'"),undefined);
  assert.deepEqual(db.all('PRAGMA foreign_key_check'),[]);assert.deepEqual(db.get('PRAGMA integrity_check'),{integrity_check:'ok'});
  const evidence={success:true,syntheticOnly:true,bundleSha256:hash,node:process.version,feature:mode,systemsChecked:16,actualCompiledSpa:true,legacyAdminCompatibility:true,publicCmsReadContracts:true,adminAuthenticationGate:true,privateUploadDenial:true,automaticMemberships:false,externalProvidersTested:false,realRuntime:false,deploymentIdentity:ready.body,integrity:'ok',foreignKeyViolations:0};
  fs.writeFileSync(path.join(process.env.G1_EVIDENCE_OUTPUT,'bundle-'+mode+'.json'),JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence));
 }finally{db.close();}
})().then(()=>process.exit(0),error=>{console.error('ISOLATED_BUNDLE_VERIFICATION_FAILED',error instanceof assert.AssertionError?error.message:error.code||error.name);process.exit(1);});
