/** Explicit domain ports. Never remount legacy routers, initialize grants, or impersonate an Admin session. */
import { Router,type Request } from 'express';
import type { QatafoDatabase } from '../db/database';
import { requireSystem,capabilitiesOf,auditAccess,resolveSystemSession,hash } from './access';
import { CommandError,executeCommand,revisionOf,type Operation } from './commands';
import { can } from '../erp-core/permissions';
import { catalogueList,catalogueDetail,catalogueOperations } from '../catalogue/systemOperations';
import { getCategory } from '../catalogue/categories';
import { getBrand } from '../catalogue/brands';
import { crmList,crmDetail,crmOperations,crmTimeline } from '../crm/systemOperations';
import { getNews,listNews,newsOperations } from '../cms/news';
import { reelOperations,reelDetail,reelSnapshot,listReels,listReelPublishers } from '../cms/reels';
import { storyOperations,storySnapshot,storyDetail,listStories } from '../cms/stories';
import { SYSTEM_OWNERSHIP,type OperationalSystem } from '../../shared/systemOwnership';

const systemOf=(req:Request)=>req.params.systemKey as OperationalSystem;
const RESOURCES={ catalogue:{products:'product',categories:'category',brands:'brand',attributes:'product_attribute'},
  crm:{parties:'party',tasks:'task',contacts:'contact',activities:'activity',notes:'note'},cms:{news:'news',reels:'reel',stories:'story',publishers:'reel'} };
function domainAuthority(db:QatafoDatabase,req:Request,key:OperationalSystem,action:string,resource:string,capability:string) {
  const s=(req as any).systemSession;
  const cap=capabilitiesOf(s).includes(capability);
  // These initial lists are global: a scoped grant must NEVER become an unfiltered list.
  // Narrow-scope access stays closed until owner-aware query/record predicates are implemented.
  const decision=can(db,s.role,{module:key==='catalogue'?'catalog':key==='crm'?'crm360':'cms',action,resourceType:resource});
  if(!cap||!decision.allowed||decision.scope!=='all') {
    auditAccess(db,{id:s.user_id,name:s.name,ipAddress:req.ip||null},'SYSTEM_OPERATION_DENIED',key,{action,resource,capability,scope:decision.scope});
    throw new CommandError(403,'DOMAIN_AUTHORITY_REQUIRED');
  }
}
export function createOperationalApi(db:QatafoDatabase) {
  const router=Router({mergeParams:true});
  const operations={catalogue:catalogueOperations(db),crm:crmOperations(db),cms:{...newsOperations(db),...reelOperations(db),...storyOperations(db)}};
  router.use(requireSystem(db));
  router.use((req,_res,next)=> {
    if(!Object.prototype.hasOwnProperty.call(operations,req.params.systemKey))return next(new CommandError(404,'SYSTEM_OPERATION_NOT_IMPLEMENTED'));
    next();
  });
  router.get('/contracts',(req,res,next)=>{try {
    const key=systemOf(req);
    domainAuthority(db,req,key,key==='crm'?'view':'read',key==='catalogue'?'product':key==='crm'?'party':'news',key+':read');
    res.json({success:true,data:{ownership:SYSTEM_OWNERSHIP[key],commands:Object.fromEntries(Object.entries(operations[key]).map(([name,op])=>[name,{capability:op.capability,readCapability:key+':read',action:op.action,resource:op.resource,fields:op.fields,targetRequired:!!op.snapshot}]))}});
  }catch(e){next(e);}});
  router.get('/:resource',(req,res,next)=>{try {
    const key=systemOf(req);const resources=RESOURCES[key];
    if(!Object.prototype.hasOwnProperty.call(resources,req.params.resource))throw new CommandError(404,'RESOURCE_NOT_FOUND');
    domainAuthority(db,req,key,key==='crm'?'view':'read',resources[req.params.resource],key+':read');
    const result=key==='catalogue'?catalogueList(db,req.params.resource,req.query):key==='crm'?crmList(db,req.params.resource,req.query):req.params.resource==='stories'?listStories(db,req.query):req.params.resource==='reels'?listReels(db,req.query):req.params.resource==='publishers'?listReelPublishers(db,req.query):listNews(db,req.query);
    res.json({success:true,data:result});
  }catch(e){next(e);}});
  router.get('/:resource/:id',(req,res,next)=>{try {
    const key=systemOf(req),resources=RESOURCES[key];
    if(!Object.prototype.hasOwnProperty.call(resources,req.params.resource))throw new CommandError(404,'RESOURCE_NOT_FOUND');
    domainAuthority(db,req,key,key==='crm'?'view':'read',resources[req.params.resource],key+':read');
    const resource=req.params.resource,id=req.params.id;let detail:any;
    if(key==='catalogue') {
      if(resource==='products')detail=catalogueDetail(db,id);
      else {const row=resource==='categories'?getCategory(db,id):resource==='brands'?getBrand(db,id):db.get('SELECT * FROM catalogue_attributes WHERE id=?',id);detail=row?{...row,revision:revisionOf(row)}:null;}
    } else if(key==='crm') detail=crmDetail(db,resource,id);
    else if(resource==='stories')detail=storyDetail(db,id);else if(resource==='reels')detail=reelDetail(db,id);else if(resource==='news'){const row=getNews(db,id);detail=row?{...row,revision:revisionOf(row)}:null;}
    if(!detail)throw new CommandError(404,'RESOURCE_NOT_FOUND');res.json({success:true,data:detail});
  }catch(e){next(e);}});
  router.get('/parties/:id/timeline',(req,res,next)=>{try {
    if(systemOf(req)!=='crm')throw new CommandError(404,'RESOURCE_NOT_FOUND');
    domainAuthority(db,req,'crm','view','timeline','crm:read');res.json({success:true,data:crmTimeline(db,req.params.id,req.query)});
  }catch(e){next(e);}});
  router.post('/commands/:command',(req,res,next)=>{try {
    const key=systemOf(req);
    if(!Object.prototype.hasOwnProperty.call(operations[key],req.params.command))throw new CommandError(404,'COMMAND_NOT_FOUND');
    const operation:Operation=operations[key][req.params.command];
    const authorize=()=>{
      const current=resolveSystemSession(db,req,key);
      if(!current)throw new CommandError(401,'SYSTEM_SESSION_REQUIRED');
      if(hash(String(req.get('x-csrf-token')||''))!==current.csrf_hash)throw new CommandError(403,'SYSTEM_CSRF_INVALID');
      (req as any).systemSession=current;
      domainAuthority(db,req,key,operation.action,operation.resource,operation.capability);
      domainAuthority(db,req,key,key==='crm'?'view':'read',operation.resource,key+':read');
      // Editing live content is publishing too. Re-evaluate under the same transaction.
      if(key==='cms'&&req.params.command==='reel.update'&&typeof req.body?.targetId==='string') {const row=reelSnapshot(db,req.body.targetId);if(row?.status==='publie')domainAuthority(db,req,key,'write','reel','cms:publish');}
      if(key==='cms'&&req.params.command==='story.update'&&typeof req.body?.targetId==='string') {const row=storySnapshot(db,req.body.targetId);if(row&&['PUBLISHED','SCHEDULED'].includes(row.status))domainAuthority(db,req,key,'write','story','cms:publish');}
      if(key==='cms'&&req.params.command==='news.update'&&typeof req.body?.targetId==='string') {
        const row=getNews(db,req.body.targetId);if(row&&['PUBLISHED','SCHEDULED'].includes(row.status))domainAuthority(db,req,key,'write','news','cms:publish');
      }
    };
    authorize();
    res.json(executeCommand(db,req,key,operation,authorize));
  }catch(e){next(e);}});
  router.use((_req,_res,next)=>next(new CommandError(404,'SYSTEM_OPERATION_NOT_IMPLEMENTED')));
  router.use((error:any,_req:any,res:any,_next:any)=> {
    if(error instanceof CommandError)return res.status(error.status).json({success:false,code:error.code,...(error.details?{details:error.details}:{})});
    if(String(error?.code||'').includes('CONSTRAINT'))return res.status(409).json({success:false,code:'DOMAIN_CONSTRAINT'});
    if(/SEQUENCE_UNAVAILABLE/.test(String(error?.message)))return res.status(503).json({success:false,code:'DOMAIN_NOT_READY'});
    // Never expose SQL, private rows or stack traces through a command failure.
    res.status(500).json({success:false,code:'DOMAIN_COMMAND_FAILED'});
  });
  return router;
}
