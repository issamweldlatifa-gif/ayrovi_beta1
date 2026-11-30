/** CRM-owned relationship/workflow port, deliberately not the legacy commerce/customer aggregate. */
import type { QatafoDatabase } from '../db/database';
import { CommandError,revisionOf,type Operation } from '../independent-systems/commands';
import { boundedQuery } from '../independent-systems/commands';
import { getParty,listParties,createParty,updateParty,archiveParty,createContact,updateContact,deleteContact,listContacts,linkParty } from './parties';
import { createTask,updateTask,transitionTask,getTask,listTasks,nextActionForParty } from './tasks';
import { createActivity,updateActivity,setActivityStatus,listActivities,getActivity } from './activities';
import { createNote,updateNote,deleteNote,getNote,listNotes } from './notes';
import { partyTimeline } from './timeline';

export function crmPartySnapshot(db: QatafoDatabase,id: string) {
  const party=getParty(db,id); if(!party)return null;
  const links=db.all('SELECT * FROM crm360_party_links WHERE party_id=? ORDER BY id LIMIT 1001',id),contacts=db.all('SELECT * FROM crm360_contacts WHERE party_id=? ORDER BY id LIMIT 1001',id);
  if(links.length>1000||contacts.length>1000)throw new CommandError(413,'AGGREGATE_REQUIRES_PAGINATED_MIGRATION');
  return {party,links,contacts};
}
function contactSnapshot(db:QatafoDatabase,id:string) {
  const contact=db.get<any>('SELECT * FROM crm360_contacts WHERE id=?',id);if(!contact)return null;
  const siblings=db.all('SELECT * FROM crm360_contacts WHERE party_id=? ORDER BY id LIMIT 1001',contact.party_id);
  if(siblings.length>1000)throw new CommandError(413,'AGGREGATE_REQUIRES_PAGINATED_MIGRATION');
  return {contact,siblings};
}
export function crmDetail(db: QatafoDatabase,resource: string,id: string) {
  const snapshot=resource==='parties'?crmPartySnapshot(db,id):resource==='tasks'?getTask(db,id):resource==='activities'?getActivity(db,id):resource==='notes'?getNote(db,id):resource==='contacts'?contactSnapshot(db,id):null;
  if(!snapshot)return null;
  return {...(resource==='contacts'?snapshot.contact:snapshot),revision:revisionOf(snapshot)};
}
export function crmList(db: QatafoDatabase,resource: string,query: Record<string,any>) {
  const q=boundedQuery(query);
  const fn=resource==='parties'?listParties:resource==='tasks'?listTasks:resource==='activities'?listActivities:resource==='contacts'?listContacts:resource==='notes'?listNotes:null;
  if(!fn)throw new CommandError(404,'RESOURCE_NOT_FOUND');
  const data=fn(db,q);return {items:data.items,pagination:{page:data.page,pageSize:data.pageSize,total:data.total,totalPages:Math.max(1,Math.ceil(data.total/data.pageSize))}};
}
export function crmTimeline(db: QatafoDatabase,id: string,query: Record<string,any>) {
  if(!getParty(db,id))throw new CommandError(404,'CRM_PARTY_NOT_FOUND');
  return {timeline:partyTimeline(db,id,boundedQuery(query),{includeLegacyOrders:false}),nextAction:nextActionForParty(db,id)};
}
export function crmOperations(db: QatafoDatabase):Record<string,Operation> {
  const op=(capability: string,action: string,resource: string,fields: readonly string[],execute: Operation['execute'],snapshot?: Operation['snapshot']):Operation=>({capability,action,resource,fields,execute,snapshot});
  const partyFields=['partyType','kind','name','legalName','status','email','phone','website','taxId','governorate','city','address','industry','tags','source','ownerEmployeeId','rating','nextFollowUpAt'];
  const taskFields=['partyId','contactId','title','description','isFollowUp','ownerEmployeeId','priority','dueAt','reminderAt'];
  const contactCheck=(i: any)=> {
    if(i.contactId && (!i.partyId || !db.get('SELECT id FROM crm360_contacts WHERE id=? AND party_id=?',i.contactId,i.partyId)))throw new CommandError(400,'CONTACT_PARTY_MISMATCH');
  };
  const editableParty=(i:any)=>{if(String(i.status||'').trim().toUpperCase()==='ARCHIVED')throw new CommandError(400,'ARCHIVE_COMMAND_REQUIRED');return i;};
  const contactFields=['firstName','lastName','email','phone','title','isPrimary','status','notes'];
  const activityFields=['partyId','contactId','kind','subject','description','priority','ownerEmployeeId','scheduledAt','dueAt'];
  return {
    'party.create':op('crm:write','create','party',partyFields,(i,_id,c)=>createParty(db,c.crmActor,c.audit,editableParty(i))),
    'party.update':op('crm:write','edit','party',partyFields,(i,id,c)=>updateParty(db,c.crmActor,c.audit,id!,editableParty(i)),id=>crmPartySnapshot(db,id)),
    'party.archive':op('crm:archive','archive','party',[],(_i,id,c)=>archiveParty(db,c.crmActor,c.audit,id!),id=>crmPartySnapshot(db,id)),
    'party.link':op('crm:write','edit','party',['refType','refId','note'],(i,id,c)=>linkParty(db,c.crmActor,c.audit,{...i,partyId:id!}),id=>crmPartySnapshot(db,id)),
    'contact.create':op('crm:write','create','contact',['firstName','lastName','email','phone','title','isPrimary','status','notes'],(i,id,c)=>createContact(db,c.crmActor,c.audit,{...i,partyId:id!}),id=>crmPartySnapshot(db,id)),
    'contact.update':op('crm:write','edit','contact',contactFields,(i,id,c)=>{
      const old=db.get<any>('SELECT * FROM crm360_contacts WHERE id=?',id);
      const merged=Object.fromEntries(contactFields.map(k=>[k,old[k.replace(/[A-Z]/g,l=>'_'+l.toLowerCase())]]));
      if(i.status!==undefined&&!['ACTIVE','INACTIVE'].includes(i.status))throw new CommandError(400,'INVALID_CONTACT_STATUS');
      return updateContact(db,c.crmActor,c.audit,id!,{...merged,...i,phoneVerified:old.phone_verified});
    },id=>contactSnapshot(db,id)),
    'contact.delete':op('crm:archive','delete','contact',[],(_i,id,c)=>deleteContact(db,c.crmActor,c.audit,id!),id=>contactSnapshot(db,id)),
    'activity.update':op('crm:write','edit','activity',activityFields,(i,id,c)=>{
      const old=getActivity(db,id!);const merged=Object.fromEntries(activityFields.map(k=>[k,old[k.replace(/[A-Z]/g,l=>'_'+l.toLowerCase())]]));const payload={...merged,...i};contactCheck({...payload,partyId:payload.partyId??old.party_id,contactId:payload.contactId??old.contact_id});
      for(const [field,table]of [['partyId','crm360_parties'],['ownerEmployeeId','erp_employees']])if(payload[field]&&!db.get(`SELECT id FROM ${table} WHERE id=?`,payload[field]))throw new CommandError(400,'INVALID_CRM_REFERENCE',field);
      return updateActivity(db,c.crmActor,c.audit,id!,payload);
    },id=>getActivity(db,id)),
    'activity.transition':op('crm:write','edit','activity',['status'],(i,id,c)=>setActivityStatus(db,c.crmActor,c.audit,id!,i.status),id=>getActivity(db,id)),
    'note.update':op('crm:write','edit','note',['content','isPinned'],(i,id,c)=>updateNote(db,c.crmActor,c.audit,id!,i),id=>getNote(db,id)),
    'note.delete':op('crm:archive','delete','note',[],(_i,id,c)=>deleteNote(db,c.crmActor,c.audit,id!),id=>getNote(db,id)),
    'task.create':op('crm:write','create','task',taskFields,(i,_id,c)=>{contactCheck(i);return createTask(db,c.crmActor,c.audit,i);}),
    'task.update':op('crm:write','edit','task',taskFields,(i,id,c)=>{const old=getTask(db,id!);contactCheck({partyId:i.partyId??old?.party_id,contactId:i.contactId??old?.contact_id});return updateTask(db,c.crmActor,c.audit,id!,i);},id=>getTask(db,id)),
    'task.transition':op('crm:write','edit','task',['status','reason'],(i,id,c)=>transitionTask(db,c.crmActor,c.audit,id!,i.status,i.reason),id=>getTask(db,id)),
    'activity.create':op('crm:write','create','activity',['partyId','contactId','kind','subject','description','priority','ownerEmployeeId','scheduledAt','dueAt'],(i,_id,c)=>{contactCheck(i);return createActivity(db,c.crmActor,c.audit,i);}),
    'note.create':op('crm:write','create','note',['partyId','content','isPinned'],(i,_id,c)=>createNote(db,c.crmActor,c.audit,i)),
  };
}
