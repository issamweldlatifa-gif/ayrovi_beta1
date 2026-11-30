/** Central access review/revocation, not a second identity or role database. */
import { Router,type Request } from 'express';
import type { QatafoDatabase } from '../db/database';
import { hasPermission } from '../admin/permissions';
import { independentSystem } from '../../shared/independentSystems';
import { auditAccess,capabilitiesOf,hash,resolveSystemSession,sameOrigin,setMembership } from './access';
import { boundedQuery,CommandError,executeCommand,revisionOf,type Operation } from './commands';

const SESSION_COLUMNS='id,system_key,user_id,membership_version,mfa_verified,created_at,expires_at,revoked_at';
const memberId=(id:string)=>{const split=id.indexOf(':');return {systemKey:id.slice(0,split),userId:id.slice(split+1)};};
export function createGovernanceApi(db:QatafoDatabase) {
 const router=Router({mergeParams:true});
 const authority=(req:Request,write=false)=>{
  if(req.params.systemKey!=='admin')throw new CommandError(403,'IDENTITY_GOVERNANCE_REQUIRED');
  const s=resolveSystemSession(db,req,'admin');
  if(!s)throw new CommandError(401,'SYSTEM_SESSION_REQUIRED');
  const caps=capabilitiesOf(s);
  if(!hasPermission(s.role,'users:write')||!caps.includes('access:read')||(write&&!caps.includes('access:manage')))throw new CommandError(403,'IDENTITY_GOVERNANCE_REQUIRED');
  if(write&&(!sameOrigin(req)||hash(String(req.get('x-csrf-token')||''))!==s.csrf_hash))throw new CommandError(403,'SYSTEM_CSRF_INVALID');
  (req as any).systemSession=s;
 };
 const membershipSnapshot=(id:string)=>{const k=memberId(id);return db.get<any>('SELECT * FROM system_memberships WHERE system_key=? AND user_id=?',k.systemKey,k.userId)||null;};
 const sessionSnapshot=(id:string)=>db.get<any>(`SELECT ${SESSION_COLUMNS} FROM system_sessions WHERE id=?`,id)||null;
 const reason=(i:any)=>{if(typeof i.reason!=='string'||i.reason.trim().length<5||i.reason.length>500)throw new CommandError(400,'REASON_REQUIRED');};
 const change=(i:any)=>{try{return setMembership(db,(i as any).actor,i.input);}catch(e:any){if(['INVALID_MEMBERSHIP','USER_NOT_FOUND'].includes(e.message))throw new CommandError(400,e.message);throw e;}};
 const operations:Record<string,Operation>={
  'membership.create':{capability:'access:manage',action:'create',resource:'system_membership',fields:['systemKey','userId','active','capabilities','reason'],execute:(i,_id,c)=>{
   if(typeof i.systemKey!=='string'||typeof i.userId!=='string')throw new CommandError(400,'INVALID_MEMBERSHIP');
   if(membershipSnapshot(i.systemKey+':'+i.userId))throw new CommandError(409,'MEMBERSHIP_ALREADY_EXISTS');return change({actor:c.actor,input:i});
  }},
  'membership.update':{capability:'access:manage',action:'update',resource:'system_membership',fields:['active','capabilities','reason'],snapshot:membershipSnapshot,execute:(i,id,c)=>change({actor:c.actor,input:{...i,...memberId(id!)}})},
  'session.revoke':{capability:'access:manage',action:'revoke',resource:'system_session',fields:['reason'],snapshot:sessionSnapshot,execute:(i,id,c)=>{
   reason(i);const old=sessionSnapshot(id!);const at=old.revoked_at||new Date().toISOString();db.run('UPDATE system_sessions SET revoked_at=? WHERE id=?',at,id);
   auditAccess(db,c.actor,'SYSTEM_SESSION_REVOKED','admin',{sessionId:id,userId:old.user_id,affectedSystem:old.system_key,reason:i.reason});return sessionSnapshot(id!);
  }}
 };
 router.use((req,_res,next)=>{try{authority(req,req.method==='POST');next();}catch(e){next(e);}});
 router.get('/contracts',(_req,res)=>res.json({success:true,data:{version:'1',ownership:'Administration: explicit access governance only; no domain grants or role bootstrap',commands:Object.fromEntries(Object.entries(operations).map(([name,op])=>[name,{fields:op.fields,targetRequired:!!op.snapshot,capability:op.capability}]))}}));
 router.get('/:resource',(req,res,next)=>{try{
  const q=boundedQuery(req.query),resource=req.params.resource;let table:string,columns:string,order:string;const where:string[]=[],params:any[]=[];
  if(resource==='users'){table='admin_users';columns='id,name,email,role,active,totp_enabled,created_at,updated_at';order='name,id';}
  else if(resource==='memberships'){table='system_memberships';columns='system_key,user_id,active,capabilities_json,version,updated_at';order='system_key,user_id';}
  else if(resource==='sessions'){table='system_sessions';columns=SESSION_COLUMNS;order='created_at DESC,id';}
  else if(resource==='history'){table='audit_logs';columns='id,user_id,user_name,action,module,resource_id,new_value,created_at';order='created_at DESC,id';where.push("module='SYSTEM_ACCESS'");}
  else throw new CommandError(404,'RESOURCE_NOT_FOUND');
  for(const [field,column]of [['systemKey','system_key'],['userId',resource==='users'?'id':'user_id']])if(q[field]!==undefined){
   if(typeof q[field]!=='string'||q[field].length>160||field==='systemKey'&&!independentSystem(q[field]))throw new CommandError(400,'INVALID_QUERY');
   if(resource==='history'||resource==='users'&&field==='systemKey')throw new CommandError(400,'UNSUPPORTED_FILTER');where.push(column+'=?');params.push(q[field]);
  }
  if(q.search){if(resource!=='users')throw new CommandError(400,'UNSUPPORTED_FILTER');where.push('(name LIKE ? OR email LIKE ?)');params.push('%'+q.search+'%','%'+q.search+'%');}
  const clause=where.length?'WHERE '+where.join(' AND '):'';const total=db.get<any>(`SELECT COUNT(*) n FROM ${table} ${clause}`,...params).n;
  const items=db.all<any>(`SELECT ${columns} FROM ${table} ${clause} ORDER BY ${order} LIMIT ? OFFSET ?`,...params,q.pageSize,(q.page-1)*q.pageSize).map(row=>resource==='memberships'?{...row,id:row.system_key+':'+row.user_id,revision:revisionOf(row)}:resource==='sessions'?{...row,revision:revisionOf(row)}:row);
  res.json({success:true,data:{items,pagination:{page:q.page,pageSize:q.pageSize,total,totalPages:Math.max(1,Math.ceil(total/q.pageSize))}}});
 }catch(e){next(e);}});
 router.get('/:resource/:id',(req,res,next)=>{try{
  const row=req.params.resource==='memberships'?membershipSnapshot(req.params.id):req.params.resource==='sessions'?sessionSnapshot(req.params.id):null;
  if(!row)throw new CommandError(404,'RESOURCE_NOT_FOUND');res.json({success:true,data:{...row,id:req.params.id,revision:revisionOf(row)}});
 }catch(e){next(e);}});
 router.post('/commands/:command',(req,res,next)=>{try{
  if(!Object.prototype.hasOwnProperty.call(operations,req.params.command))throw new CommandError(404,'COMMAND_NOT_FOUND');
  res.json(executeCommand(db,req,'admin',operations[req.params.command],()=>authority(req,true)));
 }catch(e){next(e);}});
 router.use((_req,_res,next)=>next(new CommandError(404,'RESOURCE_NOT_FOUND')));
 router.use((e:any,_req:any,res:any,_next:any)=>res.status(e instanceof CommandError?e.status:500).json({success:false,code:e instanceof CommandError?e.code:'GOVERNANCE_COMMAND_FAILED'}));
 return router;
}
