/* ════════════════════════════════════════════════════════════════════════════════
 * V6Workspace — مساحة العمل v6 الكاملة (Phase 3 · كل المجموعات)
 *
 * الغلاف من القالب الأم المعتمد؛ الملاحة من **حقيقة السيرفر** المفلترة بالدور
 * (/back-office/navigation — نفس endpoint الكونسول الحالية)؛ كل قسم يُعرض إما:
 *   · مركز القيادة (dashboard) — من /api/admin/dashboard + /orders الحية؛
 *   · محرك الشاشة العام v6 (ZcV6ResourceScreen) من إعلان المورد — لكل الأقسام
 *     ذات prefix حي (G02..G08 + G-ZS + G03…)؛
 *   · لوحة صادقة للأسطح المخصصة الكاملة (ويزارد/استوديو) مع فتح الشاشة الحية.
 * صفر endpoint جديد · صفر مساس بالجلسة · الخروج يعيد الشل الحالي حرفياً.
 * ════════════════════════════════════════════════════════════════════════════════ */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../api';
import type { BackOfficeNavigation, BackOfficeNavItem, ResourceDescriptor } from '../back-office/framework';
import { ZC_CSS, ZcShell, ZcTopNav, ZcSidebar, ZcToast, ZcEmpty } from './tiles';
import { ZcV6ResourceScreen } from './ZcV6ResourceScreen';

type Row = Record<string, unknown>;
type ApiResult = { status: number; payload: Row };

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

const navigateToSection = (section: string): void => {
  window.history.pushState({}, '', `/admin?section=${encodeURIComponent(section)}`);
  window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
};

/* ── مركز القيادة (الشاشة 1 المعتمدة — حية من نفس endpoints) ── */
const CommandCenterHome: React.FC<{ lang: 'ar' | 'fr'; navItems: BackOfficeNavItem[]; onOpenReal: (s: string) => void; onToast: (m: string) => void }> = ({ lang, navItems, onOpenReal, onToast }) => {
  const t = (ar: string, fr: string) => (lang === 'ar' ? ar : fr);
  const [dash, setDash] = useState<ApiResult | null>(null);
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
  const ordersNav = navItems.find((n) => n.section === 'orders');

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
          <button className="zc-btn g sm" onClick={() => { setTick((x) => x + 1); onToast(t('⟳ تحديث — بيانات حية', '⟳ Actualisé — live')); }}>⟳</button>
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
            {ordersNav?.permitted ? <button className="zc-btn p sm" onClick={() => onOpenReal('orders')}>{t('فتح شاشة الطلبيات', 'Ouvrir Commandes')} ↗</button> : null}
          </div>
          <div style={{ height: 10 }} />
          <div className="zc-card" style={{ overflow: 'hidden' }}>
            {ordersErr ? (
              <div style={{ margin: 12, borderRadius: 12, background: 'var(--zc-bad-soft)', border: '1px solid rgba(220,38,38,.25)', padding: '12px 14px', fontSize: 11.5 }}>
                ✕ <b style={{ color: 'var(--zc-bad)', direction: 'ltr', display: 'inline-block' }}>HTTP {ordersErr.http ?? '—'}</b> — {ordersErr.message}
              </div>
            ) : !orders ? (
              <div style={{ padding: 14 }}>{[0, 1, 2].map((i) => <div key={i} className="zc-skel" style={{ height: 38, marginBottom: 8 }} />)}</div>
            ) : orders.length === 0 ? (
              <ZcEmpty text={t('لا طلبية — فارغة صادقة.', 'Aucune commande — vide honnête.')} />
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
                <thead><tr>
                  {[t('المرجع', 'Référence'), t('العميل', 'Client'), t('الولاية', 'Gouvernorat'), t('الدفع', 'Paiement'), t('الإجمالي', 'Total'), t('التاريخ', 'Date'), t('الحالة', 'Statut')].map((h) => (
                    <th key={h} style={{ fontSize: 9.5, color: 'var(--zc-muted)', fontWeight: 800, textAlign: 'start', padding: '9px 12px', borderBottom: '1px solid var(--zc-sep)' }}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {orders.map((row, i) => {
                    const status = pick(row, ['status', 'state']);
                    const payment = pick(row, ['payment_status']);
                    const stTone = /REFUS|CANCEL/i.test(status) ? 'dg' : /PEND|ATTENTE/i.test(status) ? 'pr' : 'nt';
                    const payTone = /PAID|PAYE/i.test(payment) ? 'ok' : 'nt';
                    return (
                      <tr key={String(row.id ?? i)}>
                        <td style={{ padding: '10px 12px', borderBottom: '1px solid var(--zc-sep)' }}><span style={{ color: 'var(--zc-blue)', fontWeight: 800, direction: 'ltr', display: 'inline-block' }}>{pick(row, ['order_number', 'reference', 'number', 'id']) || `#${i + 1}`}</span></td>
                        <td style={{ padding: '10px 12px', borderBottom: '1px solid var(--zc-sep)' }}>{pick(row, ['customer_name', 'client', 'customer']) || '—'}</td>
                        <td style={{ padding: '10px 12px', borderBottom: '1px solid var(--zc-sep)' }}>{pick(row, ['governorate']) || '—'}</td>
                        <td style={{ padding: '10px 12px', borderBottom: '1px solid var(--zc-sep)' }}>{payment ? <span className={`zc-st ${payTone}`}>{payment}</span> : '—'}</td>
                        <td style={{ padding: '10px 12px', borderBottom: '1px solid var(--zc-sep)' }}><b style={{ direction: 'ltr', display: 'inline-block' }}>{pick(row, ['total_tnd', 'total', 'grand_total']) || '—'}</b></td>
                        <td style={{ padding: '10px 12px', borderBottom: '1px solid var(--zc-sep)', color: 'var(--zc-muted)', direction: 'ltr' }}>{pick(row, ['created_at', 'createdAt', 'date']).slice(0, 16).replace('T', ' ')}</td>
                        <td style={{ padding: '10px 12px', borderBottom: '1px solid var(--zc-sep)' }}><span className={`zc-st ${stTone}`}>{status || '—'}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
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

/* ── المساحة الكاملة ── */
export const V6Workspace: React.FC<{ onExit: () => void; userLabel: string }> = ({ onExit, userLabel }) => {
  const [lang, setLang] = useState<'ar' | 'fr'>('ar');
  const [nav, setNav] = useState<BackOfficeNavigation | null>(null);
  const [resources, setResources] = useState<ResourceDescriptor[]>([]);
  const [navErr, setNavErr] = useState('');
  const [active, setActive] = useState<string>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdSel, setCmdSel] = useState(0);
  const [toastMsg, setToastMsg] = useState('');

  const toast = useCallback((m: string) => setToastMsg(m), []);
  const t = (ar: string, fr: string) => (lang === 'ar' ? ar : fr);

  useEffect(() => {
    let alive = true;
    Promise.all([
      adminApi<BackOfficeNavigation>('/back-office/navigation').catch(() => null),
      adminApi<{ resources: ResourceDescriptor[] }>('/back-office/resources').catch(() => null),
    ]).then(([navigation, res]) => {
      if (!alive) return;
      if (navigation) setNav(navigation); else setNavErr(t('الملاحة من الخدمة غير متاحة — تُفتح الشاشات من الكونسول الحية', 'navigation indisponible — les écrans s’ouvrent depuis la console réelle'));
      if (res) setResources(res.resources ?? []);
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const groups = useMemo(() => nav?.groups ?? [], [nav]);
  const allItems = useMemo(() => groups.flatMap((g) => g.items.map((item) => ({ ...item, group: g.label }))), [groups]);
  const totalCount = allItems.length || nav?.counts?.visible || 63;

  const descriptorFor = useCallback((section: string) => resources.find((r) => r.section === section), [resources]);

  const openReal = useCallback((section: string) => {
    onExit();
    navigateToSection(section);
  }, [onExit]);

  const runCmd = (index: number) => {
    const item = filteredCmd[index];
    if (!item) return;
    setCmdOpen(false);
    setActive(item.section);
    toast(`→ ${item.label}`);
  };

  const filteredCmd = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    return q ? allItems.filter((x) => x.label.toLowerCase().includes(q) || x.section.toLowerCase().includes(q)) : allItems;
  }, [allItems, cmdQuery]);

  useEffect(() => { setCmdSel(0); }, [cmdQuery]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmdOpen((v) => !v); return; }
      if (e.key === 'Escape') { setCmdOpen(false); setSidebarOpen(false); return; }
      if (cmdOpen) {
        if (e.key === 'ArrowDown') { e.preventDefault(); setCmdSel((s) => Math.min(s + 1, filteredCmd.length - 1)); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); setCmdSel((s) => Math.max(s - 1, 0)); return; }
        if (e.key === 'Enter') { e.preventDefault(); runCmd(cmdSel); return; }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cmdOpen, cmdSel, filteredCmd.length]);

  const activeItem = allItems.find((x) => x.section === active);
  const activeDescriptor = descriptorFor(active);
  const topTabs = groups.slice(0, 9).map((g) => ({ key: g.label, labelAr: GROUP_LABELS[g.label]?.[0] ?? g.label, labelFr: GROUP_LABELS[g.label]?.[1] ?? g.label }));

  return (
    <div className="zc-root" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <style>{ZC_CSS}</style>
      <div style={{
        minHeight: '100vh', background: '#dfe6f4',
        backgroundImage: 'radial-gradient(900px 520px at 4% 8%, rgba(150,170,235,.55), transparent 62%),radial-gradient(800px 520px at 100% 0%, rgba(240,238,170,.55), transparent 60%),radial-gradient(900px 560px at 92% 100%, rgba(205,232,190,.55), transparent 60%)',
      }}>
        <div style={{ maxWidth: 1480, margin: '0 auto', padding: '12px 18px 40px' }}>
          <ZcShell
            lang={lang}
            onLang={() => setLang((l) => (l === 'ar' ? 'fr' : 'ar'))}
            onOpenAll={() => setSidebarOpen(true)}
            onCommand={() => setCmdOpen(true)}
            user={{ name: userLabel, roleLabel: nav?.role ? `${nav.role}` : t('حساب تشغيل', 'compte exploitation') }}
          >
            <div style={{ display: 'flex', gap: 7, alignItems: 'center', margin: '6px 2px 0' }}>
              <button className="zc-btn g sm" onClick={onExit}>⏻ {t('الشل الحالي', 'Shell actuel')}</button>
              <span style={{ fontSize: 9.5, color: 'var(--zc-muted)' }}>
                {t('Master Workspace v6 — كل قسم بمساره وصلاحياته الحقيقية', 'Master Workspace v6 — chaque section garde sa route et son guard réels')}
              </span>
            </div>
            <div style={{ marginTop: 6 }}>
              <ZcTopNav
                lang={lang}
                active={groups.find((g) => g.items.some((i) => i.section === active))?.label ?? null}
                tabs={topTabs}
                allCount={totalCount}
                onAll={() => setSidebarOpen(true)}
                onSelect={(groupLabel) => {
                  const items = groups.find((g) => g.label === groupLabel)?.items ?? [];
                  if (items.length) { setActive(items[0].section); toast(`→ ${groupLabel}`); }
                }}
              />
            </div>

            {navErr ? (
              <div className="zc-card" style={{ margin: '12px 2px', padding: 14, fontSize: 11.5, color: 'var(--zc-muted)' }}>ℹ️ {navErr}</div>
            ) : null}

            {active === 'dashboard' ? (
              <CommandCenterHome lang={lang} navItems={allItems} onOpenReal={openReal} onToast={toast} />
            ) : activeDescriptor ? (
              <ZcV6ResourceScreen key={activeDescriptor.key} descriptor={activeDescriptor} lang={lang} userLabel={userLabel} onOpenReal={openReal} onToast={toast} />
            ) : (
              <div style={{ padding: '0 2px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, margin: '14px 2px' }}>
                  <div>
                    <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: '.1em', color: 'var(--zc-blue)' }}>{active}</div>
                    <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-.03em', marginTop: 3 }}>{activeItem?.label ?? active}</h1>
                    <div style={{ fontSize: 11.5, color: 'var(--zc-muted)', marginTop: 3 }}>{activeItem?.description}</div>
                  </div>
                  <button className="zc-btn p sm" style={{ marginInlineStart: 'auto' }} onClick={() => openReal(active)}>{t('الشاشة الحية الكاملة', 'Écran réel complet')} ↗</button>
                </div>
                <div className="zc-card" style={{ padding: 16 }}>
                  <ZcEmpty icon="🧩" text={t('هذا السطح مخصص بمنطق خاص — يُعاد ببلاطات v6 في دورة مجموعته. لا شيء يُحاكى هنا.', 'Surface à logique dédiée — reconstruite en tuiles v6 à son tour. Rien n’est simulé ici.')} />
                </div>
              </div>
            )}
          </ZcShell>
        </div>
      </div>

      <ZcSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        lang={lang}
        groups={groups.map((g) => ({ key: g.label, labelAr: GROUP_LABELS[g.label]?.[0] ?? g.label, labelFr: GROUP_LABELS[g.label]?.[1] ?? g.label, sections: g.items.map((i) => ({ section: i.section, label: i.label })) }))}
        onNavigate={(_gk, section) => { setSidebarOpen(false); setActive(section); }}
      />
      {cmdOpen ? (
        <div onMouseDown={(e) => { if (e.target === e.currentTarget) setCmdOpen(false); }} style={{ position: 'fixed', inset: 0, background: 'rgba(18,24,38,.34)', backdropFilter: 'blur(3px)', display: 'grid', placeItems: 'center', zIndex: 95, padding: 20 }}>
          <div dir={lang === 'ar' ? 'rtl' : 'ltr'} style={{ width: 'min(640px,94vw)', background: '#fff', borderRadius: 18, boxShadow: '0 30px 80px rgba(18,24,38,.30)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderBottom: '1px solid var(--zc-sep)' }}>
              <span>⌘</span>
              <input autoFocus value={cmdQuery} onChange={(e) => setCmdQuery(e.target.value)} placeholder={t('قلّب في الشاشات والأوامر…', 'Rechercher écrans…')} style={{ flex: 1, border: 0, outline: 0, fontSize: 13.5, background: 'none' }} />
              <kbd>Esc</kbd>
            </div>
            <div style={{ maxHeight: 330, overflow: 'auto', padding: 6 }}>
              {filteredCmd.length ? filteredCmd.slice(0, 40).map((item, i) => (
                <button
                  key={`${item.section}-${i}`}
                  onMouseEnter={() => setCmdSel(i)}
                  onClick={() => runCmd(i)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'start', padding: '8px 10px', borderRadius: 10, fontSize: 12, background: i === cmdSel ? 'var(--zc-blue-soft)' : 'transparent', color: i === cmdSel ? 'var(--zc-blue)' : 'var(--zc-ink)' }}
                >
                  <span>▸</span>{item.label}
                  <code style={{ marginInlineStart: 'auto', fontSize: 9, color: 'var(--zc-faint)', direction: 'ltr' }}>{GROUP_LABELS[item.group]?.[1] ?? item.group} · {item.section}</code>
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
  );
};

export default V6Workspace;
