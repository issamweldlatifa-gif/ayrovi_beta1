/** Reel editorial port, preserving the existing public social reader and links.
 * publie + future publish_at is the existing scheduled state, not a new lifecycle. */
import { randomUUID } from 'node:crypto';
import type { QatafoDatabase } from '../db/database';
import { boundedQuery,CommandError,revisionOf,type Operation } from '../independent-systems/commands';
import { mediaUrlOf } from '../catalogue/validation';
import { normalizeTimestamp } from './publicationLifecycle';
import { normalizeMediaLink } from '../../shared/mediaLinks';
import { decideShoppable } from '../services/shoppableContent';
import { catalogueProductSnapshot } from '../services/shoppableProductLookup';
import { MAX_CONTENT_PRODUCTS,invalidLinkedProducts,setContentProducts } from '../services/contentProducts';
import { writeAuditEvent } from '../erp-core/audit';
export const REEL_FIELDS=['title','description','video_url','poster_url','duration_seconds','publish_at','content_mode','product_id','product_ids'] as const;
const EDITORIAL_COLUMNS='id,title,channel_id,description,video_url,poster_url,duration_seconds,publish_at,status,content_mode,product_id,created_at,updated_at';
export function reelSnapshot(db:QatafoDatabase,id:string) {
 const row=db.get<any>(`SELECT ${EDITORIAL_COLUMNS} FROM reels WHERE id=?`,id);if(!row)return null;
 const links=db.all<{product_id:string}>("SELECT product_id FROM content_products WHERE content_kind='reel' AND content_id=? ORDER BY sort_order,product_id LIMIT 9",id);
 if(links.length>MAX_CONTENT_PRODUCTS)throw new CommandError(413,'CONTENT_LINKS_REQUIRE_MIGRATION');
 return {...row,product_ids:links.map(l=>l.product_id)};
}
export const reelDetail=(db:QatafoDatabase,id:string)=>{const row=reelSnapshot(db,id);return row?{...row,revision:revisionOf(row)}:null;};
export function listReels(db:QatafoDatabase,query:Record<string,any>){
 const q=boundedQuery(query),where:string[]=[],params:any[]=[];
 if(q.search){where.push('(title LIKE ? OR description LIKE ?)');params.push('%'+q.search+'%','%'+q.search+'%');}
 if(q.status){if(!['brouillon','publie','archive'].includes(q.status))throw new CommandError(400,'INVALID_STATUS');where.push('status=?');params.push(q.status);}
 if(q.channelId!==undefined){if(typeof q.channelId!=='string'||q.channelId.length>160)throw new CommandError(400,'INVALID_QUERY');where.push('channel_id=?');params.push(q.channelId);}
 const clause=where.length?'WHERE '+where.join(' AND '):'';const total=db.get<any>(`SELECT COUNT(*) n FROM reels ${clause}`,...params).n;
 return {items:db.all(`SELECT ${EDITORIAL_COLUMNS} FROM reels ${clause} ORDER BY publish_at DESC,id LIMIT ? OFFSET ?`,...params,q.pageSize,(q.page-1)*q.pageSize),pagination:{page:q.page,pageSize:q.pageSize,total,totalPages:Math.max(1,Math.ceil(total/q.pageSize))}};
}
function saveReel(db:QatafoDatabase,i:any,id:string|undefined,c:any,status?:string){
 const old=id?reelSnapshot(db,id):null,now=new Date().toISOString();const next:any={...(old||{}),...i};
 if(!old)next.channel_id=i.channel_id;
 for(const [field,max]of [['title',150],['description',20000]]as const){if(next[field]===undefined&&field==='description')next[field]='';if(typeof next[field]!=='string'||next[field].length>max)throw new CommandError(400,'INVALID_EDITORIAL_FIELD',field);next[field]=next[field].trim();}
 if(!next.title)throw new CommandError(400,'REEL_TITLE_REQUIRED');
 if(typeof next.channel_id!=='string'||!db.get('SELECT id FROM story_publishers WHERE id=?',next.channel_id))throw new CommandError(400,'INVALID_PUBLISHER');
 for(const [field,kind]of [['video_url','video'],['poster_url','image']]as const){const link=normalizeMediaLink(next[field]??'',kind);if(!link.ok)throw new CommandError(400,'MEDIA_URL_INVALID',field);if(link.url&&!mediaUrlOf(link.url,field).ok)throw new CommandError(400,'INVALID_MEDIA_REFERENCE',field);next[field]=link.url;}
 if(!next.video_url)throw new CommandError(400,'VIDEO_REQUIRED');
 next.duration_seconds=next.duration_seconds??0;if(!Number.isSafeInteger(next.duration_seconds)||next.duration_seconds<0)throw new CommandError(400,'INVALID_DURATION');
 try{next.publish_at=normalizeTimestamp(next.publish_at===undefined?now:next.publish_at,'publish_at');}catch{throw new CommandError(400,'INVALID_EDITORIAL_DATE');}
 next.status=status||old?.status||'brouillon';
 if(i.content_mode!==undefined&&!['normal','shoppable'].includes(i.content_mode))throw new CommandError(400,'INVALID_CONTENT_MODE');
 let ids:any=i.product_ids!==undefined?i.product_ids:old?.product_ids||[];
 if(!Array.isArray(ids)||ids.length>MAX_CONTENT_PRODUCTS||ids.some((v:any)=>typeof v!=='string'||!v.trim()||v.length>160)||new Set(ids).size!==ids.length)throw new CommandError(400,'INVALID_PRODUCT_LINKS');
 if(i.product_id!==undefined&&i.product_id!==null&&typeof i.product_id!=='string')throw new CommandError(400,'INVALID_PRODUCT_LINKS');
 const primary=i.product_id!==undefined?i.product_id:(i.product_ids!==undefined?ids[0]:old?.product_id)||ids[0];
 if(i.product_id!==undefined&&i.product_ids===undefined)ids=primary?[primary]:[];
 const decision=decideShoppable(next.content_mode,primary,id=>catalogueProductSnapshot(db,id));if(decision.ok===false)throw new CommandError(400,decision.code);
 if(decision.mode==='normal')ids=[];else{if(!ids.length)ids=[decision.productId];if(ids[0]!==decision.productId)throw new CommandError(400,'PRIMARY_PRODUCT_MISMATCH');if(invalidLinkedProducts(db,ids).length)throw new CommandError(400,'PRODUCT_INVALID');}
 const target=id||'reel_'+randomUUID();const fields=['title','description','video_url','poster_url','duration_seconds','publish_at','status','content_mode','product_id'];const values=fields.map(k=>k==='content_mode'?decision.mode:k==='product_id'?decision.productId:next[k]);
 if(old)db.run(`UPDATE reels SET ${fields.map(k=>k+'=?').join(',')},updated_at=? WHERE id=?`,...values,now,target);
 else db.run(`INSERT INTO reels (id,channel_id,${fields.join(',')},created_at,updated_at) VALUES (?,?,${fields.map(()=>'?').join(',')},?,?)`,target,next.channel_id,...values,now,now);
 setContentProducts(db,'reel',target,ids,now);const after=reelSnapshot(db,target);
 writeAuditEvent(db,{actor:c.actor,action:old?'UPDATE':'CREATE',module:'SOCIAL_REELS',resource:{type:'reel',id:target},oldValues:old,newValues:after,context:c.audit});return after;
}
function hideReel(db:QatafoDatabase,id:string,c:any,status:string){
 const before=reelSnapshot(db,id);db.run('UPDATE reels SET status=?,updated_at=? WHERE id=?',status,new Date().toISOString(),id);const after=reelSnapshot(db,id);
 writeAuditEvent(db,{actor:c.actor,action:status==='archive'?'ARCHIVE':'UPDATE',module:'SOCIAL_REELS',resource:{type:'reel',id},oldValues:before,newValues:after,context:c.audit});return after;
}
export function listReelPublishers(db:QatafoDatabase,query:Record<string,any>){
 const q=boundedQuery(query),total=db.get<any>('SELECT COUNT(*) n FROM story_publishers').n;
 return {items:db.all('SELECT id,name,slug,official FROM story_publishers ORDER BY name,id LIMIT ? OFFSET ?',q.pageSize,(q.page-1)*q.pageSize),pagination:{page:q.page,pageSize:q.pageSize,total,totalPages:Math.max(1,Math.ceil(total/q.pageSize))}};
}
export function reelOperations(db:QatafoDatabase):Record<string,Operation>{
 const op=(capability:string,fields:readonly string[],status?:string,create=false):Operation=>({capability,action:'write',resource:'reel',fields,snapshot:create?undefined:id=>reelSnapshot(db,id),execute:(i,id,c)=>saveReel(db,i,id,c,status)});
 return {
  'reel.create':op('cms:write',[...REEL_FIELDS,'channel_id'],'brouillon',true),
  'reel.update':op('cms:write',REEL_FIELDS),
  'reel.publish':{...op('cms:publish',[],'publie'),execute:(_i,id,c)=>saveReel(db,{publish_at:new Date().toISOString()},id,c,'publie')},
  'reel.schedule':{...op('cms:publish',['publish_at'],'publie'),execute:(i,id,c)=>{let date:string;try{date=normalizeTimestamp(i.publish_at,'publish_at');}catch{throw new CommandError(400,'INVALID_EDITORIAL_DATE');}if(Date.parse(date)<=Date.now())throw new CommandError(400,'FUTURE_SCHEDULE_REQUIRED');return saveReel(db,{publish_at:date},id,c,'publie');}},
  'reel.draft':{...op('cms:publish',[],'brouillon'),execute:(_i,id,c)=>hideReel(db,id!,c,'brouillon')},
  'reel.archive':{...op('cms:archive',[],'archive'),execute:(_i,id,c)=>hideReel(db,id!,c,'archive')}
 };
}
