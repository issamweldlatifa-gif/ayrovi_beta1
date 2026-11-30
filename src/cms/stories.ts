/** Stories independent application port over the EXISTING row + ordered links.
 * No lifecycle translation: SCHEDULED is retained, PUBLISHED is window-filtered,
 * EXPIRED is archive. No timer/automatic promotion is invented here. */
import { randomUUID } from 'node:crypto';
import type { QatafoDatabase } from '../db/database';
import { boundedQuery,CommandError,revisionOf,type Operation } from '../independent-systems/commands';
import { STORY_CARD_COLUMNS } from '../services/storyEditorial';
import { MAX_CONTENT_PRODUCTS } from '../services/contentProducts';
import { storyMediaReferencesSafe } from '../services/storyMediaSafety';
import { writeAuditEvent } from '../erp-core/audit';
import { prepareStoryMutation,persistStoryMutation,STORY_FIELDS,STORY_ENUMS } from './storyMutation';
export const STORY_COMMAND_FIELDS=[...STORY_FIELDS.filter(f=>f!=='status'),'editorial','product_ids'] as const;
export function storySnapshot(db:QatafoDatabase,id:string){
 const row=db.get<any>('SELECT * FROM stories WHERE id=?',id);if(!row)return null;
 // Include raw link order/timestamps, not only IDs: legacy writers are revision inputs.
 const links=db.all<any>("SELECT * FROM content_products WHERE content_kind='story' AND content_id=? ORDER BY sort_order,product_id LIMIT 9",id);
 if(links.length>MAX_CONTENT_PRODUCTS)throw new CommandError(413,'CONTENT_LINKS_REQUIRE_MIGRATION');
 return {...row,product_links:links};
}
export function storyDetail(db:QatafoDatabase,id:string){const row=storySnapshot(db,id);return row?{...row,product_ids:row.product_links.map((l:any)=>l.product_id),revision:revisionOf(row)}:null;}
export function listStories(db:QatafoDatabase,query:Record<string,any>){
 const q=boundedQuery(query),filters:string[]=[],params:any[]=[];
 if(q.search){filters.push('(title LIKE ? OR description LIKE ? OR cta LIKE ?)');params.push(...Array(3).fill('%'+q.search+'%'));}
 if(q.status){if(!STORY_ENUMS.status.includes(q.status))throw new CommandError(400,'INVALID_STATUS');filters.push('status=?');params.push(q.status);}
 const where=filters.length?'WHERE '+filters.join(' AND '):'',total=db.get<any>(`SELECT COUNT(*) n FROM stories ${where}`,...params).n;
 return {items:db.all(`SELECT ${STORY_CARD_COLUMNS.join(',')} FROM stories ${where} ORDER BY priority DESC,publish_at DESC,id LIMIT ? OFFSET ?`,...params,q.pageSize,(q.page-1)*q.pageSize),pagination:{page:q.page,pageSize:q.pageSize,total,totalPages:Math.max(1,Math.ceil(total/q.pageSize))}};
}
function saveStory(db:QatafoDatabase,input:any,id:string|undefined,c:any,status?:string){
 const before=id?storySnapshot(db,id):null;
 // Preserve legacy normalization but reject non-scalar database inputs explicitly;
 // the compatibility router retains its own exact historical allowlist behavior.
 for(const [k,v]of Object.entries(input)){
  if(['editorial','product_ids','secondary_images','priority'].includes(k))continue;
  if(v!==null&&typeof v!=='string')throw new CommandError(400,'INVALID_EDITORIAL_FIELD',k);
 }
 let change:ReturnType<typeof prepareStoryMutation>;
 try{change=prepareStoryMutation(db,{...input,...(status?{status}:{})},before||undefined);}catch(e:any){throw new CommandError(400,'INVALID_STORY',String(e.message));}
 const merged={...(before||{}),...change.payload};
 if(!storyMediaReferencesSafe(merged))throw new CommandError(400,'PRIVATE_OR_INVALID_STORY_MEDIA');
 const target=id||'story_'+randomUUID(),now=new Date().toISOString();
 persistStoryMutation(db,target,change.payload,change.productIds,now,!before);
 const after=storySnapshot(db,target);
 writeAuditEvent(db,{actor:c.actor,action:before?'UPDATE':'CREATE',module:'STORIES',resource:{type:'story',id:target},oldValues:before,newValues:after,context:c.audit});return after;
}
function hideStory(db:QatafoDatabase,id:string,c:any,status:'DRAFT'|'EXPIRED'){
 const before=storySnapshot(db,id);persistStoryMutation(db,id,{status},undefined,new Date().toISOString());const after=storySnapshot(db,id);
 writeAuditEvent(db,{actor:c.actor,action:status==='EXPIRED'?'ARCHIVE':'UPDATE',module:'STORIES',resource:{type:'story',id},oldValues:before,newValues:after,context:c.audit});return after;
}
export function storyOperations(db:QatafoDatabase):Record<string,Operation>{
 const op=(capability:string,fields:readonly string[],status?:string,create=false):Operation=>({capability,action:'write',resource:'story',fields,maxInputBytes:524288,maxResultBytes:524288,snapshot:create?undefined:id=>storySnapshot(db,id),execute:(i,id,c)=>saveStory(db,i,id,c,status)});
 return {
  'story.create':op('cms:write',STORY_COMMAND_FIELDS,'DRAFT',true),
  'story.update':op('cms:write',STORY_COMMAND_FIELDS),
  'story.publish':op('cms:publish',[],'PUBLISHED'),
  // Same legacy status/date behavior, not the News future-only scheduling rule.
  'story.schedule':op('cms:publish',['publish_at','expires_at'],'SCHEDULED'),
  'story.draft':{...op('cms:publish',[]),execute:(_i,id,c)=>hideStory(db,id!,c,'DRAFT')},
  'story.archive':{...op('cms:archive',[]),execute:(_i,id,c)=>hideStory(db,id!,c,'EXPIRED')},
 };
}
