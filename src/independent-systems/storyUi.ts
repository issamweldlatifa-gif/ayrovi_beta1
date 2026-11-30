export const storyMarkup=`<div id="story-editor" class="hidden"><form id="story-form"><h3>Story — نفس الهوية والروابط والقوالب القائمة</h3><p>الحفظ ينشئ DRAFT؛ النشر والأرشفة يتطلبان قدرات مستقلة. SCHEDULED لا يتحوّل آلياً إلى PUBLISHED؛ يبقى سلوك القارئ القائم.</p><label>العنوان<input id="story-title" required maxlength="4000"></label><label>نوع الوسيط<select id="story-media-type"><option>IMAGE</option><option>VIDEO</option></select></label><label>رابط الوسيط<input id="story-media" required maxlength="500"></label><label>بداية نافذة النشر<input id="story-date" type="datetime-local" required></label><label>انتهاء النافذة (فارغ = بلا انتهاء)<input id="story-expiry" type="datetime-local"></label><label>منتجات Catalogue مرتبة بفاصلة — اختياري، 8 كحد أقصى<input id="story-products"></label><label>الحقول التحريرية الأخرى — JSON (لا status ولا أسعار)<textarea id="story-extra" rows="7" maxlength="60000">{}</textarea></label><label>تركيب Story / المقال — JSON القائم، فارغ يحافظ عليه، null يمسحه صراحة<textarea id="story-editorial" rows="10" maxlength="100000"></textarea></label><button id="story-load-editorial" type="button">تحميل التركيب الحالي للتعديل</button><button data-cap="cms:write">حفظ Story</button><button id="story-new" type="button">Story جديدة</button></form><div class="toolbar"><button id="story-publish" data-cap="cms:publish">نشر ضمن النافذة</button><button id="story-schedule" data-cap="cms:publish">حفظ كـ SCHEDULED</button><button id="story-draft" data-cap="cms:publish">إعادة لمسودة</button><button id="story-archive" data-cap="cms:archive">أرشفة كـ EXPIRED</button></div><p id="story-state"></p><p>لا رفع أو حذف ملفات؛ القوالب والأصول الحالية باقية. تغيير حقل أثناء حالة نشر/جدولة يحتاج صلاحية النشر أيضاً.</p></div>`;
export const storyScript=`
function storyLocalDate(value){if(!value)return '';const d=new Date(value);return Number.isFinite(d.getTime())?new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16):'';}
function selectStory(){
 const r=opSelected;el('story-title').value=r.title||'';el('story-media-type').value=r.media_type;el('story-media').value=r.media_url||'';el('story-date').value=storyLocalDate(r.publish_at);el('story-expiry').value=storyLocalDate(r.expires_at);
 el('story-products').value=(r.product_ids.length?r.product_ids:r.product_id?[r.product_id]:[]).join(',');
 // Keep every existing editorial field, including Arabic copy, CTA and template
 // references. Do not send status, raw editorial_json or revision as editable data.
 const extra={};for(const f of ['category','description','title_ar','description_ar','cta','target_url','content_mode','arrival_id','promotion_id','priority'])if(r[f]!==undefined)extra[f]=r[f];
 if(r.secondary_images)try{extra.secondary_images=JSON.parse(r.secondary_images);}catch{}
 el('story-extra').value=JSON.stringify(extra,null,2);el('story-editorial').value='';
 el('story-state').textContent='الحالة: '+r.status+' · التركيب الحالي محفوظ ما لم ترسل JSON جديداً. النسخة: '+r.revision;
}
function initStoryEditor(){
 el('story-load-editorial').onclick=action(()=>{const r=selected('stories');el('story-editorial').value=r.editorial_json||'null';});
 el('story-new').onclick=()=>{opSelected=null;el('story-form').reset();el('story-state').textContent='Story جديدة — DRAFT';};
 el('story-form').onsubmit=action(async()=>{
  if(opResource()!=='stories')throw new Error('اختر Stories أولاً');
  const extra=JSON.parse(el('story-extra').value||'{}');if(!extra||Array.isArray(extra)||typeof extra!=='object')throw new Error('الحقول يجب أن تكون JSON object.');
  const input={...extra,title:el('story-title').value,media_type:el('story-media-type').value,media_url:el('story-media').value,publish_at:new Date(el('story-date').value).toISOString(),expires_at:el('story-expiry').value?new Date(el('story-expiry').value).toISOString():null};
  if(opSelected&&el('story-date').value===storyLocalDate(opSelected.publish_at))input.publish_at=opSelected.publish_at;
  if(opSelected&&el('story-expiry').value===storyLocalDate(opSelected.expires_at))input.expires_at=opSelected.expires_at;
  const ids=el('story-products').value.trim();if(ids||!opSelected||ids!==(opSelected.product_ids.length?opSelected.product_ids:opSelected.product_id?[opSelected.product_id]:[]).join(','))input.product_ids=ids.split(',').map(v=>v.trim()).filter(Boolean);
  if(el('story-editorial').value.trim())input.editorial=JSON.parse(el('story-editorial').value);
  await afterCommand(opSelected?'story.update':'story.create',input,opSelected);
 });
 for(const [id,name]of [['story-publish','story.publish'],['story-draft','story.draft'],['story-archive','story.archive']])el(id).onclick=action(()=>afterCommand(name,{},selected('stories')));
 el('story-schedule').onclick=action(()=>afterCommand('story.schedule',{publish_at:new Date(el('story-date').value).toISOString(),expires_at:el('story-expiry').value?new Date(el('story-expiry').value).toISOString():null},selected('stories')));
}
`;
