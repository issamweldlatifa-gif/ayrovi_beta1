/** Catalogue application port. Reuses domain rules, not the old HTTP router or bootstrap. */
import type { QatafoDatabase } from '../db/database';
import { DEFINITION_FIELDS } from '../../shared/systemOwnership';
import { CommandError, boundedQuery, revisionOf, type Operation } from '../independent-systems/commands';
import { createProduct,updateProduct,archiveProduct,getProduct,listProducts } from './products';
import { createVariant,updateVariant,archiveVariant,listVariants,getVariant } from './variants';
import { createCategory,updateCategory,archiveCategory,getCategory } from './categories';
import { createBrand,updateBrand,getBrand,listBrands } from './brands';
import { addMedia,removeMedia,makeMediaPrimary,listMedia,getMedia } from './media';
import { createAttribute,readAttributes } from './attributes';
import { auditCatalogue } from './audit';

export function catalogueAggregate(db: QatafoDatabase,id: string) {
  const product=db.get('SELECT * FROM products WHERE id=? AND visibility=\'CATALOG\'',id); if(!product) return null;
  const variants=db.all('SELECT * FROM catalogue_variants WHERE product_id=? ORDER BY id LIMIT 1001',id);
  const media=db.all('SELECT * FROM catalogue_media WHERE product_id=? ORDER BY id LIMIT 1001',id);
  const attributes=db.all('SELECT * FROM catalogue_attribute_values WHERE product_id=? ORDER BY id LIMIT 1001',id);
  if([variants,media,attributes].some(rows=>rows.length>1000))throw new CommandError(413,'AGGREGATE_REQUIRES_PAGINATED_MIGRATION');
  return { product,variants,media,attributes };
}
export function catalogueDetail(db: QatafoDatabase,id: string) {
  const snapshot=catalogueAggregate(db,id); if(!snapshot) return null;
  return { ...getProduct(db,id),variants:listVariants(db,id).map(v=>({...v,attributes:readAttributes(db,id,v.id)})),
    media:listMedia(db,id),attributes:readAttributes(db,id,null),revision:revisionOf(snapshot),priceAuthority:'commerce-read-only',stockAuthority:'inventory-read-only' };
}

export function catalogueList(db: QatafoDatabase,resource: string,query: Record<string,any>) {
  const q=boundedQuery(query);
  if(q.status&&!['DRAFT','ACTIVE','INACTIVE','ARCHIVED'].includes(q.status))throw new CommandError(400,'INVALID_STATUS');
  if(resource==='products') { const rows=listProducts(db,q);return {items:rows.data,pagination:rows.pagination}; }
  if(resource==='brands') { const rows=listBrands(db,q);return {items:rows.data,pagination:rows.pagination}; }
  const table=resource==='categories'?'catalogue_categories':resource==='attributes'?'catalogue_attributes':null;
  if(!table) throw new CommandError(404,'RESOURCE_NOT_FOUND');
  const where:string[]=[],params:any[]=[];
  if(q.search){where.push(resource==='categories'?'(name LIKE ? OR slug LIKE ?)':'(label LIKE ? OR attribute_key LIKE ?)');params.push('%'+q.search+'%','%'+q.search+'%');}
  if(q.status){where.push('status=?');params.push(q.status);}
  else if(q.includeArchived!=='true'&&q.includeArchived!=='1')where.push("status<>'ARCHIVED'");
  const clause=where.length?'WHERE '+where.join(' AND '):'';
  const total=db.get<any>(`SELECT COUNT(*) n FROM ${table} ${clause}`,...params).n;
  return {items:db.all(`SELECT * FROM ${table} ${clause} ORDER BY sort_order,id LIMIT ? OFFSET ?`,...params,q.pageSize,(q.page-1)*q.pageSize),pagination:{page:q.page,pageSize:q.pageSize,total,totalPages:Math.max(1,Math.ceil(total/q.pageSize))}};
}
export function catalogueOperations(db: QatafoDatabase): Record<string,Operation> {
  const product=(id: string)=>catalogueAggregate(db,id);
  const options=(ctx: any)=>({actor:ctx.actor,context:ctx.audit,mayPublish:false});
  const editable=(input:any)=>{if(String(input.status||'').trim().toUpperCase()==='ARCHIVED')throw new CommandError(400,'ARCHIVE_COMMAND_REQUIRED');return input;};
  const ownVariant=(productId: string,input: any)=> { const row=getVariant(db,String(input.variantId));if(!row||row.product_id!==productId) throw new CommandError(404,'VARIANT_NOT_FOUND');return row.id; };
  const ownMedia=(productId: string,input: any)=> { const row=getMedia(db,String(input.mediaId));if(!row||row.product_id!==productId) throw new CommandError(404,'MEDIA_NOT_FOUND');return row.id; };
  const op=(capability: string,action: string,resource: string,fields: readonly string[],execute: Operation['execute'],snapshot?: Operation['snapshot']):Operation=>({capability,action,resource,fields,execute,snapshot});
  return {
    'product.create':op('catalogue:write','create','product',DEFINITION_FIELDS.filter(f=>f!=='status'),(i,_id,c)=>createProduct(db,{...i,status:'DRAFT'},options(c))),
    'product.update':op('catalogue:write','update','product',DEFINITION_FIELDS.filter(f=>f!=='status'),(i,id,c)=>updateProduct(db,id!,i,options(c)),product),
    'product.status':op('catalogue:approve','approve','product',['status'],(i,id,c)=> {
      if(!['DRAFT','ACTIVE','INACTIVE'].includes(i.status)) throw new CommandError(400,'INVALID_PUBLICATION_STATUS');
      return updateProduct(db,id!,i,{...options(c),mayPublish:true});
    },product),
    'product.archive':op('catalogue:archive','delete','product',['reason'],(i,id,c)=>archiveProduct(db,id!,{...options(c),reason:i.reason}),product),
    'variant.create':op('catalogue:write','create','variant',['sku','barcode','size','color','status','sort_order','attributes'],(i,id,c)=>createVariant(db,id!,editable(i),options(c)),product),
    'variant.update':op('catalogue:write','update','variant',['variantId','sku','barcode','size','color','status','sort_order','attributes'],(i,id,c)=> {
      const target=ownVariant(id!,i);const {variantId,...payload}=i;return updateVariant(db,target,editable(payload),options(c));
    },product),
    'variant.archive':op('catalogue:archive','delete','variant',['variantId'],(i,id,c)=>archiveVariant(db,ownVariant(id!,i),options(c)),product),
    'media.add':op('catalogue:write','create','product_media',['url','alt_text','media_type','variant_id','sort_order','is_primary'],(i,id,c)=>addMedia(db,id!,i,options(c)),product),
    'media.primary':op('catalogue:write','update','product_media',['mediaId'],(i,id,c)=>makeMediaPrimary(db,ownMedia(id!,i),options(c)),product),
    'media.remove':op('catalogue:archive','delete','product_media',['mediaId'],(i,id,c)=>removeMedia(db,ownMedia(id!,i),options(c)),product),
    'category.create':op('catalogue:write','create','category',['name','slug','parent_id','description','status','sort_order'],(i,_id,c)=>createCategory(db,editable(i),options(c))),
    'category.update':op('catalogue:write','update','category',['name','slug','parent_id','description','status','sort_order'],(i,id,c)=>{const result=updateCategory(db,id!,editable(i),options(c));if(result.ok&&i.name!==undefined)db.run('UPDATE products SET category=? WHERE category_id=?',getCategory(db,id!)!.name,id!);return result;},id=>getCategory(db,id)),
    'category.archive':op('catalogue:archive','delete','category',[],(_i,id,c)=>archiveCategory(db,id!,options(c)),id=>getCategory(db,id)),
    'brand.create':op('catalogue:write','create','brand',['name','slug','logo','image','category','url','description','display_order'],(i,_id,c)=>createBrand(db,i,options(c))),
    'brand.update':op('catalogue:write','update','brand',['name','slug','logo','image','category','url','description','display_order','status'],(i,id,c)=>updateBrand(db,id!,editable(i),options(c)),id=>getBrand(db,id)),
    'brand.archive':op('catalogue:archive','update','brand',[],(_i,id,c)=>updateBrand(db,id!,{status:'ARCHIVED'},options(c)),id=>getBrand(db,id)),
    // Definitions already in use retain their key/type/options/target. Changing their
    // validation semantics requires a separate value migration, never a metadata edit.
    'attribute.update':op('catalogue:write','update','product_attribute',['label','section','sort_order'],(i,id,c)=>{
      const before=db.get<any>('SELECT * FROM catalogue_attributes WHERE id=?',id);
      const payload:Record<string,any>={};
      if(i.label!==undefined){if(typeof i.label!=='string'||i.label.trim().length<2||i.label.length>80)throw new CommandError(400,'INVALID_ATTRIBUTE_LABEL');payload.label=i.label.trim();}
      if(i.section!==undefined){if(typeof i.section!=='string'||i.section!==''&&!/^[a-z][a-z0-9_]{0,39}$/.test(i.section))throw new CommandError(400,'INVALID_ATTRIBUTE_SECTION');payload.section=i.section;}
      if(i.sort_order!==undefined){if(!Number.isInteger(i.sort_order)||i.sort_order<0||i.sort_order>9999)throw new CommandError(400,'INVALID_SORT_ORDER');payload.sort_order=i.sort_order;}
      if(!Object.keys(payload).length)throw new CommandError(400,'EMPTY_CHANGE');
      db.run(`UPDATE catalogue_attributes SET ${Object.keys(payload).map(k=>k+'=?').join(',')},updated_at=? WHERE id=?`,...Object.values(payload),new Date().toISOString(),id);
      const after=db.get<any>('SELECT * FROM catalogue_attributes WHERE id=?',id);
      auditCatalogue(db,{actor:c.actor,context:c.audit,action:'UPDATE',resourceType:'product_attribute',resourceId:id!,before,after});return after;
    },id=>db.get('SELECT * FROM catalogue_attributes WHERE id=?',id)),
    'attribute.create':op('catalogue:write','create','product_attribute',['attribute_key','label','data_type','target','options','sort_order','families','section'],(i,_id,c)=>createAttribute(db,i,c.actor)),
  };
}
