/* ════════════════════════════════════════════════════════════════════════════════
 * G01 V6 SHELL — Leadership & Workspace Structure (Phase 3 · أول شل حي)
 *
 * من القالب الأم المعتمد (09-master-workspace) ومكتبة البلاطات (v6/tiles):
 *  · الشل الحي بشريط علوي + تابات المجموعات + شجرة ال63 قسم الحقيقية (B01-B03).
 *  · شاشة مركز القيادة S-101 من البلاطات: PageHeader + KPI من /api/admin/dashboard
 *    (أزواج حقيقية فقط — لا رقم مخترع) + طابور أفعال صادق + جدول آخر الطلبيات من
 *    /api/admin/orders بأعمدة إعلان المورد (order_number/status/payment_status/
 *    governorate/total_tnd/created_at) وإجراءات الصف view/edit/approve.
 *  · كل قسم آخر يُفتح في الكونسول الحية عبر /admin?section=<id> — نفس المسارات
 *    الحقيقية حرفياً (G02..G-ZS تعاد بناؤها مجموعات في Phase 3 اللاحقة).
 *  · صفر مساس بالدخول/الجلسات/الroutes: الجلسة نفسها تُستعمل كما هي؛ الخروج من
 *    الطبقة يعيد الشل الحالي. صلاحيات نفس الحرس — CONTENT_MANAGER يرى خطأ 403
 *    صادقاً على الطلبيات (B13) كما يفعل الحرس الحقيقي.
 * ════════════════════════════════════════════════════════════════════════════════ */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { apiJson } from '../../services/apiJson';
import { ZC_CSS, ZcShell, ZcTopNav, ZcSidebar, ZcPageHeader, ZcKpi, ZcFilters, ZcTable, ZcToast, ZcEmpty, useHonestState, type ZcRow, type ZcCallState } from './tiles';

type Row = Record<string, unknown>;
type ApiResult = { status: number; payload: Row };

const pick = (row: Row, keys: string[]): string => {
  for (const k of keys) {
    const v = row[k];
    if (v !== undefined && v !== null && String(v).trim()) return String(v);
  }
  return '';
};

const rowsOf = (payload: Row): Row[] => {
  const data = payload.data;
  if (Array.isArray(data)) return data.filter((x) => x && typeof x === 'object') as Row[];
  if (data && typeof data === 'object') {
    const inner = data as Row;
    for (const k of ['rows', 'items', 'orders', 'customers', 'publications']) {
      if (Array.isArray(inner[k])) return (inner[k] as unknown[]).filter((x) => x && typeof x === 'object') as Row[];
    }
  }
  return [];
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

/* المجموعات الحقيقية من الجرد المعتمد (Phase 1 · resources.ts) */
const GROUPS: { key: string; ar: string; fr: string; sections: { section: string; label: string }[] }[] = [
  { key: 'G01', ar: 'القيادة', fr: 'Command Center', sections: [{ section: 'dashboard', label: 'مركز القيادة' }, { section: 'control', label: 'التحكم التنفيذي' }] },
  { key: 'G03', ar: 'التجارة', fr: 'Commerce', sections: [{ section: 'orders', label: 'الطلبيات' }, { section: 'pricing', label: 'التسعير' }, { section: 'promos', label: 'العروض' }, { section: 'merchant-ops', label: 'عمليات التجار' }, { section: 'ads-ops', label: 'الإعلانات' }] },
  { key: 'G02', ar: 'المالية', fr: 'Finance', sections: [{ section: 'reports', label: 'التقارير' }] },
  { key: 'G04', ar: 'الكتالوغ', fr: 'Catalogue', sections: [{ section: 'products', label: 'المنتجات (قديم)' }, { section: 'brands', label: 'الماركات' }, { section: 'catalogue-products', label: 'منتجات الكتالوغ' }, { section: 'catalogue-categories', label: 'الأصناف' }, { section: 'catalogue-brands', label: 'ماركات الكتالوغ' }] },
  { key: 'G04b', ar: 'المخزون', fr: 'Inventory', sections: [{ section: 'inventory', label: 'المخزون' }, { section: 'inventory-movements', label: 'الحركات' }, { section: 'inventory-stocktakes', label: 'الجرد' }] },
  { key: 'G05', ar: 'المشتريات', fr: 'Purchasing', sections: [{ section: 'purchasing', label: 'المشتريات' }, { section: 'aywebs-purchases', label: 'مشتريات AYWEBS' }, { section: 'purchasing-orders', label: 'أوامر الشراء' }, { section: 'purchasing-receipts', label: 'الاستقبالات' }] },
  { key: 'G05b', ar: 'اللوجستيك', fr: 'Logistics', sections: [{ section: 'logistics', label: 'الشحن' }, { section: 'arrival-ingestion', label: 'استقبال الوصولات' }] },
  { key: 'G06', ar: 'العملاء والدعم', fr: 'CRM & Care', sections: [{ section: 'customers', label: 'العملاء' }, { section: 'assistant-support', label: 'دعم المساعد' }, { section: 'crm-dashboard', label: 'لوحة CRM' }, { section: 'crm-parties', label: 'الأطراف' }, { section: 'crm-contacts', label: 'الاتصالات' }, { section: 'crm-activities', label: 'الأنشطة' }, { section: 'crm-tasks', label: 'المهام' }, { section: 'crm-issues', label: 'القضايا' }] },
  { key: 'G-ZS', ar: 'الاكتشاف والتوريد', fr: 'Discovery & Sourcing', sections: [{ section: 'discovery-sources', label: 'المصادر' }, { section: 'discovery-markets', label: 'الأسواق' }, { section: 'lens-requests', label: 'طلبات Lens' }, { section: 'ai-discovery', label: 'الاكتشاف الذكي' }, { section: 'zsourcing-console', label: 'Z Sourcing — قراءة فقط' }, { section: 'lens-lab', label: 'مختبر Lens' }] },
  { key: 'G07', ar: 'المحتوى والاجتماعي', fr: 'Content & Social', sections: [{ section: 'arrivals', label: 'الوصولات' }, { section: 'promotions', label: 'الترويج' }, { section: 'stories', label: 'القصص' }, { section: 'news', label: 'الأخبار' }, { section: 'hero', label: 'واجهة الرئيسية' }, { section: 'public-nav', label: 'تصفح عمومي' }, { section: 'social', label: 'الاجتماعي' }, { section: 'magazine-agent', label: 'وكيل المجلة' }, { section: 'lens-section', label: 'قسم Lens' }, { section: 'home-sections', label: 'أقسام الرئيسية' }, { section: 'zayrovi-news', label: 'أخبار ZAYROVI' }, { section: 'zayrovi-highlights', label: 'أبرز ZAYROVI' }, { section: 'home-featured', label: 'المميز بالرئيسية' }, { section: 'interface', label: 'الواجهة' }, { section: 'design', label: 'التصميم' }] },
  { key: 'G08', ar: 'التحليلات', fr: 'Analytics', sections: [{ section: 'assistant', label: 'المساعد' }, { section: 'intelligence', label: 'الذكاء' }] },
  { key: 'G08b', ar: 'عمليات المنصة', fr: 'Platform Ops', sections: [{ section: 'erp-employees', label: 'الموظفون' }, { section: 'erp-organization', label: 'الهيكل' }, { section: 'erp-permissions', label: 'الصلاحيات ERP' }, { section: 'erp-audit', label: 'تدقيق ERP' }, { section: 'audit', label: 'التدقيق' }, { section: 'erp-events', label: 'الأحداث' }, { section: 'erp-environment', label: 'البيئة' }, { section: 'settings', label: 'الإعدادات' }, { section: 'users', label: 'المستخدمون' }, { section: 'platform-ops', label: 'عمليات المنصة' }] },
];

const SECTION_COUNT = GROUPS.reduce((n, g) => n + g.sections.length, 0);

const navigateToSection = (section: string): void => {
  // نفس مسارات الكونسول الحية حرفياً — الصلاحيات والحرس كما هما.
  window.history.pushState({}, '', `/admin?section=${encodeURIComponent(section)}`);
  window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
};

export const G01V6Shell: React.FC<{ onExit: () => void; userLabel: string }> = ({ onExit, userLabel }) => {
  const [lang, setLang] = useState<'ar' | 'fr'>('ar');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdSel, setCmdSel] = useState(0);
  const [toastMsg, setToastMsg] = useState('');
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  const toast = useCallback((m: string) => { setToastMsg(m); }, []);

  const dashboard = useHonestState<ApiResult>(() => apiJson('/api/admin/dashboard', undefined, 'GET'), []);
  const orders = useHonestState<ApiResult>(() => apiJson('/api/admin/orders', undefined, 'GET'), []);

  const kpis = useMemo(() => {
    if (dashboard.state.phase !== 'ready') return [];
    return pairsOf(dashboard.data?.payload ?? {});
  }, [dashboard.state, dashboard.data]);

  const orderRows = useMemo(() => {
    if (orders.state.phase !== 'ready') return [];
    return rowsOf(orders.data?.payload ?? {}).slice(0, 6);
  }, [orders.state, orders.data]);

  /* لوحة الأوامر — ال63 قسم الحقيقيون + خروج */
  const cmdItems = useMemo(() => {
    const items: { label: string; group: string; section: string }[] = [];
    for (const g of GROUPS) for (const s of g.sections) items.push({ label: s.label || s.section, group: g.key, section: s.section });
    return items;
  }, []);
  const filteredCmd = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    return q ? cmdItems.filter((x) => x.label.toLowerCase().includes(q) || x.section.toLowerCase().includes(q)) : cmdItems;
  }, [cmdItems, cmdQuery]);

  useEffect(() => { setCmdSel(0); }, [cmdQuery]);

  const runCmd = (index: number) => {
    const item = filteredCmd[index];
    if (!item) return;
    setCmdOpen(false);
    onExit();
    navigateToSection(item.section);
  };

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

  const t = (ar: string, fr: string) => (lang === 'ar' ? ar : fr);

  const tableState: ZcCallState = orders.state.phase === 'ready'
    ? (orderRows.length ? { phase: 'ready' } : { phase: 'empty' })
    : orders.state;

  const zcRows: ZcRow[] = orderRows.map((row, i) => {
    const status = pick(row, ['status', 'state']);
    const payment = pick(row, ['payment_status']);
    const stTone = status.toUpperCase().includes('REFUS') || status.toUpperCase().includes('CANCEL') ? 'dg'
      : status.toUpperCase().includes('PEND') || status.toUpperCase().includes('ATTENTE') ? 'pr' : 'nt';
    const payTone = payment.toUpperCase().includes('PAID') || payment.toUpperCase().includes('PAYE') ? 'ok' : 'nt';
    return {
      id: pick(row, ['id', 'order_number']) || String(i),
      cells: [
        <span key="ref" style={{ color: 'var(--zc-blue)', fontWeight: 800, direction: 'ltr', display: 'inline-block' }}>{pick(row, ['order_number', 'reference', 'number', 'id']) || `#${i + 1}`}</span>,
        <span key="cli">{pick(row, ['customer_name', 'client', 'customer']) || '—'}</span>,
        <span key="gov">{pick(row, ['governorate']) || '—'}</span>,
        payment ? <span key="pay" className={`zc-st ${payTone}`} style={{ display: 'inline-block' }}>{payment}</span> : '—',
        <b key="tot" style={{ direction: 'ltr', display: 'inline-block' }}>{pick(row, ['total_tnd', 'total', 'grand_total']) || '—'}</b>,
        <span key="date" style={{ color: 'var(--zc-muted)', direction: 'ltr', display: 'inline-block' }}>{pick(row, ['created_at', 'createdAt', 'date']).slice(0, 16).replace('T', ' ')}</span>,
        <span key="st" className={`zc-st ${stTone}`} style={{ display: 'inline-block' }}>{status || '—'}</span>,
      ],
    };
  });

  return (
    <div className="zc-root" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <style>{ZC_CSS}</style>
      <div style={{
        minHeight: '100vh',
        background: '#dfe6f4',
        backgroundImage: 'radial-gradient(900px 520px at 4% 8%, rgba(150,170,235,.55), transparent 62%),radial-gradient(800px 520px at 100% 0%, rgba(240,238,170,.55), transparent 60%),radial-gradient(900px 560px at 92% 100%, rgba(205,232,190,.55), transparent 60%)',
      }}>
        <div style={{ maxWidth: 1480, margin: '0 auto', padding: '12px 18px 40px' }}>
          <ZcShell
            lang={lang}
            onLang={() => setLang((l) => (l === 'ar' ? 'fr' : 'ar'))}
            onOpenAll={() => setSidebarOpen(true)}
            onCommand={() => setCmdOpen(true)}
            user={{ name: userLabel, roleLabel: t('حساب تشغيل · ADMIN', "Compte d'exploitation · ADMIN") }}
          >
            <div style={{ display: 'flex', gap: 7, alignItems: 'center', margin: '6px 2px 0' }}>
              <button className="zc-btn g sm" onClick={onExit} title={t('الرجوع للشل الحالي — بلا أي فقدان', 'Revenir au shell actuel — sans perte')}>⏻ {t('الشل الحالي', 'Shell actuel')}</button>
              <span style={{ fontSize: 9.5, color: 'var(--zc-muted)' }}>{t('معاينة G01 v6 — كل قسم آخر يفتح في مساره الحقيقي', 'Aperçu G01 v6 — chaque autre section s’ouvre dans sa route réelle')}</span>
            </div>
            <div style={{ marginTop: 6 }}>
              <ZcTopNav
                lang={lang}
                active="G01"
                tabs={GROUPS.map((g) => ({ key: g.key, labelAr: g.ar, labelFr: g.fr }))}
                allCount={SECTION_COUNT}
                onAll={() => setSidebarOpen(true)}
                onSelect={(key) => toast(`${key} — ${t('هذه المجموعة تعاد بناؤها في دورتها (Phase 3)', 'groupe reconstruit à son tour (Phase 3)')}`)}
              />
            </div>

            <ZcPageHeader
              eyebrow={t('القيادة · COMMAND CENTER', 'PILOTAGE · COMMAND CENTER')}
              title={t('مركز القيادة', 'Centre de pilotage')}
              description={t('النشاط الأخير والمؤشرات — كل رقم من /api/admin/dashboard بلا أي افتراض.', 'Activité récente et indicateurs — chaque chiffre depuis /api/admin/dashboard, sans supposition.')}
              source="/api/admin/dashboard"
              actions={<button className="zc-btn g sm" onClick={() => { dashboard.reload(); orders.reload(); toast(t('⟳ تحديث — بيانات حية', '⟳ Actualisé — données live')); }}>⟳</button>}
            />

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 272px', gap: 14, alignItems: 'start' }}>
              <main>
                {/* نبض المجموعات (أعداد الأقسام من الجرد المعتمد — ليس بيانات تشغيلية) */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 12 }}>
                  {[
                    { c: 'blue', g: GROUPS[1], n: GROUPS[1].sections.length },
                    { c: 'teal', g: GROUPS[7], n: GROUPS[7].sections.length },
                    { c: 'black', g: GROUPS[8], n: GROUPS[8].sections.length },
                    { c: 'yellow', g: GROUPS[9], n: GROUPS[9].sections.length },
                  ].map(({ c, g, n }) => (
                    <button key={c} className={`zc-st`} style={{
                      textAlign: 'start', borderRadius: 16, padding: '12px 14px', color: c === 'yellow' ? 'var(--zc-yellow-ink)' : '#fff',
                      background: c === 'blue' ? 'linear-gradient(130deg,#3c58ff,#2233c8)' : c === 'teal' ? 'linear-gradient(130deg,#5aa3bd,#3f7b95)' : c === 'black' ? 'linear-gradient(130deg,#1c1c22,#0b0b0d)' : 'linear-gradient(130deg,#f6ee55,#e2d72c)',
                    }} onClick={() => { setSidebarOpen(true); setOpenGroup(g.key); }}>
                      <div style={{ fontSize: 9, opacity: .8, letterSpacing: 1, direction: 'ltr' }}>{g.key}</div>
                      <div style={{ fontSize: 13.5, fontWeight: 800, margin: '2px 0' }}>{lang === 'ar' ? g.ar : g.fr}</div>
                      <div style={{ fontSize: 9.5, opacity: .75 }}>{t('أقسام:', 'sections:')}{n}</div>
                      <div style={{ position: 'absolute' }} />
                      <div style={{ position: 'relative', float: 'inline-end', marginTop: -30, fontSize: 19, fontWeight: 800 }}>{n}</div>
                    </button>
                  ))}
                </div>

                {/* KPI من أزواج الdashboard الحقيقية */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 12 }}>
                  {dashboard.state.phase === 'loading' ? [0, 1, 2, 3].map((i) => (
                    <div key={i} className="zc-card" style={{ padding: '13px 15px' }}>
                      <div className="zc-skel" style={{ height: 12, width: '55%', marginBottom: 10 }} />
                      <div className="zc-skel" style={{ height: 28, width: '70%', marginBottom: 8 }} />
                      <div className="zc-skel" style={{ height: 9, width: '40%' }} />
                    </div>
                  )) : kpis.length ? kpis.slice(0, 4).map(([k, v]) => (
                    <ZcKpi key={k} label={k} value={v} source="/api/admin/dashboard" />
                  )) : (
                    <div className="zc-card" style={{ gridColumn: '1 / -1' }}><ZcEmpty text={t('لوحة القيادة لم تعدّ شيئاً بعد — الحالة فارغة صادقة.', 'Le dashboard n’a encore rien renvoyé — état vide honnête.')} /></div>
                  )}
                </div>

                {/* آخر الطلبيات — أعمدة إعلان المورد + إجراءات أفعاله */}
                <ZcFilters
                  source="/api/admin/orders · list"
                  chips={[{ key: 'all', label: t('الكل', 'Toutes') }, { key: 'pending', label: t('قيد الانتظار', 'En attente') }, { key: 'ok', label: t('مقبولة', 'Validées') }]}
                  activeChip="all"
                  onChip={() => toast(t('الفلاتر تعيش في شاشة الطلبيات الكاملة (G03 في دورتها) — الرابط الحقيقي تحتها', 'Les filtres vivent dans l’écran Commandes complet — la route réelle est dessous'))}
                  searchPlaceholder={t('بحث في الجدول…', 'Rechercher…')}
                />
                <div style={{ height: 10 }} />
                <ZcTable
                  columns={[
                    { key: 'ref', label: t('المرجع', 'Référence') },
                    { key: 'client', label: t('العميل', 'Client') },
                    { key: 'gov', label: t('الولاية', 'Gouvernorat') },
                    { key: 'pay', label: t('الدفع', 'Paiement') },
                    { key: 'total', label: t('الإجمالي', 'Total') },
                    { key: 'date', label: t('التاريخ', 'Date') },
                    { key: 'status', label: t('الحالة', 'Statut') },
                  ]}
                  state={tableState}
                  rows={zcRows}
                  emptyText={t('لا طلبية في هذه الفترة — الحالة فارغة صادقة.', 'Aucune commande sur la période — état vide honnête.')}
                  errorRetry={orders.reload}
                  retryLabel={t('إعادة المحاولة', 'Réessayer')}
                  rowActions={[
                    { action: 'view', title: 'view', icon: '👁', onRun: () => { onExit(); navigateToSection('orders'); } },
                    { action: 'edit', title: 'edit', icon: '✎', onRun: () => { onExit(); navigateToSection('orders'); } },
                    { action: 'approve', title: 'approve', icon: '✓', onRun: () => { onExit(); navigateToSection('orders'); } },
                  ]}
                />
                <div style={{ marginTop: 8, fontSize: 10, color: 'var(--zc-muted)' }}>
                  {t('إجراءات الصف تفتح شاشة الطلبيات الحية — أفعال G03 تُعاد بناؤها على البلاطات في دورتها.', 'Les actions de ligne ouvrent l’écran Commandes réel — G03 sera reconstruite à son tour.')}
                </div>
              </main>

              <aside style={{ display: 'grid', gap: 11, position: 'sticky', top: 70 }}>
                <div className="zc-card" style={{ padding: '11px 13px', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'var(--zc-blue)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 13 }}>{(userLabel || '??').slice(0, 2).toUpperCase()}</div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 11.5 }}>{userLabel}</div>
                    <div style={{ fontSize: 9.5, color: 'var(--zc-muted)' }}>{t('حساب تشغيل · ADMIN', "Compte d'exploitation · ADMIN")}</div>
                  </div>
                </div>
                <div className="zc-card" style={{ padding: '11px 13px' }}>
                  <div style={{ fontSize: 11, fontWeight: 800, marginBottom: 7 }}>{t('حالات صادقة في هذه الشاشة', 'États honnêtes de cet écran')}</div>
                  <div style={{ fontSize: 10, color: 'var(--zc-muted)', display: 'grid', gap: 5 }}>
                    <div>◌ {t('سكيليتون عند التحميل (عقد 420ms)', 'skeleton au chargement (contrat 420ms)')}</div>
                    <div>∅ {t('فارغ — لا شيء مخترع', 'vide — rien d’inventé')}</div>
                    <div>✕ {t('خطأ برقم HTTP — الحرس الحقيقي', 'erreur avec code HTTP — le vrai guard')}</div>
                    <div>✓ {t('نجاح — بيانات حية', 'succès — données live')}</div>
                  </div>
                </div>
                <div className="zc-card" style={{ padding: '11px 13px', borderStyle: 'dashed', background: 'rgba(255,255,255,.46)' }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--zc-blue)' }}>{t('Z Sourcing — قراءة فقط', 'Z Sourcing — lecture seule')}</div>
                  <div style={{ fontSize: 9.5, color: 'var(--zc-muted)', marginTop: 3, lineHeight: 1.7 }}>{t('المحرك مستقل بحدوده المحفوظة — لا دمج، لا نقل، لا تعديل منطق.', 'Moteur autonome, limites préservées — aucune fusion, aucun transfert.')}</div>
                </div>
              </aside>
            </div>
          </ZcShell>
        </div>
      </div>

      {/* B03 — شجرة الملاحة */}
      <ZcSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        lang={lang}
        groups={GROUPS.map((g) => ({ key: g.key, labelAr: g.ar, labelFr: g.fr, sections: g.sections }))}
        onNavigate={(_gk, section) => { setSidebarOpen(false); onExit(); navigateToSection(section); }}
      />

      {/* Ctrl+K — ال63 قسم الحقيقيون */}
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
                  key={item.section}
                  onMouseEnter={() => setCmdSel(i)}
                  onClick={() => runCmd(i)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'start', padding: '8px 10px', borderRadius: 10, fontSize: 12, background: i === cmdSel ? 'var(--zc-blue-soft)' : 'transparent', color: i === cmdSel ? 'var(--zc-blue)' : 'var(--zc-ink)' }}
                >
                  <span>▸</span>{item.label}
                  <code style={{ marginInlineStart: 'auto', fontSize: 9, color: 'var(--zc-faint)', direction: 'ltr' }}>{item.group} · {item.section}</code>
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

export default G01V6Shell;
