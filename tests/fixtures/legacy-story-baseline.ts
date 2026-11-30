/** Frozen pre-Order02 legacy sanitizer/date/config specimen, NOT application code.
 * Copied from the preserved dirty baseline, not the newly shared mutation.
 * Provenance and exact block hashes: legacy-story-baseline.json. */
import type { QatafoDatabase } from '../../src/db/database';
import { normalizeTimestamp } from '../../src/cms/publicationLifecycle';
import { normalizeMediaLink } from '../../shared/mediaLinks';
import { prepareStoryEditorial } from '../../src/services/storyEditorial';
import { decideShoppable } from '../../src/services/shoppableContent';
import { catalogueProductSnapshot } from '../../src/services/shoppableProductLookup';
type ResourceConfig = {fields:string[];required:string[];jsonFields?:string[];enums?:Record<string,string[]>;[key:string]:any};
const config: ResourceConfig = {
    table: 'stories', module: 'STORIES', prefix: 'story', permission: 'content:write',
    fields: ['category','media_type','media_url','secondary_images','title','description','title_ar','description_ar','cta','target_url','content_mode','product_id','arrival_id','promotion_id','publish_at','expires_at','priority','status'],
    required: ['media_type','media_url','title','publish_at','status'], searchable: ['title','description','cta'],
    sortable: ['title','media_type','publish_at','expires_at','priority','status','created_at'], defaultSort: 'priority',
    jsonFields: ['secondary_images'],
    enums: { category: ['ARRIVAGE','NEW','STYLE','INFO','PROMO'], media_type: ['IMAGE','VIDEO'], status: ['DRAFT','SCHEDULED','PUBLISHED','EXPIRED'], content_mode: ['normal','shoppable'] },
    softDelete: { status: 'EXPIRED' },
  };
function sanitizePayload(body: any, config: ResourceConfig, partial = false): Record<string, any> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Le contenu envoyé est invalide.');
  const payload: Record<string, any> = {};
  for (const field of config.fields) {
    if (body[field] === undefined) continue;
    let value = body[field];
    if (config.jsonFields?.includes(field)) {
      if (!Array.isArray(value)) throw new Error(`${field} doit être une liste.`);
      value = JSON.stringify(value.slice(0, 50).map((item: any) => String(item).slice(0, 1000)));
    }
    if (typeof value === 'string') value = value.trim().slice(0, field === 'content' ? 20000 : 4000);
    if (['active','express_available'].includes(field)) value = value ? 1 : 0;
    if (['display_order','priority','usage_limit'].includes(field) && value !== null && value !== '') {
      value = Math.max(0, Math.round(Number(value)));
      if (!Number.isFinite(value)) throw new Error(`${field} doit être un nombre.`);
    }
    if (['original_price','value'].includes(field)) {
      value = Number(value);
      if (!Number.isFinite(value) || value < 0) throw new Error(`${field} doit être un nombre positif.`);
    }
    if (config.enums?.[field] && !config.enums[field].includes(String(value))) {
      throw new Error(`Valeur invalide pour ${field}.`);
    }
    if (field.endsWith('_at') && value) value = normalizeTimestamp(value, field);
    payload[field] = value === '' && field.endsWith('_id') ? null : value;
  }
  if (!partial) {
    for (const field of config.required) {
      if (payload[field] === undefined || payload[field] === null || payload[field] === '') throw new Error(`Le champ ${field} est obligatoire.`);
    }
  }
  if ('starts_at' in payload && 'ends_at' in payload && new Date(payload.starts_at) >= new Date(payload.ends_at)) {
    throw new Error('La date de fin doit être postérieure à la date de début.');
  }
  return payload;
}


function validateResourceDates(resource: string, payload: Record<string, any>, existing?: Record<string, any>) {
  const value = (field: string) => payload[field] ?? existing?.[field] ?? null;
  const ensureBefore = (startField: string, endField: string, message: string) => {
    const start = value(startField);
    const end = value(endField);
    if (start && end && new Date(start).getTime() >= new Date(end).getTime()) throw new Error(message);
  };
  if (resource === 'arrivals') {
    ensureBefore('departure_at', 'expected_arrival_at', 'La date d’arrivée doit être postérieure au départ.');
    ensureBefore('expected_arrival_at', 'ends_at', 'La date de fin doit être postérieure à l’arrivée.');
  }
  if (resource === 'promotions') ensureBefore('starts_at', 'ends_at', 'La date de fin doit être postérieure au début.');
  if (resource === 'stories') ensureBefore('publish_at', 'expires_at', 'L’expiration doit être postérieure à la publication.');
  if (resource === 'hero-slides') ensureBefore('published_from', 'published_to', 'La fin de publication doit être postérieure au début.');
}


// Original handler's ordered validation sequence, before its SQL transaction.
export function legacyStoryPreparation(db:QatafoDatabase,raw:any,existing?:any){
 const payload=sanitizePayload(raw,config,Boolean(existing));
 validateResourceDates('stories',payload,existing);
 const productIds=prepareStoryEditorial(db,raw,payload,existing);
 if(payload.media_url!==undefined){const kind=String(payload.media_type??existing?.media_type??'IMAGE')==='VIDEO'?'video':'image';const link=normalizeMediaLink(payload.media_url,kind);if(link.ok===false)throw new Error(link.error);payload.media_url=link.url;}
 const decision=decideShoppable(payload.content_mode??existing?.content_mode,payload.product_id!==undefined?payload.product_id:existing?.product_id,id=>catalogueProductSnapshot(db,id));if(decision.ok===false)throw new Error(decision.error);payload.content_mode=decision.mode;payload.product_id=decision.productId;
 return {payload,productIds};
}
