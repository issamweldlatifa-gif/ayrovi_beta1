export const governanceMarkup=`<section id="access-review" class="hidden"><h2>مراجعة الهوية والوصول</h2><div class="toolbar"><select id="review-resource" aria-label="سجل المراجعة"><option value="users">المستخدمون</option><option value="memberships">العضويات</option><option value="sessions">الجلسات</option><option value="history">سجل الوصول</option></select><input id="review-search" placeholder="بحث المستخدم بالاسم أو البريد" aria-label="بحث المستخدم"><button id="review-refresh">تحديث</button><button id="review-prev">السابق</button><span id="review-page"></span><button id="review-next">التالي</button></div><p id="review-state" role="status" aria-live="polite"></p><div id="review-rows" class="grid" aria-busy="false"></div><button id="access-retry" class="hidden">إعادة تأكيد العملية غير المحسومة</button><p>لا تُعرض كلمات المرور أو أسرار MFA أو قيم الكوكيز. إلغاء جلسة يستهدف النظام المحدد فقط.</p></section>`;
export const governanceScript=`
let reviewPage=1,reviewLast=1,reviewManage=false,accessPending=null,memberLoaded=null,reviewRequest=0,membershipRequest=0;
const accessRoot='/access/governance';
function reviewAction(fn){return async e=>{if(e)e.preventDefault();try{await fn();}catch(error){failed(error);}};}
async function accessCommand(name,input,target){
 const body={input};if(target){body.targetId=target.id;body.expectedRevision=target.revision;}
 const signature=JSON.stringify({name,body});if(accessPending&&accessPending.signature!==signature)throw new Error('أعد تأكيد العملية السابقة قبل تعديل الوصول.');
 if(!accessPending)accessPending={name,body,signature,key:crypto.randomUUID()};
 try{const value=await api(accessRoot+'/commands/'+accessPending.name,{method:'POST',headers:{'Idempotency-Key':accessPending.key},body:JSON.stringify(accessPending.body)});accessPending=null;el('access-retry').classList.add('hidden');return value;}
 catch(error){if(error.status&&error.status<500){accessPending=null;el('access-retry').classList.add('hidden');}else show('access-retry');throw error;}
}
function chooseReviewUser(user){
 if(![...el('member-user').options].some(o=>o.value===user.id)){const o=document.createElement('option');o.value=user.id;o.textContent=user.name+' · '+user.email;el('member-user').replaceChildren(o);}el('member-user').value=user.id;memberLoaded=null;membershipRequest++;
}
async function loadMembership(){
 if(!el('member-user').value)throw new Error('اختر المستخدم صراحة من سجل المراجعة أولاً.');
 const id=el('member-system').value+':'+el('member-user').value,ticket=++membershipRequest;let target=null;memberLoaded=null;
 try{target=await api(accessRoot+'/memberships/'+encodeURIComponent(id));}catch(error){if(ticket!==membershipRequest)return;if(error.status!==404)throw error;}
 if(ticket!==membershipRequest||id!==el('member-system').value+':'+el('member-user').value)return;
 memberLoaded={id,target};if(target){el('member-capabilities').value=JSON.parse(target.capabilities_json).join(',');el('member-active').checked=!!target.active;}else{el('member-capabilities').value='';el('member-active').checked=true;}
 say(target?'تم تحميل النسخة الحالية. اختر القدرات المطلوبة واذكر السبب.':'عضوية جديدة: حدد القدرات صراحة ثم احفظ.');
}
async function refreshAccessReview(){
 const resource=el('review-resource').value,page=reviewPage,ticket=++reviewRequest;let loaded=false;
 el('review-rows').replaceChildren();el('review-rows').setAttribute('aria-busy','true');el('review-state').textContent='جارٍ تحميل سجل المراجعة…';el('review-page').textContent='';el('review-prev').disabled=true;el('review-next').disabled=true;
 try{
 const data=await api(accessRoot+'/'+resource+'?page='+page+(resource==='users'?'&search='+encodeURIComponent(el('review-search').value):''));if(ticket!==reviewRequest)return;reviewLast=data.pagination.totalPages;
 el('review-page').textContent=page+' / '+reviewLast+' · '+data.pagination.total;
 el('review-state').textContent=data.items.length?'السجل المحمّل: '+el('review-resource').selectedOptions[0].textContent+' · '+data.items.length+' في هذه الصفحة':'لا توجد نتائج في سجل المراجعة المحدد.';
 for(const row of data.items){const card=document.createElement('div'),text=document.createElement('pre');text.textContent=JSON.stringify(row,null,2);card.append(text);
  if(resource==='users'&&reviewManage){const b=document.createElement('button');b.textContent='اختيار المستخدم';b.onclick=()=>{chooseReviewUser(row);say('اختير المستخدم. اختر النظام ثم حمّل العضوية.');};card.append(b);}
  if(resource==='sessions'&&reviewManage&&!row.revoked_at){const input=document.createElement('input');input.placeholder='سبب إلغاء الجلسة';input.setAttribute('aria-label','سبب إلغاء الجلسة');input.maxLength=500;const b=document.createElement('button');b.textContent='إلغاء الجلسة المحددة';b.onclick=reviewAction(async()=>{await accessCommand('session.revoke',{reason:input.value},row);say('أُلغيت الجلسة وسُجل السبب.');await refreshAccessReview();});card.append(input,b);}
  if(resource==='memberships'&&reviewManage){const b=document.createElement('button');b.textContent='تحميل العضوية للتعديل';b.onclick=reviewAction(async()=>{chooseReviewUser({id:row.user_id,name:row.user_id,email:''});el('member-system').value=row.system_key;await loadMembership();});card.append(b);}
  el('review-rows').append(card);
 }
 loaded=true;
 }catch(error){if(ticket!==reviewRequest)return;el('review-rows').replaceChildren();el('review-state').textContent='تعذّر تحميل سجل المراجعة. لا تُعرض بيانات سابقة كأنها حديثة؛ أعد التحديث.';throw error;}
 finally{if(ticket===reviewRequest){el('review-rows').setAttribute('aria-busy','false');el('review-prev').disabled=!loaded||reviewPage<=1;el('review-next').disabled=!loaded||reviewPage>=reviewLast;}}
}
async function initGovernanceReview(me){
 if(!me.capabilities.includes('access:read'))return;reviewManage=me.capabilities.includes('access:manage');show('access-review');
 const b=document.createElement('button');b.id='member-load';b.type='button';b.textContent='تحميل العضوية أو بدء عضوية جديدة';b.onclick=reviewAction(loadMembership);el('membership-form').prepend(b);
 el('member-user').onchange=()=>{memberLoaded=null;membershipRequest++;};el('member-system').onchange=()=>{memberLoaded=null;membershipRequest++;el('member-capabilities').value='';};el('member-capabilities').value='';
 el('membership-form').onsubmit=reviewAction(async()=>{
  const id=el('member-system').value+':'+el('member-user').value;if(!memberLoaded||memberLoaded.id!==id)throw new Error('حمّل العضوية أولاً لتجنب الكتابة فوق تعديل أحدث.');
  const input={active:el('member-active').checked,capabilities:el('member-capabilities').value.split(',').map(x=>x.trim()).filter(Boolean),reason:el('member-reason').value};
  if(!memberLoaded.target){input.systemKey=el('member-system').value;input.userId=el('member-user').value;}
  await accessCommand(memberLoaded.target?'membership.update':'membership.create',input,memberLoaded.target);say('حُفظ الوصول وأُلغيت جلسات العضوية السابقة.');memberLoaded=null;await refreshAccessReview();
 });
 el('access-retry').onclick=reviewAction(async()=>{if(!accessPending)return;const p=accessPending;await accessCommand(p.name,p.body.input,p.body.targetId?{id:p.body.targetId,revision:p.body.expectedRevision}:null);memberLoaded=null;await refreshAccessReview();});
 el('review-refresh').onclick=reviewAction(refreshAccessReview);el('review-resource').onchange=reviewAction(async()=>{reviewPage=1;await refreshAccessReview();});el('review-search').onchange=reviewAction(async()=>{reviewPage=1;await refreshAccessReview();});
 el('review-prev').onclick=reviewAction(async()=>{if(reviewPage>1){reviewPage--;await refreshAccessReview();}});el('review-next').onclick=reviewAction(async()=>{if(reviewPage<reviewLast){reviewPage++;await refreshAccessReview();}});await refreshAccessReview();
}
`;
