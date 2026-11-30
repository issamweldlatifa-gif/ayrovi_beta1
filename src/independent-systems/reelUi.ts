export const reelMarkup=`<div id="reel-editor" class="hidden"><form id="reel-form"><h3>تحرير Reel — دون تعديل منتج أو سعر</h3><label>العنوان<input id="reel-title" required maxlength="150"></label><label>الوصف<textarea id="reel-description" maxlength="20000"></textarea></label><label>قناة النشر<select id="reel-channel"></select></label><label>فيديو مباشر<input id="reel-video" required maxlength="500"></label><label>صورة الغلاف<input id="reel-poster" maxlength="500"></label><label>المدة بالثواني<input id="reel-duration" type="number" min="0" step="1" value="0"></label><label>موعد النشر<input id="reel-date" type="datetime-local"></label><label>نوع المحتوى<select id="reel-mode"><option value="normal">تحريري دون منتجات</option><option value="shoppable">روابط منتجات قائمة</option></select></label><label>معرفات المنتجات مرتبة بفاصلة — الأول هو الرئيسي، 8 كحد أقصى<input id="reel-products"></label><button data-cap="cms:write">حفظ Reel</button><button id="reel-new" type="button">Reel جديد</button></form><div class="toolbar"><button id="reel-publish" data-cap="cms:publish">نشر Reel الآن</button><button id="reel-schedule" data-cap="cms:publish">جدولة Reel</button><button id="reel-draft" data-cap="cms:publish">إعادة Reel لمسودة</button><button id="reel-archive" data-cap="cms:archive">أرشفة Reel</button></div><button id="reel-channels-next" type="button">الصفحة التالية من قنوات النشر</button><p id="reel-channel-page"></p></div>`;
export const reelScript=`
let reelChannelPage=1;
function selectReel(){
 for(const [id,field]of [['title','title'],['description','description'],['video','video_url'],['poster','poster_url'],['duration','duration_seconds'],['mode','content_mode']])el('reel-'+id).value=opSelected[field]??'';
 if(![...el('reel-channel').options].some(o=>o.value===opSelected.channel_id)){const o=document.createElement('option');o.value=opSelected.channel_id;o.textContent=opSelected.channel_id;el('reel-channel').append(o);}el('reel-channel').value=opSelected.channel_id;el('reel-channel').disabled=true;
 el('reel-products').value=(opSelected.product_ids.length?opSelected.product_ids:opSelected.product_id?[opSelected.product_id]:[]).join(',');
 const date=new Date(opSelected.publish_at);el('reel-date').value=new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
async function loadReelChannels(){
 const data=await api('/operations/publishers?page='+reelChannelPage+'&pageSize=30');el('reel-channel').replaceChildren();for(const row of data.items){const o=document.createElement('option');o.value=row.id;o.textContent=row.name;el('reel-channel').append(o);}el('reel-channel-page').textContent=reelChannelPage+' / '+data.pagination.totalPages;if(reelChannelPage>=data.pagination.totalPages)reelChannelPage=0;
 if(opSelected&&opResource()==='reels')selectReel();
}
async function initReelEditor(){
 el('reel-channels-next').onclick=action(async()=>{reelChannelPage++;await loadReelChannels();});
 el('reel-new').onclick=()=>{opSelected=null;el('reel-form').reset();el('reel-channel').disabled=false;el('op-selection').textContent='Reel جديد';};
 el('reel-form').onsubmit=action(async()=>{
  if(opResource()!=='reels')throw new Error('اختر عرض Reels أولاً');
  const input={title:el('reel-title').value,description:el('reel-description').value,video_url:el('reel-video').value,poster_url:el('reel-poster').value,duration_seconds:Number(el('reel-duration').value),content_mode:el('reel-mode').value,product_ids:el('reel-products').value.split(',').map(x=>x.trim()).filter(Boolean)};
  if(el('reel-date').value)input.publish_at=new Date(el('reel-date').value).toISOString();if(!opSelected)input.channel_id=el('reel-channel').value;
  await afterCommand(opSelected?'reel.update':'reel.create',input,opSelected);
 });
 for(const [id,name]of [['reel-publish','reel.publish'],['reel-draft','reel.draft'],['reel-archive','reel.archive']])el(id).onclick=action(()=>afterCommand(name,{},selected('reels')));
 el('reel-schedule').onclick=action(()=>afterCommand('reel.schedule',{publish_at:new Date(el('reel-date').value).toISOString()},selected('reels')));
}
`;
