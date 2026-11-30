/** Real Chromium over isolated self-signed HTTPS. No real DB/files/services.
 * Run only via the browser profile; a missing browser is a failure, not a skip. */
import express from 'express';
import { createServer,type Server } from 'node:https';
import { request as proxyRequest,type Server as BackendServer } from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { beforeAll,afterAll,it,expect } from 'vitest';
import { chromium,type Browser,type BrowserContext,type Page } from 'playwright';
import { QatafoDatabase } from '../src/db/database';
import { hashPassword } from '../src/admin/auth';
import { createPublicRouter } from '../src/public/routes';
import { mountIndependentSystems } from '../src/independent-systems/routes';
import { setMembership } from '../src/independent-systems/access';
import { bootstrapCatalogue } from '../src/catalogue/bootstrap';
import { bootstrapCrm } from '../src/crm/bootstrap';
import { systemCapabilities } from '../shared/independentSystems';
let db:QatafoDatabase,browser:Browser,server:Server,backend:BackendServer,root:string,base:string;
const previousNodeEnv=process.env.NODE_ENV;
const pass='SyntheticBrowserOnly2026!',evidence:any={syntheticOnly:true,selfSignedHttps:true,physicalMobileDevice:false,realRuntime:false,tlsTerminatedAtSyntheticProxy:true,trustedProxyHops:1,checks:[]};
beforeAll(async()=>{
 if(!process.env.G1_BROWSER_EXECUTABLE||process.env.G1_ISOLATED_ROOT!==process.cwd())throw new Error('EXPLICIT_ISOLATED_BROWSER_REQUIRED');
 root=fs.mkdtempSync(path.join(os.tmpdir(),'zayrovi-browser-'));
 const result=spawnSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',path.join(root,'key.pem'),'-out',path.join(root,'cert.pem'),'-days','1','-subj','/CN=localhost'],{encoding:'utf8'});if(result.status!==0)throw new Error('SYNTHETIC_TLS_CERT_FAILED');
 db=new QatafoDatabase(':memory:');bootstrapCatalogue(db);bootstrapCrm(db);const at=new Date().toISOString();db.run("INSERT INTO admin_users(id,email,name,password_hash,role,active,created_at,updated_at) VALUES ('browser_governor','browser@example.invalid','Synthetic browser governor',?,'SUPER_ADMIN',1,?,?)",hashPassword(pass),at,at);
 // Exercise the production cookie flag over local TLS, without importing/booting server.ts.
 process.env.NODE_ENV='production';
 const app=express();app.set('trust proxy',1);app.use(express.json());mountIndependentSystems(app,db,true);app.use('/api/public',createPublicRouter(db));
 for(const key of ['catalogue','crm','cms','admin']as const)setMembership(db,{id:'browser_governor',name:'Synthetic browser governor'},{userId:'browser_governor',systemKey:key,capabilities:systemCapabilities(key),active:true,reason:'Explicit isolated browser fixture'});
 backend=app.listen(0,'0.0.0.0');await once(backend,'listening');
 server=createServer({key:fs.readFileSync(path.join(root,'key.pem')),cert:fs.readFileSync(path.join(root,'cert.pem'))},(req,res)=>{
  // Model the existing one-hop TLS terminator, overriding untrusted forwarded headers.
  const upstream=proxyRequest({hostname:'127.0.0.1',port:(backend.address() as any).port,path:req.url,method:req.method,headers:{...req.headers,'x-forwarded-proto':'https','x-forwarded-for':req.socket.remoteAddress||'127.0.0.1'}},response=>{res.writeHead(response.statusCode||502,response.headers);response.pipe(res);});
  upstream.on('error',()=>{res.writeHead(502);res.end();});req.pipe(upstream);
 });server.listen(0,'0.0.0.0');await once(server,'listening');base='https://127.0.0.1:'+(server.address() as any).port;
 browser=await chromium.launch({executablePath:process.env.G1_BROWSER_EXECUTABLE,headless:true,env:{...process.env,...(process.env.G1_BROWSER_LIBRARY_DIR?{LD_LIBRARY_PATH:process.env.G1_BROWSER_LIBRARY_DIR}:{})},args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--disable-gpu']});evidence.browserVersion=browser.version();evidence.webSecurityDisabled=false;evidence.sourceRoot=process.cwd();
},120000);
afterAll(async()=>{await browser?.close();if(server)await new Promise<void>(resolve=>server.close(()=>resolve()));if(backend)await new Promise<void>(resolve=>backend.close(()=>resolve()));db?.close();process.env.NODE_ENV=previousNodeEnv;if(root)fs.rmSync(root,{recursive:true,force:true});if(process.env.G1_EVIDENCE_OUTPUT)fs.writeFileSync(path.join(process.env.G1_EVIDENCE_OUTPUT,'browser-evidence.json'),JSON.stringify(evidence,null,2)+'\n');});
async function context(mobile=false){const c=await browser.newContext({ignoreHTTPSErrors:true,viewport:mobile?{width:390,height:844}:{width:1365,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1});c.setDefaultTimeout(15000);c.setDefaultNavigationTimeout(20000);await c.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());return c;}
async function login(page:Page,key:string){await page.goto(base+'/'+key+'/login');await page.locator('[name=email]').fill('browser@example.invalid');await page.locator('[name=password]').fill(pass);await page.locator('#login-form button').click();await page.waitForURL(base+'/'+key);await page.locator(key==='admin'?'#access-review':'#operations').waitFor({state:'visible'});}
async function noOverflow(page:Page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);}
async function shot(page:Page,name:string){if(process.env.G1_EVIDENCE_OUTPUT)await page.screenshot({path:path.join(process.env.G1_EVIDENCE_OUTPUT,name+'.png'),fullPage:true});}
for(const mobile of [false,true])it(`real ${mobile?'mobile viewport':'desktop'} Catalogue → CRM → Reels → Stories → access governance under CSP`,async()=>{
 const c=await context(mobile),page=await c.newPage(),errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 try{
  await login(page,'catalogue');await page.locator('#definition-name').fill('Browser product '+mobile);await page.locator('#definition-form button[data-cap="catalogue:write"]').click();await page.waitForFunction(()=>document.querySelector('#op-result')?.textContent?.includes('Browser product'));await noOverflow(page);await shot(page,'catalogue-'+(mobile?'mobile':'desktop'));
  const cookie=(await c.cookies()).find(x=>x.name==='zayrovi_system_catalogue_v1')!;expect(cookie).toMatchObject({httpOnly:true,secure:true,sameSite:'Strict',path:'/api/systems/catalogue'});
  expect((await c.request.get(base+'/api/systems/crm/operations/parties')).status()).toBe(401);
  expect((await c.request.post(base+'/api/systems/catalogue/auth/login',{headers:{Origin:'https://foreign.example.invalid','x-forwarded-proto':'https'},data:{email:'browser@example.invalid',password:pass}})).status()).toBe(403);
  await login(page,'crm');await page.locator('#party-name').fill('Browser relationship '+mobile);await page.locator('#party-form button[data-cap="crm:write"]').click();await page.waitForFunction(()=>document.querySelector('#op-result')?.textContent?.includes('Browser relationship'));await page.locator('#contact-first').fill('Browser contact');await page.locator('#contact-form button').click();await page.waitForFunction(()=>document.querySelector('#op-result')?.textContent?.includes('Browser contact'));await noOverflow(page);await shot(page,'crm-'+(mobile?'mobile':'desktop'));
  await login(page,'cms');await page.locator('#op-resource').selectOption('reels');await page.locator('#reel-editor').waitFor({state:'visible'});await page.locator('#reel-title').fill('Browser Reel '+mobile);await page.locator('#reel-video').fill('https://example.invalid/browser.mp4');await page.locator('#reel-form button[data-cap="cms:write"]').click();await page.waitForFunction(()=>document.querySelector('#op-result')?.textContent?.includes('Browser Reel'));await noOverflow(page);await shot(page,'reels-'+(mobile?'mobile':'desktop'));
  await page.locator('#op-resource').selectOption('stories');await page.locator('#story-editor').waitFor({state:'visible'});await page.locator('#story-title').fill('Browser Story '+mobile);await page.locator('#story-media').fill('/media/stories/coffee.jpg');await page.locator('#story-date').fill(new Date(Date.now()-60000).toISOString().slice(0,16));await page.locator('#story-form button[data-cap="cms:write"]').click();await page.waitForFunction(()=>document.querySelector('#story-state')?.textContent?.includes('DRAFT'));await page.locator('#story-publish').click();await page.waitForFunction(()=>document.querySelector('#story-state')?.textContent?.includes('PUBLISHED'));const publicStories=await c.request.get(base+'/api/public/stories');expect((await publicStories.json()).data.some((row:any)=>row.title==='Browser Story '+mobile)).toBe(true);await noOverflow(page);await shot(page,'stories-'+(mobile?'mobile':'desktop'));
  await login(page,'admin');await page.locator('#review-resource').selectOption('sessions');await page.waitForFunction(()=>document.querySelector('#review-rows')?.textContent?.includes('system_key'));await noOverflow(page);await shot(page,'governance-'+(mobile?'mobile':'desktop'));
  await page.locator('#review-resource').focus();expect(await page.locator('#review-resource').evaluate(el=>el===document.activeElement)).toBe(true);await page.keyboard.press('Tab');expect(await page.evaluate(()=>document.activeElement?.id)).toBe('review-search');
  await page.evaluate(()=>{(window as any).__cspViolations=[];document.addEventListener('securitypolicyviolation',e=>(window as any).__cspViolations.push(e.violatedDirective));const script=document.createElement('script');script.textContent='window.__unexpectedInline=true';document.body.append(script);});await page.waitForFunction(()=>(window as any).__cspViolations.length>0);expect(await page.evaluate(()=>(window as any).__unexpectedInline)).toBeUndefined();expect(errors).toEqual([]);
  evidence.checks.push({viewport:mobile?'390x844 touch emulation':'1365x900',domainWrites:['catalogue.product.create','crm.party.create','crm.contact.create','cms.reel.create','cms.story.create','cms.story.publish'],governanceSessionReview:true,secureHttpOnlyPathScopedCookie:true,crossSystemDenial:true,proxyOriginForgeryDenied:true,inlineCspBlocked:true,keyboardFocus:true,noHorizontalOverflow:true,pageErrors:errors});
 }catch(error){await shot(page,'FAILED-'+(mobile?'mobile':'desktop'));evidence.checks.push({failedViewport:mobile?'mobile':'desktop',geometry:await page.evaluate(()=>({scrollY,innerHeight,visual:visualViewport?{height:visualViewport.height,offsetTop:visualViewport.offsetTop,scale:visualViewport.scale}:null,button:document.querySelector('#story-publish')?.getBoundingClientRect().toJSON()}))});throw error;}finally{await c.close();}
},120000);
it('actual browser retry after a committed response is lost does not duplicate the command',async()=>{
 const c=await context(),page=await c.newPage();try{await login(page,'catalogue');let lost=false;await page.route('**/operations/commands/product.create',async route=>{if(!lost){lost=true;await route.fetch();await route.abort();}else await route.continue();});await page.locator('#definition-name').fill('Browser uncertain response fixture');await page.locator('#definition-form button[data-cap="catalogue:write"]').click();await page.locator('#op-retry').waitFor({state:'visible'});await page.locator('#op-retry').click();await page.locator('#op-retry').waitFor({state:'hidden'});expect(db.get<any>("SELECT COUNT(*) n FROM products WHERE name='Browser uncertain response fixture'").n).toBe(1);evidence.checks.push({committedResponseLossBrowserRetry:true,oneDefinition:true});}finally{await c.close();}
},120000);

it('Story response-loss retry reconciles the selected aggregate instead of creating a second intent',async()=>{
 const c=await context(),page=await c.newPage();try{await login(page,'cms');await page.locator('#op-resource').selectOption('stories');let lost=false;await page.route('**/operations/commands/story.create',async route=>{if(!lost){lost=true;await route.fetch();await route.abort();}else await route.continue();});await page.locator('#story-title').fill('Story uncertain browser response');await page.locator('#story-media').fill('/media/stories/coffee.jpg');await page.locator('#story-date').fill(new Date(Date.now()-60000).toISOString().slice(0,16));await page.locator('#story-form button[data-cap="cms:write"]').click();await page.locator('#op-retry').waitFor({state:'visible'});await page.locator('#op-retry').click();await page.waitForFunction(()=>document.querySelector('#story-state')?.textContent?.includes('DRAFT'));await page.locator('#story-title').fill('Story reconciled browser response');await page.locator('#story-form button[data-cap="cms:write"]').click();await page.waitForFunction(()=>document.querySelector('#op-result')?.textContent?.includes('Story reconciled browser response'));expect(db.get<any>("SELECT COUNT(*) n FROM stories WHERE title IN ('Story uncertain browser response','Story reconciled browser response')").n).toBe(1);evidence.checks.push({storyCommittedResponseLoss:true,selectedAggregateAfterReplay:true,followupIsUpdateNotDuplicateCreate:true});}finally{await c.close();}
},120000);

it('approved live shell: explicit memberships, real target reauthentication, responsive RTL/LTR and unchanged artwork under CSP',async()=>{
 const c=await context(),page=await c.newPage(),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await login(page,'catalogue');
  expect(await page.locator('#assigned-systems a').evaluateAll(a=>a.map(el=>el.getAttribute('href')))).toEqual(['/catalogue','/crm','/cms','/admin']);
  expect(await page.locator('#assigned-systems a[aria-current=page]').getAttribute('href')).toBe('/catalogue');
  expect(await page.locator('.system-brand img').evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true);
  expect(await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)');
  expect(await page.locator('body').evaluate(el=>getComputedStyle(el).getPropertyValue('--system-accent').trim())).toBe('#0e7490');
  for(const width of [1440,768,390,320])for(const dir of ['rtl','ltr']){await page.setViewportSize({width,height:900});await page.evaluate(d=>document.documentElement.dir=d,dir);await noOverflow(page);}
  await shot(page,'approved-shell-catalogue-compact-ltr');
  await page.locator('#op-search').fill('definitely-no-such-definition-7b8e');await page.locator('#op-refresh').click();await page.locator('#op-empty').waitFor({state:'visible'});expect(await page.locator('#op-list button').count()).toBe(0);expect(await page.locator('#op-list').getAttribute('aria-busy')).toBe('false');await page.locator('#op-search').fill('');await page.locator('#op-refresh').click();await page.locator('#op-empty').waitFor({state:'hidden'});
  await page.locator('#assigned-systems a[href="/crm"]').click();await page.waitForURL(base+'/crm/login');
  expect((await c.request.get(base+'/api/systems/crm/auth/me')).status()).toBe(401);
  const catalogueSession=db.get<any>("SELECT id FROM system_sessions WHERE system_key='catalogue' AND user_id='browser_governor' AND revoked_at IS NULL ORDER BY created_at DESC LIMIT 1");
  db.run('UPDATE system_sessions SET revoked_at=? WHERE id=?',new Date().toISOString(),catalogueSession.id);
  await page.goto(base+'/catalogue');await page.waitForURL(base+'/catalogue/login');await page.locator('#signin').waitFor({state:'visible'});
  expect(await page.locator('#workspace').isVisible()).toBe(false);
  expect(errors).toEqual([]);
  evidence.checks.push({approvedLiveTheme:true,scopedMembershipNavigation:true,noCrossSystemSessionTransfer:true,revokedSessionRedirect:true,realApiResponses:true,layoutWidths:[1440,768,390,320],directions:['rtl','ltr'],officialArtworkLoaded:true,physicalDevice:false});
 }finally{await c.close();}
},120000);

it('Admin supplies all sixteen /system entries without implicit grants, password changes or destination sessions',async()=>{
 const c=await context(),page=await c.newPage();
 try{
  const passwordBefore=db.get<any>("SELECT password_hash FROM admin_users WHERE id='browser_governor'").password_hash;
  const membershipsBefore=db.all('SELECT * FROM system_memberships ORDER BY system_key,user_id');
  await login(page,'admin');await page.locator('#system-launchpad').waitFor({state:'visible'});
  expect(await page.locator('.launchpad-card').count()).toBe(16);
  expect(await page.locator('.launchpad-login').evaluateAll(a=>a.map(el=>el.getAttribute('href')))).toEqual(['control','commerce','finance','catalogue','inventory','purchasing','logistics','crm','discovery','aywebs-ops','cms','merchant-ops','ads-ops','intelligence','admin','platform'].map(k=>'/'+k+'/login'));
  expect(await page.locator('.launchpad-access[data-access=assigned]').count()).toBe(4);
  expect(await page.locator('.launchpad-access[data-access=unassigned]').count()).toBe(12);
  expect(await page.locator('.launchpad-card[data-system=finance] .launchpad-open').count()).toBe(0);
  await page.locator('#launchpad-search').fill('/crm');expect(await page.locator('.launchpad-card:visible').count()).toBe(1);await page.locator('#launchpad-search').fill('');
  const sessionsBefore=db.get<any>('SELECT COUNT(*) n FROM system_sessions').n;
  await page.locator('.launchpad-manage[data-target-system=crm]').click();
  expect(await page.locator('#member-system').inputValue()).toBe('crm');expect(await page.locator('#member-user').inputValue()).toBe('');expect(await page.locator('#member-capabilities').inputValue()).toBe('');
  expect(db.all('SELECT * FROM system_memberships ORDER BY system_key,user_id')).toEqual(membershipsBefore);
  expect(db.get<any>('SELECT COUNT(*) n FROM system_sessions').n).toBe(sessionsBefore);
  expect(db.get<any>("SELECT password_hash FROM admin_users WHERE id='browser_governor'").password_hash).toBe(passwordBefore);
  await page.setViewportSize({width:390,height:844});await page.locator('#system-launchpad').scrollIntoViewIfNeeded();await noOverflow(page);await shot(page,'admin-sixteen-system-launchpad');
  await page.locator('.launchpad-card[data-system=finance] .launchpad-login').click();await page.waitForURL(base+'/finance/login');
  await page.locator('[name=email]').fill('browser@example.invalid');await page.locator('[name=password]').fill(pass);await page.locator('#login-form button').click();await page.waitForFunction(()=>document.querySelector('#notice')?.textContent?.includes('SYSTEM_MEMBERSHIP_REQUIRED'));
  expect(await page.locator('#workspace').isVisible()).toBe(false);
  evidence.checks.push({adminEntries:16,passwordUnchanged:true,explicitTargetUserStillRequired:true,noAutomaticGrants:true,noDestinationSessionIssued:true,unassignedFinanceDeniedWithValidCredentials:true});
 }finally{await c.close();}
},120000);

it('Admin review ignores late records and exposes real loading, empty and failed states without stale actions',async()=>{
 const c=await context(),page=await c.newPage();let release=()=>{};
 try{
  await login(page,'admin');await page.waitForFunction(()=>document.querySelector('#review-rows')?.getAttribute('aria-busy')==='false');
  let started!:()=>void;const pending=new Promise<void>(resolve=>started=resolve),gate=new Promise<void>(resolve=>release=resolve);
  await page.route('**/access/governance/sessions?*',async route=>{const response=await route.fetch();started();await gate;await route.fulfill({response});});
  await page.locator('#review-resource').selectOption('sessions');await pending;
  expect(await page.locator('#review-rows').getAttribute('aria-busy')).toBe('true');expect(await page.locator('#review-rows > *').count()).toBe(0);expect(await page.locator('#review-next').isDisabled()).toBe(true);
  await page.locator('#review-resource').selectOption('users');await page.waitForFunction(()=>document.querySelector('#review-state')?.textContent?.includes('المستخدمون')&&document.querySelector('#review-rows')?.getAttribute('aria-busy')==='false');
  const late=page.waitForResponse(response=>response.url().includes('/access/governance/sessions?'));release();await late;
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  expect(await page.locator('#review-state').textContent()).toContain('المستخدمون');expect(await page.locator('#review-rows').textContent()).not.toContain('system_key');
  await page.locator('#review-search').fill('no-such-synthetic-user-ae87');await page.locator('#review-refresh').click();await page.waitForFunction(()=>document.querySelector('#review-state')?.textContent?.includes('لا توجد نتائج')&&document.querySelector('#review-rows')?.getAttribute('aria-busy')==='false');expect(await page.locator('#review-rows > *').count()).toBe(0);
  await page.route('**/access/governance/users?*',route=>route.abort());await page.locator('#review-refresh').click();await page.waitForFunction(()=>document.querySelector('#review-state')?.textContent?.includes('تعذّر تحميل')&&document.querySelector('#review-rows')?.getAttribute('aria-busy')==='false');
  expect(await page.locator('#review-rows > *').count()).toBe(0);expect(await page.locator('#review-prev').isDisabled()).toBe(true);expect(await page.locator('#review-next').isDisabled()).toBe(true);
  evidence.checks.push({governanceStaleResponseIgnored:true,realLoadingEmptyFailedStates:true,noStaleReviewActions:true});
 }finally{release();await c.close();}
},120000);

it('late membership reads cannot populate or authorize a different selected system in the Admin editor',async()=>{
 const c=await context(),page=await c.newPage();let release=()=>{};
 try{
  await login(page,'admin');await page.locator('#review-rows button').first().click();await page.locator('#member-system').selectOption('catalogue');
  const before=db.all('SELECT * FROM system_memberships ORDER BY system_key,user_id');
  let started!:()=>void;const pending=new Promise<void>(resolve=>started=resolve),gate=new Promise<void>(resolve=>release=resolve);
  await page.route('**/access/governance/memberships/*',async route=>{const response=await route.fetch();started();await gate;await route.fulfill({response});});
  await page.locator('#member-load').click();await pending;await page.locator('#member-system').selectOption('crm');
  const late=page.waitForResponse(response=>response.url().includes('/access/governance/memberships/'));release();await late;
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  expect(await page.locator('#member-capabilities').inputValue()).toBe('');
  await page.locator('#member-capabilities').fill('crm:read');await page.locator('#member-reason').fill('Synthetic stale-read safety test');
  await page.locator('#membership-form button:not([type="button"])').click();await page.waitForFunction(()=>document.querySelector('#notice')?.textContent?.includes('حمّل العضوية أولاً'));
  expect(db.all('SELECT * FROM system_memberships ORDER BY system_key,user_id')).toEqual(before);
  evidence.checks.push({staleMembershipReadIgnored:true,selectedTargetRequiresOwnLoadedRevision:true,noMembershipWrites:true});
 }finally{release();await c.close();}
},120000);
