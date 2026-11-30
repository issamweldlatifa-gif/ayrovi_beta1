/** Central Admin navigation and permission-editor entry, not a cross-domain
 * super-session. Discovery never authenticates or grants on the destination.
 */
export const adminLaunchpadMarkup = `<section id="system-launchpad" class="hidden" aria-labelledby="launchpad-title"><span class="tag">ADMIN / 16 SYSTEM ENTRIES</span><h2 id="launchpad-title">مداخل الأنظمة وإدارة الوصول</h2><p>كل قسم عنده مسار ودخول بحساب وكلمة سرّ. العضوية والصلاحيات تتراجع على الخادم داخل القسم نفسه؛ وجود الرابط هنا لا يمنح وصولاً. كلمة سرّ Admin الحالية لا تتبدّل من هذه الواجهة.</p><label>البحث عن قسم أو مسار<input id="launchpad-search" type="search" placeholder="CRM أو /crm مثلاً" autocomplete="off"></label><p id="launchpad-count" class="muted" role="status"></p><div id="launchpad-systems" class="launchpad-grid"></div><p class="session-boundary">إدارة الوصول تخص مستخدماً ونظاماً وقدرات محدّدة مع سبب وتدقيق. تعديل العضوية لا يمنح دوراً تجارياً أو مالياً، ولا ينشئ جلسة دخول للقسم الآخر.</p></section>`;

export const adminLaunchpadScript = `
function initAdminLaunchpad(me){
 const memberships=new Set(Array.isArray(me.memberships)?me.memberships:[]),container=el('launchpad-systems');container.replaceChildren();
 for(const system of config.systems){
  const card=document.createElement('article');card.className='launchpad-card';card.dataset.system=system.key;card.dataset.search=(system.name+' /'+system.key).toLowerCase();
  const heading=document.createElement('h3'),symbol=document.createElementNS('http://www.w3.org/2000/svg','svg');symbol.setAttribute('viewBox','0 0 32 32');symbol.setAttribute('fill','none');symbol.setAttribute('stroke','currentColor');symbol.setAttribute('stroke-width','1.7');symbol.setAttribute('stroke-linecap','round');symbol.setAttribute('stroke-linejoin','round');symbol.setAttribute('aria-hidden','true');const path=document.createElementNS(symbol.namespaceURI,'path');path.setAttribute('d',system.icon);symbol.append(path);const name=document.createElement('span');name.textContent=system.name;heading.append(symbol,name);
  const route=document.createElement('code');route.textContent='/'+system.key;route.dir='ltr';
  const purpose=document.createElement('p');purpose.textContent=system.purpose;
  const status=document.createElement('p');status.className='launchpad-access';status.dataset.access=memberships.has(system.key)?'assigned':'unassigned';status.textContent=memberships.has(system.key)?'عضوية معيّنة لهويتك — الدخول والعمليات يُتحقق منهما في القسم':'دون عضوية معيّنة لهويتك — الرابط لا يفتح البيانات';
  const stage=document.createElement('p');stage.className='stage-note';stage.textContent=system.stage==='future-boundary'?'حد استراتيجي — لا وظائف تشغيلية مخترعة':system.stage==='access-foundation'?'مدخل محمي — النقل التشغيلي غير مكتمل':system.stage==='access-governance'?'إدارة عضويات وصلاحيات فعلية':'وظائف منقولة جزئياً — البديل القديم باقٍ';
  const actions=document.createElement('div');actions.className='toolbar';
  if(memberships.has(system.key)){const open=document.createElement('a');open.className='launchpad-open';open.href='/'+system.key;open.textContent='فتح القسم';actions.append(open);}
  const login=document.createElement('a');login.className='launchpad-login';login.href='/'+system.key+'/login';login.textContent='صفحة الدخول';actions.append(login);
  const manage=document.createElement('button');manage.type='button';manage.className='launchpad-manage';manage.dataset.targetSystem=system.key;manage.textContent='إعداد وصول مستخدم';manage.disabled=true;
  manage.onclick=()=>{if(manage.disabled)return;el('member-user').value='';el('member-system').value=system.key;el('member-system').dispatchEvent(new Event('change',{bubbles:true}));el('member-reason').value='';el('membership-form').scrollIntoView({block:'start',behavior:'auto'});el('member-system').focus();say('القسم المحدد: /'+system.key+'. اختر المستخدم صراحة من سجل المراجعة، ثم حمّل العضوية قبل أي تعديل.');};
  card.append(heading,route,purpose,status,stage,actions,manage);container.append(card);
 }
 const filter=()=>{const term=el('launchpad-search').value.trim().toLowerCase();let visible=0;for(const card of container.children){card.hidden=!!term&&!card.dataset.search.includes(term);if(!card.hidden)visible++;}el('launchpad-count').textContent=visible+' / '+config.systems.length+' قسم — حالة العضوية ليست دليلاً على اكتمال وظائف القسم';};
 el('launchpad-search').oninput=filter;filter();show('system-launchpad');
}
function enableLaunchpadManagement(enabled){for(const button of document.querySelectorAll('.launchpad-manage'))button.disabled=!enabled;}
`;

export const adminLaunchpadStyles = `
.launchpad-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px}.launchpad-card{min-width:0;padding:18px;border:1px solid var(--line);border-top:3px solid var(--system-accent);border-radius:12px;background:var(--paper)}.launchpad-card[hidden]{display:none}.launchpad-card h3{display:flex;align-items:center;gap:10px;color:var(--system-accent);margin:0 0 10px}.launchpad-card h3 svg{width:28px;height:28px;flex:none}.launchpad-card code{display:inline-block;background:var(--system-tint);color:var(--system-accent);padding:3px 10px;border-radius:6px;font-size:13px;user-select:all}.launchpad-card>p{font-size:13px}.launchpad-access{border-inline-start:3px solid var(--border-strong);padding-inline-start:10px;color:var(--muted)}.launchpad-access[data-access=assigned]{border-color:var(--primary);color:var(--primary-active)}.launchpad-open,.launchpad-login{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 14px;border-radius:9px;text-decoration:none;border:1px solid var(--primary-line);font-size:14px}.launchpad-open{background:var(--primary);color:var(--on-primary);border-color:var(--primary)}.launchpad-open:hover{background:var(--primary-hover)}.launchpad-login{background:var(--paper);color:var(--primary)}.launchpad-login:hover{background:var(--primary-tint)}.launchpad-manage{width:100%;font-size:13px}#system-launchpad>label{max-width:600px}
`;
