/** Reference-only guard: no filesystem reads, uploads, palette work or deletion.
 * Existing normalization stays authoritative. A reference NEVER grants file access;
 * /uploads serving retains its stricter allowlist and private-file authorization. */
import path from 'node:path';
import { dataDirectory,isPrivateDocumentPath } from '../erp-core/storage';
import { readStoryEditorial } from '../../shared/storyEditorial';
export function storyMediaSafe(value:unknown):boolean {
 if(value==null||value==='')return true;
 if(typeof value!=='string')return false;
 let decoded=value.trim();try{for(let n=0;n<2;n++)decoded=decodeURIComponent(decoded);}catch{return false;}
 if(decoded.includes('\\')||decoded.split(/[/?#]/).some(p=>p==='..'||p==='.'))return false;
 let url:URL;try{url=new URL(decoded,'https://story-reference.invalid');}catch{return false;}
 if(!['https:','http:'].includes(url.protocol)||decoded.startsWith('//'))return false;
 const p=url.pathname;
 if(p.startsWith('/uploads/'))return !isPrivateDocumentPath(path.resolve(dataDirectory(),p.slice(1)));
 // URLs pointing at private API/document paths must never become public media,
 // including an absolute same-host URL. Remote ordinary HTTPS/CDN links are retained.
 if(/^\/(private|api|data)(\/|$)/i.test(p))return false;
 return !decoded.startsWith('/')||p.startsWith('/media/');
}
export function storyMediaReferencesSafe(row:any):boolean {
 let secondary:any=row.secondary_images;
 if(typeof secondary==='string'){try{secondary=JSON.parse(secondary);}catch{secondary=[];}}
 const urls:unknown[]=[row.media_url,...(Array.isArray(secondary)?secondary:[])];
 const editorial=readStoryEditorial(row.editorial_json);
 if(editorial){
  for(const slide of editorial.slides)urls.push(slide.media.url,slide.media.poster);
  if(editorial.article){urls.push(editorial.article.cover);for(const block of editorial.article.blocks){if(block.type==='image')urls.push(block.url);if(block.type==='product')urls.push(block.image);}}
 }
 return urls.every(storyMediaSafe);
}
