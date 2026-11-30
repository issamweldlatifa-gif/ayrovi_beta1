/** Editorial application service, no commerce/pricing/inventory authority. */
import { randomUUID } from 'node:crypto';
import type { QatafoDatabase } from '../db/database';
import { normalizePublicationLifecycle,normalizeTimestamp } from './publicationLifecycle';
import { CommandError,type Operation } from '../independent-systems/commands';
import { writeAuditEvent } from '../erp-core/audit';
import { boundedQuery } from '../independent-systems/commands';
import { mediaUrlOf } from '../catalogue/validation';
export const NEWS_FIELDS=['title','summary','content','image','category','arrival_id','product_id','author','published_at'] as const;
const CATEGORIES=['NEW_ARRIVAL','NEW_BRAND','PROMOTION','DELIVERY','ZAYROVI','INFORMATION','OTHER'];
export const getNews=(db: QatafoDatabase,id: string)=>db.get<any>('SELECT * FROM news_items WHERE id=?',id) || null;
export function listNews(db: QatafoDatabase,query: Record<string,any>) {
  const q=boundedQuery(query);const conditions:string[]=[],params:any[]=[];
  if(q.search){conditions.push('(title LIKE ? OR summary LIKE ? OR content LIKE ? OR author LIKE ?)');params.push(...Array(4).fill('%'+q.search+'%'));}
  if(q.status){if(!['DRAFT','SCHEDULED','PUBLISHED','ARCHIVED'].includes(q.status))throw new CommandError(400,'INVALID_STATUS');conditions.push('status=?');params.push(q.status);}
  const where=conditions.length?'WHERE '+conditions.join(' AND '):'';
  const total=db.get<any>(`SELECT COUNT(*) n FROM news_items ${where}`,...params).n;
  return {items:db.all(`SELECT * FROM news_items ${where} ORDER BY published_at DESC,id LIMIT ? OFFSET ?`,...params,q.pageSize,(q.page-1)*q.pageSize),pagination:{page:q.page,pageSize:q.pageSize,total,totalPages:Math.max(1,Math.ceil(total/q.pageSize))}};
}
function saveNews(db: QatafoDatabase,input: any,id: string|undefined,context: any,status?: string) {
  const old=id?getNews(db,id):null; const payload:Record<string,any>={};
  for(const key of NEWS_FIELDS) if(input[key]!==undefined) {
    if((key==='product_id'||key==='arrival_id') && (input[key]===null||input[key]==='')) {payload[key]=null;continue;}
    if(typeof input[key]!=='string')throw new CommandError(400,'INVALID_EDITORIAL_FIELD',key);
    payload[key]=input[key].trim().slice(0,key==='content'?20000:4000);
    if(key==='published_at') {try {payload[key]=normalizeTimestamp(payload[key],key);}catch{throw new CommandError(400,'INVALID_EDITORIAL_DATE');}}
  }
  if(status)payload.status=status;
  if(!old) {
    for(const key of ['title','category','published_at'])if(!payload[key])throw new CommandError(400,'NEWS_REQUIRED',key);
    payload.status=status||'DRAFT';
  }
  if(payload.title!==undefined&&!payload.title)throw new CommandError(400,'NEWS_TITLE_REQUIRED');
  if(payload.category!==undefined&&!CATEGORIES.includes(payload.category))throw new CommandError(400,'INVALID_CATEGORY');
  if(payload.image) {const checked=mediaUrlOf(payload.image,'image');if(!checked.ok)throw new CommandError(400,'INVALID_MEDIA_REFERENCE');payload.image=checked.value;}
  for(const [field,table] of [['product_id','products'],['arrival_id','arrivals']]) if(payload[field]&&!db.get(`SELECT id FROM ${table} WHERE id=?`,payload[field]))throw new CommandError(400,'INVALID_EDITORIAL_REFERENCE',field);
  try {normalizePublicationLifecycle('news',payload,old || undefined);}catch{throw new CommandError(400,'INVALID_PUBLICATION_SCHEDULE');}
  const now=new Date().toISOString();const target=id || `news_${randomUUID()}`;
  if(old) {const fields=Object.keys(payload);if(!fields.length)throw new CommandError(400,'EMPTY_CHANGE');db.run(`UPDATE news_items SET ${fields.map(f=>f+'=?').join(',')},updated_at=? WHERE id=?`,...Object.values(payload),now,target);}
  else {const fields=Object.keys(payload);db.run(`INSERT INTO news_items(id,${fields.join(',')},created_at,updated_at) VALUES (?,${fields.map(()=>'?').join(',')},?,?)`,target,...Object.values(payload),now,now);}
  const updated=getNews(db,target);
  writeAuditEvent(db,{actor:context.actor,action:old?'UPDATE':'CREATE',module:'NEWS',resource:{type:'news',id:target},oldValues:old,newValues:updated,context:context.audit});
  return updated;
}
export function newsOperations(db: QatafoDatabase):Record<string,Operation> {
  const snapshot=(id:string)=>getNews(db,id);
  const command=(capability:string,fields:readonly string[],status?:string,create=false):Operation=>({capability,action:'write',resource:'news',fields,snapshot:create?undefined:snapshot,
    execute:(input,id,context)=>saveNews(db,input,id,context,status)});
  return {
    'news.create':command('cms:write',NEWS_FIELDS,'DRAFT',true),
    'news.update':command('cms:write',NEWS_FIELDS),
    'news.publish':command('cms:publish',[],'PUBLISHED'),
    'news.schedule':command('cms:publish',['published_at'],'SCHEDULED'),
    'news.draft':command('cms:publish',[],'DRAFT'),
    'news.archive':command('cms:archive',[],'ARCHIVED'),
  };
}
