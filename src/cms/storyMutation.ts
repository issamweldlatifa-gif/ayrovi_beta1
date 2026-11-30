/** Shared Story row/link mutation primitives. Both Admin compatibility and system
 * commands write the SAME aggregate; caller owns transaction + audit boundaries.
 * No routing, implicit grants, file writes, product mutation or external effects. */
import type { QatafoDatabase } from '../db/database';
import { normalizeTimestamp } from './publicationLifecycle';
import { normalizeMediaLink } from '../../shared/mediaLinks';
import { prepareStoryEditorial } from '../services/storyEditorial';
import { decideShoppable } from '../services/shoppableContent';
import { catalogueProductSnapshot } from '../services/shoppableProductLookup';
import { setContentProducts } from '../services/contentProducts';
export const STORY_FIELDS = ['category','media_type','media_url','secondary_images','title','description','title_ar','description_ar','cta','target_url','content_mode','product_id','arrival_id','promotion_id','publish_at','expires_at','priority','status'] as const;
export const STORY_ENUMS = { category:['ARRIVAGE','NEW','STYLE','INFO','PROMO'],media_type:['IMAGE','VIDEO'],status:['DRAFT','SCHEDULED','PUBLISHED','EXPIRED'],content_mode:['normal','shoppable'] };
export const STORY_REQUIRED = ['media_type','media_url','title','publish_at','status'];
/** Legacy sanitizer semantics, including trimming, JSON limit, rounding, nullable
 * IDs and ISO timestamps. Stories deliberately do NOT use News' scheduling rules. */
export function prepareStoryMutation(db: QatafoDatabase, raw: any, existing?: any) {
 if(!raw || typeof raw!=='object' || Array.isArray(raw))throw new Error('Le contenu envoyé est invalide.');
 const payload:Record<string,any>={};
 for(const field of STORY_FIELDS){
  if(raw[field]===undefined)continue;let value=raw[field];
  if(field==='secondary_images'){
   if(!Array.isArray(value))throw new Error(`${field} doit être une liste.`);
   value=JSON.stringify(value.slice(0,50).map((item:any)=>String(item).slice(0,1000)));
  }
  if(typeof value==='string')value=value.trim().slice(0,4000);
  if(field==='priority'&&value!==null&&value!==''){value=Math.max(0,Math.round(Number(value)));if(!Number.isFinite(value))throw new Error(`${field} doit être un nombre.`);}
  if(STORY_ENUMS[field]&&!STORY_ENUMS[field].includes(String(value)))throw new Error(`Valeur invalide pour ${field}.`);
  if(field.endsWith('_at')&&value)value=normalizeTimestamp(value,field);
  payload[field]=value===''&&field.endsWith('_id')?null:value;
 }
 if(!existing)for(const field of STORY_REQUIRED)if(payload[field]===undefined||payload[field]===null||payload[field]==='')throw new Error(`Le champ ${field} est obligatoire.`);
 const from=payload.publish_at??existing?.publish_at,to=payload.expires_at??existing?.expires_at;
 if(from&&to&&new Date(from).getTime()>=new Date(to).getTime())throw new Error('L’expiration doit être postérieure à la publication.');
 const productIds=prepareStoryEditorial(db,raw,payload,existing);
 if(payload.media_url!==undefined){
  const kind=String(payload.media_type??existing?.media_type??'IMAGE')==='VIDEO'?'video':'image';
  const link=normalizeMediaLink(payload.media_url,kind);if(link.ok===false)throw new Error(link.error);payload.media_url=link.url;
 }
 const productInput=payload.product_id!==undefined?payload.product_id:existing?.product_id;
 const decision=decideShoppable(payload.content_mode??existing?.content_mode,productInput,id=>catalogueProductSnapshot(db,id));
 if(decision.ok===false)throw new Error(decision.error);
 payload.content_mode=decision.mode;payload.product_id=decision.productId;
 return {payload,productIds};
}
/** Intentionally synchronous and transaction-neutral. Used inside the caller's
 * transaction, never as a second table or a router-backed authoritative writer. */
export function persistStoryMutation(db:QatafoDatabase,id:string,payload:Record<string,any>,productIds:string[]|undefined,now:string,create=false){
 // Defense in depth: computed editorial_json is the only extra persisted field.
 if(Object.keys(payload).some(k=>!([...STORY_FIELDS,'editorial_json'] as readonly string[]).includes(k)))throw new Error('STORY_FIELD_NOT_OWNED');
 const fields=Object.keys(payload);
 if(create)db.run(`INSERT INTO stories (id,${fields.join(',')},created_at,updated_at) VALUES (?,${fields.map(()=>'?').join(',')},?,?)`,id,...Object.values(payload),now,now);
 else if(fields.length)db.run(`UPDATE stories SET ${fields.map(f=>f+'=?').join(',')},updated_at=? WHERE id=?`,...Object.values(payload),now,id);
 if(productIds!==undefined)setContentProducts(db,'story',id,productIds,now);
}
