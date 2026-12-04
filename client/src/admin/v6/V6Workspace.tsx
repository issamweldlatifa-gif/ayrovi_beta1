/* ════════════════════════════════════════════════════════════════════════════════
 * V6Workspace — الشل الوحيد للكونسول (الاستبدال الكامل — توجيه المالك 03/12
 * «Shell قديم يحذف ويعوض كله بل جديد» بعد اعتماده «انا اعتمدها موافق»).
 *
 * · الملاحة من حقيقة السيرفر المفلترة بالدور (/back-office/navigation عبر الجلسة).
 * · كل قسم يُعرض إما: مركز القيادة v6 (dashboard) — أو محرك الشاشة العام v6
 *   (أسطح framework) — أو **الشاشة الحقيقية المخصصة مدمجة داخل إطار v6** عبر
 *   renderSection (نفس عقد ctx السابق — صفر تغيير في منطق أي شاشة).
 * · الإشعارات الحقيقية + أمان الحساب (2FA) + الخروج مستضافة في الهيدر v6.
 * · روابط العمق ?section=&request=&focus= يعملها BackOfficeSession (كما كانت).
 * صفر route/endpoint جديد — نفس endpoints وصلاحيات الكونسول الحية.
 * ════════════════════════════════════════════════════════════════════════════════ */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Info, Lock, LogOut, RefreshCw, Search, ShieldCheck } from '../../components/QatafoIcons';
import { adminApi } from '../api';
import type { BackOfficeRenderContext } from '../back-office/BackOfficeSession';
import { useBackOfficeSession } from '../back-office/BackOfficeSession';
import { AccountSecurity } from '../back-office/AccountSecurity';
import { labels, formatDate } from '../back-office/resource-ui';
import { notificationTarget } from '../back-office/notificationTarget';
import type { BackOfficeNavItem, ResourceDescriptor } from '../back-office/framework';
import { ZC_CSS, ZcShell, ZcTopNav, ZcPhoneNav, ZcSidebar, ZcToast, ZcEmpty, ZcPageHeader, ZcTable, type ZcCallState, type ZcRow } from './tiles';
import { ZcV6ResourceScreen } from './ZcV6ResourceScreen';

type Row = Record<string, unknown>;

const pick = (row: Row, keys: string[]): string => {
  for (const k of keys) {
    const v = row[k];
    if (v !== undefined && v !== null && String(v).trim()) return String(v);
  }
  return '';
};

const pairsOf = (payload: Row): [string, string][] => {
  const data = payload.data;
  const out: [string, string][] = [];
  const push = (src: Row) => {
    for (const [k, v] of Object.entries(src)) {
      if (['rows', 'items', 'orders', 'summary', 'user', 'lines'].includes(k)) continue;
      if (['number', 'string', 'boolean'].includes(typeof v)) out.push([k, String(v)]);
    }
  };
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const inner = data as Row;
    if (inner.summary && typeof inner.summary === 'object') push(inner.summary as Row);
    push(inner);
  }
  return out.slice(0, 6);
};

const GROUP_LABELS: Record<string, [string, string]> = {
  'Command Center': ['القيادة', 'Command Center'],
  Commerce: ['التجارة', 'Commerce'],
  Finance: ['المالية', 'Finance'],
  Catalogue: ['الكتالوغ', 'Catalogue'],
  Inventory: ['المخزون', 'Inventory'],
  Purchasing: ['المشتريات', 'Purchasing'],
  'Logistics & Shipping': ['اللوجستيك', 'Logistics'],
  'CRM & Customer Care': ['العملاء والدعم', 'CRM & Care'],
  'Discovery & Sourcing': ['الاكتشاف والتوريد', 'Discovery & Sourcing'],
  'Content & Social Commerce': ['المحتوى والاجتماعي', 'Content & Social'],
  'Analytics & Intelligence': ['التحليلات', 'Analytics'],
  'Platform Operations': ['عمليات المنصة', 'Platform Ops'],
};

/* ── مركز القيادة (الشاشة 1 المعتمدة — حية من نفس endpoints) ── */
const CommandCenterHome: React.FC<{ lang: 'ar' | 'fr'; navigate: (s: string) => void; can: (p: string) => boolean }> = ({ lang, navigate, can }) => {
  const t = (ar: string, fr: string) => (lang === 'ar' ? ar : fr);
  const [dash, setDash] = useState<{ status: number; payload: Row } | null>(null);
  const [dashErr, setDashErr] = useState<{ http?: number; message: string } | null>(null);
  const [orders, setOrders] = useState<Row[] | null>(null);
  const [ordersErr, setOrdersErr] = useState<{ http?: number; message: string } | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    adminApi<Row>('/dashboard')
      .then((payload) => { if (alive) { setDash({ status: 200, payload }); setDashErr(null); } })
      .catch((reason: unknown) => {
        if (!alive) return;
        const http = (reason as { status?: number })?.status;
        setDashErr({ http, message: http === 403 ? t('الحرس الحقيقي يمنع اللوحة لحسابك', 'guard réel — dashboard refusé') : t('اللوحة غير متاحة', 'dashboard indisponible') });
      });
    adminApi<{ data?: Row[] }>('/orders?page=1&pageSize=6')
      .then((result) => { if (alive) { setOrders(result.data ?? []); setOrdersErr(null); } })
      .catch((reason: unknown) => {
        if (!alive) return;
        const http = (reason as { status?: number })?.status;
        setOrders([]); setOrdersErr({ http, message: http === 403 ? t('الحرس الحقيقي يمنع الطلبيات لحسابك', 'guard réel — commandes refusées') : t('الطلبيات غير متاحة', 'commandes indisponibles') });
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, lang]);

  const kpis = dash ? pairsOf(dash.payload) : [];

  return (
    <div style={{ padding: '0 2px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, margin: '14px 2px' }}>
        <div>
          <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: '.1em', color: 'var(--zc-blue)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--zc-blue)' }} />
            {t('القيادة · COMMAND CENTER', 'PILOTAGE · COMMAND CENTER')} <span className="zc-src">/api/admin/dashboard</span>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-.03em', marginTop: 3 }}>{t('مركز القيادة', 'Centre de pilotage')}</h1>
          <div style={{ fontSize: 11.5, color: 'var(--zc-muted)', marginTop: 3 }}>{t('كل رقم من الendpoints الحية — لا افتراض.', 'Chaque chiffre depuis les endpoints réels — sans supposition.')}</div>
        </div>
        <div style={{ marginInlineStart: 'auto', display: 'flex', gap: 7 }}>
          <button className="zc-btn g sm" aria-label="refresh" onClick={() => { setTick((x) => x + 1); }}><RefreshCw size={13} /></button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 272px', gap: 14, alignItems: 'start' }}>
        <main>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 12 }}>
            {dashErr ? (
              <div className="zc-card" style={{ gridColumn: '1 / -1', margin: 0, borderRadius: 12, background: 'var(--zc-bad-soft)', border: '1px solid rgba(220,38,38,.25)', padding: '12px 14px', fontSize: 11.5 }}>
                ✕ <b style={{ color: 'var(--zc-bad)', direction: 'ltr', display: 'inline-block' }}>HTTP {dashErr.http ?? '—'}</b> — {dashErr.message}
                <button className="zc-btn g sm" style={{ marginInlineStart: 'auto' }} onClick={() => setTick((x) => x + 1)}>{t('إعادة المحاولة', 'Réessayer')}</button>
              </div>
            ) : !dash ? [0, 1, 2, 3].map((i) => (
              <div key={i} className="zc-card" style={{ padding: '13px 15px' }}>
                <div className="zc-skel" style={{ height: 12, width: '55%', marginBottom: 10 }} />
                <div className="zc-skel" style={{ height: 28, width: '70%', marginBottom: 8 }} />
                <div className="zc-skel" style={{ height: 9, width: '40%' }} />
              </div>
            )) : kpis.length ? kpis.slice(0, 4).map(([k, v]) => (
              <div key={k} className="zc-card" style={{ padding: '13px 15px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--zc-muted)' }}>{k}</div>
                <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.03em', margin: '5px 0 1px', direction: 'ltr', textAlign: 'start' }}>{v}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}><span className="zc-src">/dashboard</span></div>
              </div>
            )) : (
              <div className="zc-card" style={{ gridColumn: '1 / -1' }}><ZcEmpty text={t('اللوحة لم تعدّ شيئاً بعد — فارغة صادقة.', 'Dashboard encore muet — vide honnête.')} /></div>
            )}
          </div>

          <div className="zc-card" style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '10px 12px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11.5, fontWeight: 800 }}>{t('آخر الطلبيات', 'Dernières commandes')}</span>
            <span className="zc-src" style={{ marginInlineStart: 'auto' }}>/api/admin/orders · list</span>
            {can('commerce:read') ? <button className="zc-btn p sm" onClick={() => navigate('orders')}>{t('فتح شاشة الطلبيات', 'Ouvrir Commandes')} ↗</button> : null}
          </div>
          <div style={{ height: 10 }} />
          <ZcTable
            columns={[
              { key: 'ref', label: t('المرجع', 'Référence') },
              { key: 'client', label: t('العميل', 'Client') },
              { key: 'gov', label: t('الولاية', 'Gouvernorat') },
              { key: 'pay', label: t('الدفع', 'Paiement') },
              { key: 'total', label: t('الإجمالي', 'Total'), align: 'end' },
              { key: 'date', label: t('التاريخ', 'Date') },
              { key: 'status', label: t('الحالة', 'Statut') },
            ]}
            state={ordersErr
              ? { phase: 'error', http: ordersErr.http, message: ordersErr.message }
              : !orders ? { phase: 'loading' } : orders.length === 0 ? { phase: 'empty' } : { phase: 'ready' }}
            rows={(orders ?? []).map((row, i) => {
              const status = pick(row, ['status', 'state']);
              const payment = pick(row, ['payment_status']);
              const stTone = /REFUS|CANCEL/i.test(status) ? 'dg' : /PEND|ATTENTE/i.test(status) ? 'pr' : 'nt';
              const payTone = /PAID|PAYE/i.test(payment) ? 'ok' : 'nt';
              return {
                id: String(row.id ?? i),
                cells: [
                  <span key="ref" style={{ color: 'var(--zc-blue)', fontWeight: 800, direction: 'ltr', display: 'inline-block' }}>{pick(row, ['order_number', 'reference', 'number', 'id']) || `#${i + 1}`}</span>,
                  pick(row, ['customer_name', 'client', 'customer']) || '—',
                  pick(row, ['governorate']) || '—',
                  payment ? <span key="pay" className={`zc-st ${payTone}`}>{payment}</span> : '—',
                  <b key="total" style={{ direction: 'ltr', display: 'inline-block' }}>{pick(row, ['total_tnd', 'total', 'grand_total']) || '—'}</b>,
                  <span key="date" style={{ color: 'var(--zc-muted)', direction: 'ltr' }}>{pick(row, ['created_at', 'createdAt', 'date']).slice(0, 16).replace('T', ' ')}</span>,
                  <span key="st" className={`zc-st ${stTone}`}>{status || '—'}</span>,
                ],
              } as ZcRow;
            })}
            emptyText={t('لا طلبية — فارغة صادقة.', 'Aucune commande — vide honnête.')}
            errorRetry={() => setTick((x) => x + 1)}
            retryLabel={t('إعادة المحاولة', 'Réessayer')}
          />
        </main>

        <aside style={{ display: 'grid', gap: 11, position: 'sticky', top: 70 }}>
          <div className="zc-card" style={{ padding: '11px 13px' }}>
            <div style={{ fontSize: 11, fontWeight: 800, marginBottom: 7 }}>{t('حالات صادقة', 'États honnêtes')}</div>
            <div style={{ fontSize: 10, color: 'var(--zc-muted)', display: 'grid', gap: 5 }}>
              <div>◌ {t('سكيليتون — عقد 420ms', 'skeleton — contrat 420ms')}</div>
              <div>∅ {t('فارغ — لا شيء مخترع', 'vide — rien d’inventé')}</div>
              <div>✕ {t('خطأ برقم HTTP', 'erreur avec code HTTP')}</div>
              <div>✓ {t('نجاح — بيانات حية', 'succès — live')}</div>
            </div>
          </div>
          <div className="zc-card" style={{ padding: '11px 13px', borderStyle: 'dashed', background: 'rgba(255,255,255,.46)' }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--zc-blue)' }}>{t('Z Sourcing — قراءة فقط', 'Z Sourcing — lecture seule')}</div>
            <div style={{ fontSize: 9.5, color: 'var(--zc-muted)', marginTop: 3, lineHeight: 1.7 }}>{t('المحرك مستقل بحدوده المحفوظة.', 'Moteur autonome, limites préservées.')}</div>
          </div>
        </aside>
      </div>
    </div>
  );
};

/* ══════════════════════════ الشل الوحيد v6 ══════════════════════════ */
export const V6Workspace: React.FC<{
  /** مُوجّه الشاشات الحقيقية (سجل الأقسام من AdminApp) — يُستضاف داخل إطار v6. */
  renderSection: (ctx: BackOfficeRenderContext) => React.ReactNode;
}> = ({ renderSection }) => {
  const session = useBackOfficeSession();
  const { identity, onLogout, ctx, lang, setLang, employee, store } = session;
  const { navigation, resources, descriptorFor, loading, error, retry } = store;
  const t = (ar: string, fr: string) => (lang === 'ar' ? ar : fr);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdSel, setCmdSel] = useState(0);
  const [toastMsg, setToastMsg] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);
  // جرس الإشعارات v6 — نفس endpoints الكونسول (/api/admin/notifications) بلاستضافة ماركب:
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const [notifRows, setNotifRows] = useState<Row[]>([]);
  const bellAllowed = ctx.can('commerce:read');

  const toast = useCallback((m: string) => setToastMsg(m), []);

  const loadNotifs = useCallback(() => {
    if (!bellAllowed) return;
    adminApi<{ data?: Row[]; unread?: number }>('/notifications?limit=20')
      .then((r) => { setNotifRows(r.data ?? []); setNotifCount(Number(r.unread) || 0); })
      .catch(() => { /* مثل الجرس القديم: الإشعار لا يعطّل الشاشة أبداً */ });
  }, [bellAllowed]);
  useEffect(() => { loadNotifs(); const timer = setInterval(loadNotifs, 30000); return () => clearInterval(timer); }, [loadNotifs]);
  const openNotif = async (item: Row) => {
    try { await adminApi<{ unread?: number }>(`/notifications/${String(item.id)}/read`, { method: 'POST' }); } catch { /* */ }
    setNotifOpen(false);
    loadNotifs();
    const target = notificationTarget(String(item.action_url || ''), window.location.origin);
    if (target) ctx.navigate(target.section, target.request, target.focus);
  };
  const markAllNotifs = async () => {
    try { await adminApi('/notifications/read-all', { method: 'POST' }); } catch { /* */ }
    loadNotifs();
  };

  const groups = useMemo(() => navigation?.groups ?? [], [navigation]);
  const allItems = useMemo(() => groups.flatMap((g) => g.items.map((item) => ({ ...item, group: g.label }))), [groups]);
  const totalCount = allItems.length || navigation?.counts?.visible || 63;

  const active = ctx.section;
  const descriptor: ResourceDescriptor | undefined = descriptorFor(active);
  const activeItem: BackOfficeNavItem | undefined = allItems.find((x) => x.section === active);
  const groupLabelOf = (sectionId: string): string => {
    const g = groups.find((grp) => grp.items.some((i) => i.section === sectionId));
    return g ? GROUP_LABELS[g.label]?.[lang === 'ar' ? 0 : 1] ?? g.label : '';
  };

  /* لوحة الأوامر Ctrl+K — على الأقسام المسموحة لهذا الدور فقط (حقيقة السيرفر) */
  const filteredCmd = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    return q ? allItems.filter((x) => x.label.toLowerCase().includes(q) || x.section.toLowerCase().includes(q)) : allItems;
  }, [allItems, cmdQuery]);
  useEffect(() => { setCmdSel(0); }, [cmdQuery]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmdOpen((v) => !v); return; }
      if (e.key === 'Escape') { setCmdOpen(false); setSidebarOpen(false); setProfileOpen(false); return; }
      if (cmdOpen) {
        if (e.key === 'ArrowDown') { e.preventDefault(); setCmdSel((s) => Math.min(s + 1, filteredCmd.length - 1)); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); setCmdSel((s) => Math.max(s - 1, 0)); return; }
        if (e.key === 'Enter') {
          e.preventDefault();
          const item = filteredCmd[cmdSel];
          if (item) { setCmdOpen(false); ctx.navigate(item.section); toast(`→ ${item.label}`); }
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cmdOpen, cmdSel, filteredCmd.length, ctx.navigate]);

  /* موجّه القسم: مركز القيادة v6 → محرك v6 (أسطح framework) → الشاشة الحقيقية المدمجة.
     الشاشات المدمجة تُستضاف خارج نطاق .zc-root (الreset العام) وبنفس حاويات CSS التي
     بُنيت عليها (.bo-shell .admin-workspace .admin-main) — فتبدو كما كانت حرفياً. */
  let v6Body: React.ReactNode = null;
  let hostedNode: React.ReactNode = null;
  if (active === 'dashboard') {
    v6Body = <CommandCenterHome lang={lang} navigate={ctx.navigate} can={ctx.can} />;
  } else if (descriptor?.surface === 'framework') {
    v6Body = <ZcV6ResourceScreen key={descriptor.key} descriptor={descriptor} lang={lang} />;
  } else {
    const page = renderSection(ctx);
    if (page) hostedNode = page;
    else v6Body = (
      <div style={{ padding: '0 2px' }}>
        <ZcPageHeader eyebrow={active} title={activeItem?.label ?? active} description={activeItem?.description} source={active} actions={null} />
        <div className="zc-card" style={{ padding: 16 }}><ZcEmpty icon={<Info size={18} />} text={t('هذا القسم غير معروف للجلسة — رجعنا لمركز القيادة.', 'Section inconnue de la session — retour au centre de pilotage.')} /></div>
      </div>
    );
  }
  const activeGroupLabel = groups.find((grp) => grp.items.some((i) => i.section === active))?.label ?? null;

  const topTabs = groups.slice(0, 9).map((g) => ({ key: g.label, labelAr: GROUP_LABELS[g.label]?.[0] ?? g.label, labelFr: GROUP_LABELS[g.label]?.[1] ?? g.label }));

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <style>{ZC_CSS}</style>
      <div style={{
        minHeight: '100vh', background: 'var(--zc-canvas)',
        backgroundImage: 'radial-gradient(900px 520px at 4% 8%, rgba(150,170,235,.55), transparent 62%),radial-gradient(800px 520px at 100% 0%, rgba(240,238,170,.55), transparent 60%),radial-gradient(900px 560px at 92% 100%, rgba(205,232,190,.55), transparent 60%)',
      }}>
        {/* نطاق الشل v6 فقط (reset وأدواته) — الشاشات المدمجة أشباه خارج هذا النطاق عمداً */}
        <div className="zc-root" style={{ display: 'contents' }}>
          <div style={{ maxWidth: 1480, margin: '0 auto', padding: '12px 18px 40px' }}>
            <ZcShell
              lang={lang}
              onLang={() => {
                // قلب الاتجاه يقلب مواضع كل اللوحات — أي تبديل لغة يقفل اللوحات المفتوحة
                // (نظافة استخدام). علة «الدرج العالق بالفرنسية» نفسها كانت في هندسة الإخفاء
                // داخل ZcSidebar (translateX واحد افترض RTL) — أُصلحت هناك من الجذر 04/12.
                setSidebarOpen(false); setCmdOpen(false); setProfileOpen(false); setNotifOpen(false);
                setLang(lang === 'ar' ? 'fr' : 'ar');
              }}
              onOpenAll={() => setSidebarOpen(true)}
              onCommand={() => setCmdOpen(true)}
              showNotifications={bellAllowed}
              notifications={notifCount}
              onNotifications={() => { setNotifOpen((v) => !v); loadNotifs(); }}
              onUser={() => setProfileOpen((v) => !v)}
              user={{ name: identity.name || 'ZAYROVI Admin', roleLabel: labels[identity.role] || identity.role }}
            >
              <ZcTopNav
                lang={lang}
                active={activeGroupLabel}
                tabs={groups.slice(0, 9).map((g) => ({ key: g.label, labelAr: GROUP_LABELS[g.label]?.[0] ?? g.label, labelFr: GROUP_LABELS[g.label]?.[1] ?? g.label }))}
                allCount={totalCount}
                onAll={() => setSidebarOpen(true)}
                onSelect={(groupLabel) => {
                  const items = groups.find((g) => g.label === groupLabel)?.items ?? [];
                  if (items.length) { ctx.navigate(items[0].section); toast(`→ ${groupLabel}`); }
                }}
              />
              {v6Body}
            </ZcShell>

            {/* الشريط السفلي الهاتفي (نموذج 72 المعتمد) — يظهر فقط ≤700px؛ نفس فعاليات الشل */}
            <ZcPhoneNav
              lang={lang}
              onHome={() => ctx.navigate('dashboard')}
              onOrders={() => { ctx.navigate('orders'); toast('→ الطلبيات'); }}
              onAll={() => setSidebarOpen(true)}
              onNotifications={() => { setNotifOpen((v) => !v); loadNotifs(); }}
              showNotifications={bellAllowed}
              notifications={notifCount}
              onUser={() => setProfileOpen((v) => !v)}
            />
          </div>

          {/* لوحات الشل v6 الثابتة (داخل النطاق) — الشاشات المدمجة تُضاف بعد إغلاق النطاق */}

      <ZcSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        lang={lang}
        groups={groups.map((g) => ({ key: g.label, labelAr: GROUP_LABELS[g.label]?.[0] ?? g.label, labelFr: GROUP_LABELS[g.label]?.[1] ?? g.label, sections: g.items.map((i) => ({ section: i.section, label: i.label })) }))}
        onNavigate={(_gk, section) => { setSidebarOpen(false); ctx.navigate(section); toast(`→ ${section}`); }}
      />

      {loading && !navigation ? (
        <div style={{ position: 'fixed', bottom: 16, insetInlineStart: 16, zIndex: 60 }} className="zc-card" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          <div className="zc-skel" style={{ height: 10, width: 180 }} />
        </div>
      ) : null}
      {error ? (
        <div style={{ position: 'fixed', bottom: 16, insetInlineStart: 16, zIndex: 60 }} className="zc-card" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          <div style={{ fontSize: 11, color: 'var(--zc-bad)', fontWeight: 800 }}>✕ {t('الملاحة غير متاحة', 'Navigation indisponible')}</div>
          <button className="zc-btn g sm" style={{ marginTop: 6 }} onClick={() => retry()}>{t('إعادة المحاولة', 'Réessayer')}</button>
        </div>
      ) : null}

      {profileOpen ? (
        <>
          <div onClick={() => setProfileOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 90 }} />
          <div dir={lang === 'ar' ? 'rtl' : 'ltr'} style={{ position: 'fixed', top: 62, insetInlineEnd: 18, zIndex: 95, width: 290, background: '#fff', borderRadius: 16, boxShadow: '0 24px 60px rgba(18,24,38,.28)', padding: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 12.5 }}>{identity.name}</div>
            <div style={{ fontSize: 10.5, color: 'var(--zc-muted)', marginTop: 2, direction: 'ltr', textAlign: 'start' }}>{identity.email}</div>
            <div style={{ fontSize: 10, color: 'var(--zc-muted)', marginTop: 6, borderTop: '1px solid var(--zc-sep)', paddingTop: 8 }}>
              {employee
                ? <>{employee.label ?? '—'} · <code>{employee.code}</code>{employee.branch ? ` · ${employee.branch}` : ''}</>
                : t('لا توجد بطاقة موظف مربوطة بهذا الحساب', 'Aucune fiche employée rattachée à ce compte')}
            </div>
            <button className="zc-btn g sm" style={{ width: '100%', marginTop: 10, justifyContent: 'center' }} data-testid="bo-account-security" onClick={() => { setProfileOpen(false); setSecurityOpen(true); }}>
              <Lock size={13} /> {t('أمان الحساب (2FA)', 'Sécurité du compte (2FA)')}
            </button>
            {String(identity.role || '').toUpperCase() === 'SUPER_ADMIN' ? (
              <button className="zc-btn g sm" style={{ width: '100%', marginTop: 6, justifyContent: 'center', background: 'var(--zc-blue-soft)', color: 'var(--zc-blue)' }} data-testid="bo-superadmin-control" onClick={() => { setProfileOpen(false); ctx.navigate('superadmin'); }}>
                <ShieldCheck size={13} /> {t('غرفة التحكم — حوكمة المنصة', 'Central Administration')}
              </button>
            ) : null}
            <button className="zc-btn sm" style={{ width: '100%', marginTop: 6, justifyContent: 'center', background: 'var(--zc-bad-soft)', color: 'var(--zc-bad)' }} onClick={onLogout}>
              <LogOut size={13} /> {t('خروج', 'Se déconnecter')}
            </button>
          </div>
        </>
      ) : null}
      <AccountSecurity open={securityOpen} onClose={() => setSecurityOpen(false)} />

      {notifOpen ? (
        <>
          <div onClick={() => setNotifOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 90 }} />
          <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="zc-card" style={{ position: 'fixed', top: 62, insetInlineEnd: 18, zIndex: 95, width: 340, background: '#fff', borderRadius: 16, boxShadow: '0 24px 60px rgba(18,24,38,.28)', padding: 12, maxHeight: '70vh', overflow: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <b style={{ fontSize: 12 }}>{t('الإشعارات', 'Notifications')}</b>
              {notifCount > 0 ? <button className="zc-btn g sm" style={{ marginInlineStart: 'auto' }} onClick={() => void markAllNotifs()}>{t('علّم الكل مقروء', 'Tout marquer lu')}</button> : null}
            </div>
            {notifRows.length === 0 ? <ZcEmpty text={t('لا إشعار.', 'Aucune notification.')} /> : notifRows.map((item, i) => (
              <button key={String(item.id ?? i)} onClick={() => void openNotif(item)} style={{ display: 'block', width: '100%', textAlign: 'start', padding: '8px 10px', borderRadius: 10, background: item.read_at ? 'transparent' : 'var(--zc-blue-soft)', marginBottom: 6, fontSize: 11.5 }}>
                <b style={{ display: 'block' }}>{String(item.title ?? '')}</b>
                <span style={{ color: 'var(--zc-muted)', display: 'block', marginTop: 2 }}>{String(item.message ?? '')}</span>
                <time style={{ fontSize: 9, color: 'var(--zc-faint)', direction: 'ltr', display: 'inline-block', marginTop: 2 }}>{formatDate(item.created_at, true)}</time>
              </button>
            ))}
          </div>
        </>
      ) : null}

      {cmdOpen ? (
        <div onMouseDown={(e) => { if (e.target === e.currentTarget) setCmdOpen(false); }} style={{ position: 'fixed', inset: 0, background: 'rgba(18,24,38,.34)', backdropFilter: 'blur(3px)', display: 'grid', placeItems: 'center', zIndex: 95, padding: 20 }}>
          <div dir={lang === 'ar' ? 'rtl' : 'ltr'} style={{ width: 'min(640px,94vw)', background: '#fff', borderRadius: 18, boxShadow: '0 30px 80px rgba(18,24,38,.30)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderBottom: '1px solid var(--zc-sep)' }}>
              <Search size={14} />
              <input autoFocus value={cmdQuery} onChange={(e) => setCmdQuery(e.target.value)} placeholder={t('قلّب في الشاشات والأوامر…', 'Rechercher écrans…')} style={{ flex: 1, border: 0, outline: 0, fontSize: 13.5, background: 'none' }} />
              <kbd>Esc</kbd>
            </div>
            <div style={{ maxHeight: 330, overflow: 'auto', padding: 6 }}>
              {filteredCmd.length ? filteredCmd.slice(0, 40).map((item, i) => (
                <button
                  key={`${item.section}-${i}`}
                  onMouseEnter={() => setCmdSel(i)}
                  onClick={() => { setCmdOpen(false); ctx.navigate(item.section); toast(`→ ${item.label}`); }}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'start', padding: '8px 10px', borderRadius: 10, fontSize: 12, background: i === cmdSel ? 'var(--zc-blue-soft)' : 'transparent', color: i === cmdSel ? 'var(--zc-blue)' : 'var(--zc-ink)' }}
                >
                  <span>▸</span>{item.label}
                  <code style={{ marginInlineStart: 'auto', fontSize: 9, color: 'var(--zc-faint)', direction: 'ltr' }}>{groupLabelOf(item.section) || item.group} · {item.section}</code>
                </button>
              )) : <ZcEmpty text={t('لا نتائج', 'Aucun résultat')} />}
            </div>
            <div style={{ display: 'flex', gap: 14, padding: '9px 14px', borderTop: '1px solid var(--zc-sep)', fontSize: 9.5, color: 'var(--zc-muted)' }}>
              <span><kbd>↑↓</kbd> {t('تنقّل', 'Naviguer')}</span><span><kbd>↵</kbd> {t('تنفيذ', 'Exécuter')}</span><span><kbd>Esc</kbd> {t('إغلاق', 'Fermer')}</span>
            </div>
          </div>
        </div>
      ) : null}

          <ZcToast message={toastMsg} />
        </div>

        {/* استضافة الشاشات الحقيقية: خارج نطاق reset v6، بنفس حاويات CSS القديمة */}
        {hostedNode ? (
          <div className="zc-host bo-shell bo-unified is-compact" data-host="v6">
            <div className="admin-workspace" style={{ marginInlineStart: 0 }}>
              <main className="admin-main">{hostedNode}</main>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default V6Workspace;
