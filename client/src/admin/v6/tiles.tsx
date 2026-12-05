/* ════════════════════════════════════════════════════════════════════════════════
 * ZAYROVI Console — مكتبة البلاطات v6 (Phase 3 · من القالب الأم المعتمد)
 *
 * المصدر البصري الحاكم: designs/admin-redesign/phase2/09-master-workspace.html
 * (اعتماد المالك 03/12) — هذه المكتبة تنقل القالب إلى React لأن يُبنى منه
 * كل أسطح الـ172 الموثقة في Phase 1 (designs/admin-redesign/phase1/).
 *
 * قواعد صارمة:
 *  · توكنز واحدة فقط (--zc-*) — أي لون خارجها ممنوع (حارس CI الخطوط/الألوان).
 *  · لا font-family خارج توكن الهوية الواحدة (عقد ZAYROVI).
 *  · بلاطة = عرض فقط؛ كل بيانات وإجراءات تمر كprops من الشاشة الحية.
 *  · حالات صادقة في كل بلاطة بيانات: skeleton / empty / error(HTTP) / success.
 *  · صفر منطق أعمال — الصلاحيات تقرأ من الأعلى (نفس الحرس الحالي).
 * ════════════════════════════════════════════════════════════════════════════════ */
import React, { useEffect, useRef, useState } from 'react';
import { BRAND_LOGO } from '../../design/brandSymbol';
// اعتماد العرض 10 (04/12): chrome وبلاطات v6 بأيقونات السبرايت الموحد — صفر إيموجي (حارس CI).
import { ArrowDown, Bell, Check, Eye, LayoutGrid, Loader2, LogOut, Lock, MoreVertical, Package, Pencil, Plus, RefreshCw, Search, Trash2, User, X } from '../../components/QatafoIcons';

/* ── التوكنز (الوحيدة) ── */
export const ZC_TOKENS = {
  blue: '#2a4af0', blueSoft: '#e4e9ff', blueStrong: '#1f38c2',
  teal: '#4b8fa8', tealSoft: '#dcecf2',
  black: '#0b0b0d', yellow: '#f2e83c', yellowInk: '#4a4400',
  ink: '#121826', muted: '#7a8398', faint: '#a3abbd', canvas: '#dfe6f4',
  white: '#ffffff',
  glass: 'rgba(255,255,255,.62)', gline: 'rgba(255,255,255,.8)',
  sep: 'rgba(18,24,38,.07)',
  ok: '#17a34a', okSoft: 'rgba(23,163,74,.12)', okInk: '#0e7c3c',
  warn: '#b45309', warnSoft: 'rgba(180,83,9,.11)',
  bad: '#dc2626', badSoft: 'rgba(220,38,38,.10)',
  shadow: '0 14px 44px rgba(60,80,140,.10)',
} as const;

export const ZC_CSS = `
.zc-root{--zc-blue:#2a4af0;--zc-blue-soft:#e4e9ff;--zc-blue-strong:#1f38c2;--zc-teal:#4b8fa8;--zc-teal-soft:#dcecf2;
--zc-black:#0b0b0d;--zc-yellow:#f2e83c;--zc-yellow-ink:#4a4400;--zc-ink:#121826;--zc-muted:#7a8398;--zc-faint:#a3abbd;--zc-canvas:#dfe6f4;
--zc-white:#ffffff;--zc-glass:rgba(255,255,255,.62);--zc-gline:rgba(255,255,255,.8);--zc-sep:rgba(18,24,38,.07);
--zc-ok:#17a34a;--zc-ok-soft:rgba(23,163,74,.12);--zc-ok-ink:#0e7c3c;--zc-warn:#b45309;--zc-warn-soft:rgba(180,83,9,.11);
--zc-bad:#dc2626;--zc-bad-soft:rgba(220,38,38,.10);--zc-sh:0 14px 44px rgba(60,80,140,.10);
color:var(--zc-ink);font-weight:500;}
.zc-root *{margin:0;padding:0;box-sizing:border-box}
.zc-root button{font:inherit;cursor:pointer;border:0;background:none;color:inherit}
.zc-root input,.zc-root select,.zc-root textarea{font:inherit;color:var(--zc-ink)}
.zc-root kbd{font-size:9px;border:1px solid var(--zc-sep);border-radius:6px;padding:1px 6px;color:var(--zc-faint)}
.zc-card{background:var(--zc-glass);border:1px solid var(--zc-gline);border-radius:16px;box-shadow:var(--zc-sh);backdrop-filter:blur(14px)}
.zc-src{font-size:9px;color:var(--zc-blue);background:var(--zc-blue-soft);border-radius:6px;padding:2px 7px;direction:ltr;display:inline-block}
.zc-st{font-size:9.5px;font-weight:800;border-radius:7px;padding:2px 8px;display:inline-block}
.zc-st.ok{background:var(--zc-ok-soft);color:var(--zc-ok-ink)}
.zc-st.pr{background:var(--zc-warn-soft);color:var(--zc-warn)}
.zc-st.dg{background:var(--zc-bad-soft);color:var(--zc-bad)}
.zc-st.nt{background:rgba(18,24,38,.06);color:var(--zc-muted)}
.zc-btn{display:inline-flex;align-items:center;gap:7px;border-radius:11px;padding:8px 14px;font-size:11.5px;font-weight:700}
.zc-btn.p{background:var(--zc-blue);color:#fff;box-shadow:0 6px 16px rgba(42,74,240,.30)}
.zc-btn.p:hover{background:var(--zc-blue-strong)}
.zc-btn.g{background:rgba(255,255,255,.6);border:1px solid var(--zc-sep);color:var(--zc-ink)}
.zc-btn.d{background:var(--zc-bad-soft);color:var(--zc-bad)}
.zc-btn.sm{padding:5px 10px;font-size:10.5px;border-radius:9px}
.zc-skel{border-radius:8px;background:linear-gradient(100deg,rgba(18,24,38,.06) 35%,rgba(18,24,38,.11) 50%,rgba(18,24,38,.06) 65%);background-size:200% 100%;animation:zcSk 1.1s infinite}
@keyframes zcSk{to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.zc-root *{animation:none!important;transition:none!important}}
@media (max-width:900px){.zc-hide-sm{display:none!important}}
/* ═══ التجاوب الهاتفي — الشل نفسه يلبس الهاتف (نموذج 72 المعتمد 05/12) ═══
   صفر مساس بالبيانات أو الصلاحيات — قواعد عرض فقط على نفس الكود لكل الأسطح. */
@media (max-width:700px){
  .zc-root{padding-inline:0}
  .zc-phone-hide{display:none!important}
  .zc-acct > div:last-child{display:none}
  .zc-acct{padding:2px}
  .zc-phone-wrap{flex-wrap:wrap;gap:8px}
  .zc-phone-gap{gap:7px}
  .zc-phone-bar{display:flex!important}
  .zc-topnav{display:none!important}
  .zc-toast{bottom:calc(74px + env(safe-area-inset-bottom,0px))!important}
  .zc-dash-grid{grid-template-columns:1fr!important}
  .zc-kpi-grid{grid-template-columns:repeat(2,1fr)!important}
  .zc-tablewrap{overflow-x:auto!important;-webkit-overflow-scrolling:touch}
  .zc-tablewrap table{min-width:560px}
}
@media (min-width:701px){.zc-phone-bar{display:none!important}}
`;

/* ── أنواع الحالة الصادقة الموحدة (تغلف كل بلاطة بيانات) ── */
export type ZcCallState =
  | { phase: 'loading' }
  | { phase: 'empty' }
  | { phase: 'error'; http?: number; message?: string }
  | { phase: 'ready' };

/* ═══ B01 — Shell (شريط علوي زجاجي) ═══ */
export const ZcShell: React.FC<{
  lang: 'ar' | 'fr';
  /** deprecated — عالم العمل بلسان واحد (قرار المالك 05/12): بلا مبدّل لغة. */
  onLang?: () => void;
  onOpenAll: () => void;
  onCommand: () => void;
  notifications?: number;
  /** جرس الإشعارات ظاهر حتى بعداد 0 — القرار للشل حسب صلاحية الدور. */
  showNotifications?: boolean;
  onNotifications?: () => void;
  user: { name: string; roleLabel: string };
  /** فتحة الهيدر: الإشعارات الحقيقية وأي إضافات — قبل شريحة المستخدم. */
  headerExtra?: React.ReactNode;
  /** نقرة شريحة المستخدم: تفتح قائمة الحساب (2FA، خروج) التي يرسمها الشل. */
  onUser?: () => void;
  children: React.ReactNode;
}> = ({ lang, onLang, onOpenAll, onCommand, notifications, showNotifications, onNotifications, user, headerExtra, onUser, children }) => (
  <>
    <header className="zc-card zc-phone-wrap" style={{ position: 'sticky', top: 8, zIndex: 40, display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px' }}>
      <button onClick={onOpenAll} title="كل الشاشات" style={{ width: 38, height: 38, borderRadius: 12, display: 'grid', placeItems: 'center', flexShrink: 0, padding: 0 }}><ZayroviMark size={34} /></button>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 13, letterSpacing: '-.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>ZAYROVI Console</div>
        <div className="zc-phone-hide" style={{ fontSize: 9.5, color: 'var(--zc-muted)' }}>Master Workspace v6</div>
      </div>
      <button className="zc-btn g sm zc-hide-sm" onClick={onCommand} style={{ marginInlineStart: 'auto', minWidth: 200, justifyContent: 'space-between' }}>
        <Search size={14} /> <span>{lang === 'ar' ? 'قلّب في الشاشات والأوامر…' : 'Rechercher écrans, actions…'}</span><kbd>Ctrl K</kbd>
      </button>
      <button className="zc-hide-sm" onClick={onCommand} title={lang === 'ar' ? 'البحث' : 'Recherche'} aria-label={lang === 'ar' ? 'البحث' : 'Recherche'} style={{ marginInlineStart: 'auto' }}>
        <Search size={16} />
      </button>
      {(showNotifications || notifications) ? (
        <button onClick={onNotifications} title={lang === 'ar' ? 'الإشعارات' : 'Notifications'} style={{ position: 'relative', fontSize: 16, flexShrink: 0 }}>
          <Bell size={16} />{notifications ? <span style={{ position: 'absolute', top: -3, insetInlineEnd: -3, background: 'var(--zc-bad)', color: 'var(--zc-white)', fontSize: 8, fontWeight: 800, borderRadius: 8, padding: '1px 5px' }}>{notifications}</span> : null}
        </button>
      ) : null}
      <span className="zc-phone-hide" style={{ display: 'contents' }}>{headerExtra}</span>
      <div className="zc-acct" onClick={onUser} role={onUser ? 'button' : undefined} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: onUser ? 'pointer' : 'default', flexShrink: 0 }}>
        <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--zc-blue)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 11 }}>{(user.name || '??').slice(0, 2).toUpperCase()}</div>
        <div>
          <div style={{ fontWeight: 800, fontSize: 11.5 }}>{user.name}</div>
          <div style={{ fontSize: 9.5, color: 'var(--zc-muted)' }}>{user.roleLabel}</div>
        </div>
      </div>
    </header>
    {children}
  </>
);

/* ═══ B02 — Top Navigation (تابات المجموعات) ═══ */
export const ZcTopNav: React.FC<{
  tabs: { key: string; labelAr: string; labelFr: string; count?: number }[];
  active: string | null;
  onSelect: (key: string) => void;
  allCount: number;
  onAll: () => void;
  lang: 'ar' | 'fr';
}> = ({ tabs, active, onSelect, allCount, onAll, lang }) => (
  <nav className="zc-card zc-topnav" style={{ display: 'flex', gap: 4, padding: '7px 10px', overflowX: 'auto', scrollbarWidth: 'none' }}>
    {tabs.map((tab) => (
      <button
        key={tab.key}
        onClick={() => onSelect(tab.key)}
        style={{
          display: 'flex', flexDirection: 'column', alignItems: 'flex-start', padding: '6px 12px', borderRadius: 11,
          fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap', color: active === tab.key ? 'var(--zc-blue)' : 'var(--zc-muted)',
          background: active === tab.key ? 'var(--zc-blue-soft)' : 'transparent',
        }}
      >
        <small style={{ fontSize: 8, fontWeight: 600, opacity: .7, direction: 'ltr' }}>{tab.key}</small>
        {lang === 'ar' ? tab.labelAr : tab.labelFr}
      </button>
    ))}
    <button onClick={onAll} style={{ border: '1px dashed var(--zc-sep)', borderRadius: 11, padding: '6px 12px', fontSize: 11.5, fontWeight: 700, color: 'var(--zc-muted)' }}>
      {lang === 'ar' ? 'الكل' : 'Tout'} {allCount}
    </button>
  </nav>
);

/* ═══ الشريط السفلي الهاتفي (نموذج 72 المعتمد) — يظهر فقط ≤700px. نفس
   الفعاليات الحية للشل (بلا حالة جديدة): المركز · الطلبيات · الكل(الدرج) ·
   الجرس · الحساب — كل مستهلك يمرر فعاليته الحية. ═══ */

/** العلامة الرسمية v10 «a.» — الهندسة من الماستر المولد (brandSymbol) — قرص أصفر #FBB80F
 * + a سوداء (annulus + hampe) + النقطة ساكنة. الحركة للشاشات الحية فقط (index.html). */
export const ZayroviMark: React.FC<{ size: number; style?: React.CSSProperties }> = ({ size, style }) => (
  <svg viewBox={BRAND_LOGO.viewBox} width={size} height={size} style={style} aria-hidden="true" focusable="false">
    <path fill="#FBB80F" d={BRAND_LOGO.disc} />
    <path fill="#0A0A0A" fillRule="evenodd" d={BRAND_LOGO.ring} />
    <path fill="#0A0A0A" d={BRAND_LOGO.stem} />
    <path fill="#0A0A0A" d={BRAND_LOGO.pupil} />
  </svg>
);

/** شاشة تحميل الصفحة (عدسة التركيز — كود المالك 05/12 الحرفي): الأنيميشن يعيش في index.html
 * (ay-draw/ay-stem/ay-focus-look/ay-breathe) — reduced-motion = الرمز الكامل ساكناً. */
export const ZcPageLoad: React.FC = () => (
  <div className="zc-pageload ay-load" style={{ position: 'fixed', inset: 0, zIndex: 2147482000, display: 'grid', placeItems: 'center', background: '#F3F4F6' }}>
    <svg className="ay-load-svg" viewBox="-130 -130 260 260" width={132} height={132} aria-hidden="true" focusable="false">
      <circle className="disc" r="130" />
      <circle className="ring" r="55" />
      <path className="stem" d="M39.6 -39.6 75 -59.8 75 74.8 39.6 74.8Z" />
      <circle className="pupil" cx="7.9" cy="9.7" r="16.7" />
    </svg>
  </div>
);

export const ZcPhoneNav: React.FC<{
  lang: 'ar' | 'fr';
  onHome: () => void;
  onOrders: () => void;
  onAll: () => void;
  onNotifications?: () => void;
  showNotifications: boolean;
  notifications?: number;
  onUser?: () => void;
}> = ({ lang, onHome, onOrders, onAll, onNotifications, showNotifications, notifications, onUser }) => (
  <nav className="zc-phone-bar" style={{
    position: 'fixed', bottom: 0, insetInline: 0, zIndex: 45,
    display: 'none', alignItems: 'center', justifyContent: 'space-around',
    padding: '6px 8px calc(10px + env(safe-area-inset-bottom, 0px))',
    background: 'var(--zc-surface, rgba(255,255,255,.85))', backdropFilter: 'blur(14px) saturate(1.4)',
    borderTop: '1px solid var(--zc-sep)',
  }}>
    <button onClick={onHome} style={{ border: 'none', background: 'transparent', fontFamily: 'inherit', display: 'grid', placeItems: 'center', gap: 2, fontSize: 7.5, fontWeight: 800, color: 'var(--zc-muted)', padding: '4px 10px', borderRadius: 10 }}>
      <LayoutGrid size={16} />{lang === 'ar' ? 'المركز' : 'Centre'}
    </button>
    <button onClick={onOrders} style={{ border: 'none', background: 'transparent', fontFamily: 'inherit', display: 'grid', placeItems: 'center', gap: 2, fontSize: 7.5, fontWeight: 800, color: 'var(--zc-muted)', padding: '4px 10px', borderRadius: 10 }}>
      <Package size={16} />{lang === 'ar' ? 'الطلبيات' : 'Commandes'}
    </button>
    <button onClick={onAll} style={{ border: 'none', background: 'transparent', fontFamily: 'inherit', display: 'grid', placeItems: 'center', gap: 2, fontSize: 7.5, fontWeight: 800, color: 'var(--zc-muted)', padding: '4px 10px', borderRadius: 10 }}>
      <MoreVertical size={16} />{lang === 'ar' ? 'الكل' : 'Tout'}
    </button>
    {showNotifications ? (
      <button onClick={onNotifications} style={{ border: 'none', background: 'transparent', fontFamily: 'inherit', display: 'grid', placeItems: 'center', gap: 2, fontSize: 7.5, fontWeight: 800, color: 'var(--zc-muted)', padding: '4px 10px', borderRadius: 10, position: 'relative' }}>
        <Bell size={16} />{notifications ? <span style={{ position: 'absolute', top: 0, insetInlineEnd: 6, background: 'var(--zc-bad)', color: 'var(--zc-white)', fontSize: 7.5, fontWeight: 800, borderRadius: 8, padding: '1px 5px' }}>{notifications}</span> : null}{lang === 'ar' ? 'الجرس' : 'Alertes'}
      </button>
    ) : null}
    <button onClick={onUser} style={{ border: 'none', background: 'transparent', fontFamily: 'inherit', display: 'grid', placeItems: 'center', gap: 2, fontSize: 7.5, fontWeight: 800, color: 'var(--zc-muted)', padding: '4px 10px', borderRadius: 10 }}>
      <User size={16} />{lang === 'ar' ? 'حسابي' : 'Compte'}
    </button>
  </nav>
);

/* ═══ B03 — Sidebar Navigation (شجرة 12 مجموعة × الأقسام الحقيقية) ═══ */
export const ZcSidebar: React.FC<{
  open: boolean;
  onClose: () => void;
  groups: { key: string; labelAr: string; labelFr: string; sections: { section: string; label: string }[] }[];
  onNavigate: (groupKey: string, section: string) => void;
  lang: 'ar' | 'fr';
}> = ({ open, onClose, groups, onNavigate, lang }) => {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  return (
    <>
      <div
        onClick={onClose}
        style={{ position: 'fixed', inset: 0, background: 'rgba(18,24,38,.32)', zIndex: 70, display: open ? 'block' : 'none' }}
      />
      <aside
        style={{
          position: 'fixed', insetInlineStart: 0, top: 0, bottom: 0, width: 302, background: '#fff',
          boxShadow: '22px 0 60px rgba(18,24,38,.16)', zIndex: 80, overflow: 'auto', padding: 14,
          // علة 04/12 من الجذر (لقطة المالك «درج مزال عالق»): الإخفاء القديم translateX(105%)
          // افترض هندسة RTL دائماً — بالفرنسية (LTR) الدرج المسكّر يطيح داخل الشاشة
          // (from left:0 → يظهر 317→619px) والخلفية display:none فزر × لا يفعل شيئاً
          // = «لوحة جانبية عالقة مفتوحة». الإخفاء الآن واعٍ للاتجاه، وvisibility تُخفي
          // فعلياً حتى لو قُلب الاتجاه والدرج مسكّر (لا اجتياح ظاهر أثناء قلب اللغة).
          transform: open ? 'translateX(0)' : (lang === 'ar' ? 'translateX(105%)' : 'translateX(-105%)'),
          visibility: open ? 'visible' : 'hidden',
          transition: open
            ? 'transform .28s cubic-bezier(.4,0,.2,1), visibility 0s'
            : 'transform .28s cubic-bezier(.4,0,.2,1), visibility 0s .28s',
        }}
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 10, background: 'var(--zc-black)', color: 'var(--zc-yellow)', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 15 }}>Z</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 12 }}>{lang === 'ar' ? 'كل الشاشات' : 'Tous les écrans'}</div>
            <div style={{ fontSize: 9.5, color: 'var(--zc-muted)' }}>63 · G01–G08 + G-ZS</div>
          </div>
          <button onClick={onClose} aria-label="close" style={{ marginInlineStart: 'auto', color: 'var(--zc-muted)', display: 'grid', placeItems: 'center' }}><X size={15} /></button>
        </div>
        {groups.map((group) => (
          <div key={group.key} style={{ marginBottom: 6 }}>
            <button
              onClick={() => setOpenGroup(openGroup === group.key ? null : group.key)}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 9, padding: '8px 10px', borderRadius: 10, fontSize: 11.5, fontWeight: 800, background: openGroup === group.key ? 'var(--zc-blue-soft)' : 'transparent' }}
            >
              <span>{lang === 'ar' ? group.labelAr : group.labelFr}</span>
              <span style={{ marginInlineStart: 'auto', fontSize: 9, color: 'var(--zc-faint)', background: 'rgba(18,24,38,.05)', borderRadius: 7, padding: '2px 7px' }}>{group.sections.length}</span>
            </button>
            {openGroup === group.key ? (
              <div style={{ padding: '3px 0' }}>
                {group.sections.map((section) => (
                  <button
                    key={section.section}
                    onClick={() => onNavigate(group.key, section.section)}
                    style={{ display: 'flex', gap: 8, alignItems: 'center', width: '100%', textAlign: 'start', padding: '6px 16px', borderRadius: 9, fontSize: 11, color: 'var(--zc-muted)' }}
                  >
                    <span>{section.label || section.section}</span>
                    <code style={{ fontSize: 8.5, color: 'var(--zc-faint)', marginInlineStart: 'auto', direction: 'ltr' }}>{section.section}</code>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </aside>
    </>
  );
};

/* ═══ B04 — Page Header ═══ */
export const ZcPageHeader: React.FC<{
  eyebrow: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  source?: string;
}> = ({ eyebrow, title, description, actions, source }) => (
  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, margin: '14px 2px' }}>
    <div>
      <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: '.1em', color: 'var(--zc-blue)', display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--zc-blue)', display: 'inline-block' }} />
        {eyebrow}
        {source ? <span className="zc-src">{source}</span> : null}
      </div>
      <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-.03em', marginTop: 3 }}>{title}</h1>
      {description ? <div style={{ fontSize: 11.5, color: 'var(--zc-muted)', marginTop: 3 }}>{description}</div> : null}
    </div>
    {actions ? <div style={{ marginInlineStart: 'auto', display: 'flex', gap: 7, alignItems: 'center' }}>{actions}</div> : null}
  </div>
);

/* ═══ B05 — KPI Card (مصدر معلن + دلتا + sparkline) ═══ */
export const ZcKpi: React.FC<{
  label: string;
  value: string;
  unit?: string;
  source: string;
  delta?: { text: string; up: boolean };
  spark?: number[];
}> = ({ label, value, unit, source, delta, spark }) => (
  <div className="zc-card" style={{ padding: '13px 15px' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 700, color: 'var(--zc-muted)' }}>
      <span style={{ width: 8, height: 8, borderRadius: '50%', background: delta ? (delta.up ? 'var(--zc-ok)' : 'var(--zc-bad)') : 'var(--zc-blue)' }} />
      {label}
    </div>
    <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-.03em', margin: '5px 0 1px' }}>
      {value}{unit ? <small style={{ fontSize: 11, color: 'var(--zc-muted)', fontWeight: 700 }}> {unit}</small> : null}
    </div>
    {delta ? (
      <div style={{ fontSize: 10, fontWeight: 700, color: delta.up ? 'var(--zc-ok-ink)' : 'var(--zc-bad)' }}>{delta.text}</div>
    ) : null}
    {spark?.length ? (
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 20, marginTop: 7, opacity: .5 }}>
        {spark.map((v, i) => <i key={i} style={{ flex: 1, background: 'var(--zc-blue)', borderRadius: 2, minHeight: 2, height: Math.max(2, v) }} />)}
      </div>
    ) : null}
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
      <span className="zc-src">{source}</span>
    </div>
  </div>
);

/* ═══ B06 — Search & Filters ═══ */
export const ZcFilters: React.FC<{
  searchPlaceholder?: string;
  chips: { key: string; label: string }[];
  activeChip: string;
  onChip: (key: string) => void;
  onSearch?: (query: string) => void;
  source?: string;
}> = ({ searchPlaceholder, chips, activeChip, onChip, onSearch, source }) => (
  <div className="zc-card" style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '10px 12px', flexWrap: 'wrap' }}>
    {onSearch ? (
      <input
        placeholder={searchPlaceholder}
        onChange={(e) => onSearch(e.target.value)}
        style={{ background: 'rgba(255,255,255,.6)', border: '1px solid var(--zc-sep)', borderRadius: 10, padding: '6px 11px', fontSize: 11, minWidth: 180, outline: 'none' }}
      />
    ) : null}
    {chips.map((chip) => (
      <button
        key={chip.key}
        onClick={() => onChip(chip.key)}
        style={{
          borderRadius: 10, padding: '5px 12px', fontSize: 10.5, fontWeight: 700,
          background: activeChip === chip.key ? 'var(--zc-blue)' : 'rgba(255,255,255,.55)',
          border: `1px solid ${activeChip === chip.key ? 'var(--zc-blue)' : 'var(--zc-sep)'}`,
          color: activeChip === chip.key ? '#fff' : 'var(--zc-muted)',
        }}
      >
        {chip.label}
      </button>
    ))}
    {source ? <span className="zc-src" style={{ marginInlineStart: 'auto' }}>{source}</span> : null}
  </div>
);

/* ═══ B07 — Data Table (إجراءات صف من أفعال المورد الحقيقية) ═══ */
export type ZcRow = { id: string; cells: (string | React.ReactNode)[] };
export const ZcTable: React.FC<{
  columns: { key: string; label: string; sortable?: boolean; align?: 'start' | 'end' }[];
  state: ZcCallState;
  rows: ZcRow[];
  rowActions?: { action: string; title: string; icon: React.ReactNode; onRun: (id: string) => void }[];
  emptyText: string;
  errorRetry?: () => void;
  retryLabel?: string;
  footer?: React.ReactNode;
}> = ({ columns, state, rows, rowActions, emptyText, errorRetry, retryLabel, footer }) => (
  <div className="zc-card zc-tablewrap" style={{ overflow: 'hidden' }}>
    {state.phase === 'loading' ? (
      <div style={{ padding: 14 }}>
        <div className="zc-skel" style={{ height: 12, width: '30%', marginBottom: 10 }} />
        {[0, 1, 2, 3].map((i) => <div key={i} className="zc-skel" style={{ height: 40, marginBottom: 8 }} />)}
      </div>
    ) : state.phase === 'error' ? (
      <div style={{ margin: 12, borderRadius: 12, background: 'var(--zc-bad-soft)', border: '1px solid rgba(220,38,38,.25)', padding: '12px 14px', display: 'flex', gap: 10, alignItems: 'center', fontSize: 11.5 }}>
        <span style={{ fontSize: 14 }}>✕</span>
        <div><b style={{ color: 'var(--zc-bad)', direction: 'ltr', display: 'inline-block' }}>HTTP {state.http ?? '—'}</b> — {state.message}</div>
        {errorRetry ? <button className="zc-btn g sm" style={{ marginInlineStart: 'auto' }} onClick={errorRetry}>{retryLabel ?? '↻'}</button> : null}
      </div>
    ) : state.phase === 'empty' || !rows.length ? (
      <div style={{ padding: 30, textAlign: 'center', color: 'var(--zc-muted)', fontSize: 11.5 }}>
        <div style={{ fontSize: 22, marginBottom: 6, opacity: .6 }}>∅</div>
        {emptyText}
      </div>
    ) : (
      <>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} style={{ fontSize: 9.5, color: 'var(--zc-muted)', fontWeight: 800, textAlign: column.align ?? 'start', padding: '9px 12px', borderBottom: '1px solid var(--zc-sep)', whiteSpace: 'nowrap' }}>
                  {column.label}{column.sortable ? <span style={{ opacity: .5, fontSize: 8 }}> ↕</span> : null}
                </th>
              ))}
              {rowActions?.length ? <th style={{ textAlign: 'end', fontSize: 9.5, color: 'var(--zc-muted)', fontWeight: 800, padding: '9px 12px', borderBottom: '1px solid var(--zc-sep)' }} /> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(42,74,240,.04)' }} onMouseLeave={(e) => { e.currentTarget.style.background = '' }}>
                {row.cells.map((cell, index) => (
                  <td key={index} style={{ padding: '10px 12px', borderBottom: '1px solid var(--zc-sep)' }}>{cell}</td>
                ))}
                {rowActions?.length ? (
                  <td style={{ padding: '10px 12px', borderBottom: '1px solid var(--zc-sep)' }}>
                    <div style={{ display: 'flex', gap: 5, justifyContent: 'flex-end' }}>
                      {rowActions.map((action) => (
                        <button key={action.action} title={action.title} onClick={() => action.onRun(row.id)} style={{ width: 26, height: 26, borderRadius: 8, display: 'grid', placeItems: 'center', fontSize: 12, background: 'rgba(255,255,255,.6)', border: '1px solid var(--zc-sep)' }}>{action.icon}</button>
                      ))}
                    </div>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
        {footer}
      </>
    )}
  </div>
);

/* ═══ B08 — Forms (تحقق صادق من الأعلى) ═══ */
export const ZcField: React.FC<{
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}> = ({ label, required, error, hint, children }) => (
  <div style={{ marginBottom: 12 }}>
    <label style={{ display: 'flex', gap: 5, fontSize: 10.5, fontWeight: 800, marginBottom: 5 }}>
      {label}{required ? <em style={{ color: 'var(--zc-bad)', fontStyle: 'normal' }}>*</em> : null}
    </label>
    <div style={error ? { boxShadow: '0 0 0 3px var(--zc-bad-soft)', borderRadius: 10 } : undefined}>{children}</div>
    {error ? <div style={{ fontSize: 9.5, color: 'var(--zc-bad)', marginTop: 4, fontWeight: 700 }}>{error}</div> : hint ? <div style={{ fontSize: 9.5, color: 'var(--zc-faint)', marginTop: 4 }}>{hint}</div> : null}
  </div>
);

export const ZcInput: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }> = (props) => (
  <input
    {...props}
    style={{ width: '100%', border: `1px solid ${props.invalid ? 'var(--zc-bad)' : 'var(--zc-sep)'}`, background: '#fff', borderRadius: 10, padding: '9px 12px', fontSize: 12, outline: 'none', ...props.style }}
  />
);

/* ═══ B09 — Details Panel ═══ */
export const ZcDetails: React.FC<{ rows: { key: string; value: React.ReactNode }[]; columns?: 1 | 2 }> = ({ rows, columns = 2 }) => (
  <div style={{ display: 'grid', gridTemplateColumns: columns === 2 ? '1fr 1fr' : '1fr', columnGap: 18, padding: '4px 14px 10px' }}>
    {rows.map((row) => (
      <div key={row.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px dashed var(--zc-sep)', fontSize: 11.5 }}>
        <span style={{ color: 'var(--zc-muted)', fontSize: 10.5 }}>{row.key}</span>
        <span style={{ fontWeight: 700 }}>{row.value}</span>
      </div>
    ))}
  </div>
);

/* ═══ B10 — Modal System ═══ */
export const ZcModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  danger?: boolean;
  width?: 'sm' | 'md' | 'lg';
  body: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ open, onClose, title, danger, width = 'md', body, footer }) => (
  <div
    onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    style={{ position: 'fixed', inset: 0, background: 'rgba(18,24,38,.34)', backdropFilter: 'blur(3px)', display: open ? 'grid' : 'none', placeItems: 'center', zIndex: 90, padding: 20 }}
  >
    <div
      dir="rtl"
      style={{
        width: width === 'sm' ? 380 : width === 'lg' ? 760 : 560, maxWidth: '94vw', background: '#fff', borderRadius: 18,
        boxShadow: '0 30px 80px rgba(18,24,38,.30)', overflow: 'hidden', maxHeight: '88vh', display: 'flex', flexDirection: 'column',
        borderInlineStart: danger ? '4px solid var(--zc-bad)' : undefined,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 18px', borderBottom: '1px solid var(--zc-sep)' }}>
        <h3 style={{ fontSize: 14, fontWeight: 800 }}>{title}</h3>
        <button onClick={onClose} aria-label="close" style={{ marginInlineStart: 'auto', color: 'var(--zc-muted)', display: 'grid', placeItems: 'center' }}><X size={14} /></button>
      </div>
      <div style={{ padding: '16px 18px', overflow: 'auto' }}>{body}</div>
      {footer ? <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', padding: '12px 18px', borderTop: '1px solid var(--zc-sep)' }}>{footer}</div> : null}
    </div>
  </div>
);

/* ═══ B11 — Notifications ═══ */
export const ZcNotificationList: React.FC<{ items: { icon: string; text: string; meta: string }[]; title: string }> = ({ items, title }) => (
  <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 24px 60px rgba(18,24,38,.25)', overflow: 'hidden', width: 320 }}>
    <div style={{ padding: '11px 14px', fontWeight: 800, fontSize: 12, borderBottom: '1px solid var(--zc-sep)' }}>{title}</div>
    {items.map((item, index) => (
      <div key={index} style={{ display: 'flex', gap: 10, padding: '11px 14px', borderBottom: index === items.length - 1 ? 0 : '1px solid var(--zc-sep)', fontSize: 11 }}>
        <span style={{ width: 30, height: 30, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'var(--zc-blue-soft)', flex: '0 0 auto' }}>{item.icon}</span>
        <div>{item.text}<small style={{ color: 'var(--zc-muted)', fontSize: 9.5, display: 'block', marginTop: 2 }}>{item.meta}</small></div>
      </div>
    ))}
  </div>
);

/* ═══ B12 — Loading & Empty (منفصلان لاستعمالهما خارج الجداول) ═══ */
export const ZcSkeleton: React.FC<{ h: number; w?: string; style?: React.CSSProperties }> = ({ h, w, style }) => (
  <div className="zc-skel" style={{ height: h, width: w, ...style }} />
);
export const ZcEmpty: React.FC<{ icon?: React.ReactNode; text: string }> = ({ icon = '∅', text }) => (
  <div style={{ padding: 30, textAlign: 'center', color: 'var(--zc-muted)', fontSize: 11.5 }}>
    <div style={{ fontSize: 22, marginBottom: 6, opacity: .6 }}>{icon}</div>
    {text}
  </div>
);

/* ═══ B13 — Error State (مستقل) ═══ */
export const ZcError: React.FC<{ http?: number; message: string; onRetry?: () => void; retryLabel?: string }> = ({ http, message, onRetry, retryLabel }) => (
  <div style={{ borderRadius: 12, background: 'var(--zc-bad-soft)', border: '1px solid rgba(220,38,38,.25)', padding: '12px 14px', display: 'flex', gap: 10, alignItems: 'center', fontSize: 11.5 }}>
    <span style={{ fontSize: 14 }}>✕</span>
    <div><b style={{ color: 'var(--zc-bad)', direction: 'ltr', display: 'inline-block' }}>HTTP {http ?? '—'}</b> — {message}</div>
    {onRetry ? <button className="zc-btn g sm" style={{ marginInlineStart: 'auto' }} onClick={onRetry}>{retryLabel ?? '↻'}</button> : null}
  </div>
);

/* ═══ B14 — Permission State ═══ */
export const ZcPermissionGate: React.FC<{ permission: string; text?: string }> = ({ permission, text }) => (
  <div style={{ borderRadius: 12, background: 'rgba(18,24,38,.04)', border: '1px dashed rgba(18,24,38,.2)', padding: 16, textAlign: 'center', fontSize: 11.5, color: 'var(--zc-muted)' }}>
    <div style={{ opacity: .5, marginBottom: 6 }}><Lock size={20} /></div>
    {text ?? 'هذا الإجراء يتطلب'} <b style={{ color: 'var(--zc-ink)' }}>{permission}</b> — صلاحيتك لا تشمله؛ الخيار مخفي لديك والحارس يمنعه في الخلف.
  </div>
);

/* ═══ عقد 420ms: hook للانتقال skeleton → محتوى ═══ */
export function useHonestState<T>(loader: () => Promise<T>, deps: unknown[]): { state: ZcCallState; data: T | null; reload: () => void } {
  const [state, setState] = useState<ZcCallState>({ phase: 'loading' });
  const [data, setData] = useState<T | null>(null);
  const [tick, setTick] = useState(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  useEffect(() => {
    let alive = true;
    const started = Date.now();
    setState({ phase: 'loading' });
    loaderRef.current()
      .then((result) => {
        if (!alive) return;
        const wait = Math.max(0, 420 - (Date.now() - started));
        window.setTimeout(() => {
          if (!alive) return;
          setData(result);
          setState({ phase: 'ready' });
        }, wait);
      })
      .catch((reason: unknown) => {
        if (!alive) return;
        const http = typeof (reason as { status?: number })?.status === 'number' ? (reason as { status: number }).status : undefined;
        setState({ phase: 'error', http, message: http ? undefined : String(reason) });
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { state, data, reload: () => setTick((t) => t + 1) };
}

/* ═══ Toast (B11 companion) ═══ */
export const ZcToast: React.FC<{ message: string }> = ({ message }) => {
  const [visible, setVisible] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (!message) { first.current = true; return; }
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 1700);
    return () => window.clearTimeout(timer);
  }, [message]);
  if (!message) return null;
  return (
    <div className="zc-toast" style={{
      position: 'fixed', bottom: 16, insetInlineStart: '50%', transform: visible ? 'translate(50%,0)' : 'translate(50%,14px)',
      background: 'var(--zc-black)', color: '#fff', borderRadius: 12, padding: '9px 16px', fontSize: 11, fontWeight: 700,
      opacity: visible ? 1 : 0, transition: '.25s', zIndex: 99, pointerEvents: 'none',
    }}>{message}</div>
  );
};
