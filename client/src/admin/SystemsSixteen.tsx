/**
 * Écrans de l'organisation « 16 systèmes » (ordre MALK 30/11 — Experience-Dossier v1).
 *
 * Six surfaces qui complètent les seize systèmes au-dessus des capacités EXISTANTES :
 *  - Control (IS01/D01)        : agrégat exécutif EN LECTURE SEULE — aucun effet métier ;
 *  - Logistics (IS07)          : documents d'arrivée + états de livraison (l'état ≠ paiement) ;
 *  - Merchant Ops (IS12/D07)   : CADRE conceptuel — modèle marchand non approuvé ;
 *  - Ads Ops (IS13/D08)        : CADRE conceptuel — plateforme publicitaire non approuvée ;
 *  - Intelligence (IS14)       : parapluie AI — les projections ne sont pas la vérité ;
 *  - Platform Ops (IS16)       : services techniques partagés — accès ≠ autorité financière.
 *
 * Sincérité : chaque donnée vient d'un point de terminaison existant ; ce qui n'est pas
 * approuvé est DIT non approuvé — aucun bouton factice, aucune donnée inventée.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, MessageSquare, Package, ShieldCheck, Truck } from '../components/QatafoIcons';
import { adminApi } from './api';
import { useOfficeText } from './back-office/OfficeLocale';
import { useBackOffice } from './back-office/framework';

const queueTotal = async (path: string): Promise<number | null> => {
  try {
    const result = await adminApi<any>(path);
    if (result?.pagination?.total != null) return Number(result.pagination.total);
    const rows = Array.isArray(result?.rows) ? result.rows : Array.isArray(result?.data) ? result.data : [];
    return rows.length;
  } catch { return null; }
};

const Card: React.FC<{ title: string; sub?: string; children?: React.ReactNode; wide?: boolean }> = ({ title, sub, children, wide }) => (
  <section className={`admin-card ${wide ? 'admin-card--wide' : ''}`}>
    <h3>{title}</h3>
    {sub && <p className="admin-muted">{sub}</p>}
    {children}
  </section>
);

const BoundaryNotice: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="bo-notice" role="note"><ShieldCheck size={16} /><span>{children}</span></p>
);

const QueueCard: React.FC<{ label: string; sub: string; count: number | null; onOpen: () => void }> = ({ label, sub, count, onOpen }) => (
  <button type="button" className={`admin-queue-card ${count ? 'is-pending' : ''}`} onClick={onOpen}>
    <strong>{label}</strong>
    <span>{sub}</span>
    <b>{count == null ? '—' : count}</b>
  </button>
);

const SystemLink: React.FC<{ label: string; note: string; onOpen: () => void }> = ({ label, note, onOpen }) => (
  <button type="button" className="admin-source-row" onClick={onOpen}>
    <span>{label}</span>
    <small>{note}</small>
    <ArrowUpRight size={14} />
  </button>
);

/* ── IS01 — Control : lecture exécutive agrégée (aucun effet métier) ── */

export const ControlPage: React.FC<{ navigate: (section: string, request?: string) => void }> = ({ navigate }) => {
  const t = useOfficeText();
  const { navigation } = useBackOffice();
  const visible = useMemo(() => new Set((navigation?.groups ?? []).flatMap(g => g.items.filter(i => i.permitted).map(i => i.section))), [navigation]);
  const [queues, setQueues] = useState<Array<{ key: string; label: string; sub: string; count: number | null; section: string; request?: string }>>([]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [deposits, fresh, support, arrivals, shipped] = await Promise.all([
        visible.has('orders') ? queueTotal('/orders?status=AWAITING_PAYMENT_VERIFICATION&pageSize=1') : null,
        visible.has('orders') ? queueTotal('/orders?status=AWAITING_DEPOSIT&pageSize=1') : null,
        visible.has('assistant-support') ? queueTotal('/assistant-support?status=PENDING&pageSize=1') : null,
        visible.has('arrival-ingestion') ? queueTotal('/arrival-ingestion/arrivals?status=REVIEW&pageSize=1') : null,
        visible.has('orders') ? queueTotal('/orders?status=SHIPPED&pageSize=1') : null,
      ]);
      if (!alive) return;
      setQueues([
        { key: 'deposits', label: t('Acomptes à vérifier', 'أقساط تنتظر التحقق'), sub: t('Commerce — décision du propriétaire', 'التجارة — قرار المالك'), count: deposits, section: 'orders', request: 'AWAITING_PAYMENT_VERIFICATION' },
        { key: 'fresh', label: t('Nouvelles commandes', 'طلبات جديدة'), sub: t('Commerce', 'التجارة'), count: fresh, section: 'orders', request: 'AWAITING_DEPOSIT' },
        { key: 'support', label: t('Questions support', 'أسئلة الدعم'), sub: t('CRM & support', 'العلاقات والدعم'), count: support, section: 'assistant-support', request: 'PENDING' },
        { key: 'arrivals', label: t('Arrivages à valider', 'شحنات تنتظر المراجعة'), sub: t('Logistics', 'اللوجستيك'), count: arrivals, section: 'arrival-ingestion', request: 'REVIEW' },
        { key: 'shipped', label: t('Colis expédiés', 'طرود شُحنت'), sub: t('Logistics — suivi', 'اللوجستيك — تتبّع'), count: shipped, section: 'logistics' },
      ].filter(q => visible.has(q.section)));
    })();
    return () => { alive = false; };
  }, [visible, t]);

  return <div className="admin-grid">
    <div className="zw-hero">
      <strong>{t('Contrôle — lecture exécutive, aucune écriture ici', 'القيادة — قراءة تنفيذية، لا كتابة هنا')}</strong>
      <p>{t('Files du jour et accès direct aux seize systèmes : chaque donnée reste la propriété de son écran propriétaire (IS01/D01).', 'ملامخ اليوم ووصول مباشر إلى الأنظمة الستة عشر: كل بيانة تبقى ملك شاشتها الأم (IS01/D01).')}</p>
    </div>
    <Card wide title={t('Files du jour — lecture seule', 'ملامخ اليوم — قراءة فقط')} sub={t('Control agrège et renvoie vers le système propriétaire : il ne marque aucun paiement, ne bouge aucun stock, ne modifie pas l’identité (IS01/D01).', 'القيادة تجمّع وتحيل إلى النظام صاحب البيانات: لا تُقرّ دفعة، لا تحرّك مخزوناً، لا تعدّل هوية (IS01/D01).')}>
      <div className="admin-queues">{queues.map(q => <QueueCard key={q.key} label={q.label} sub={q.sub} count={q.count} onOpen={() => navigate(q.section, q.request)} />)}</div>
    </Card>
    <Card wide title={t('Les seize systèmes — accès direct', 'الأنظمة الستة عشر — وصول مباشر')} sub={t('Chaque vignette ouvre l’écran propriétaire ; rien n’est dupliqué ici.', 'كل بطاقة تفتح الشاشة صاحبة البيانات؛ لا تكرار هنا.')}>
      <div className="admin-source-list">
        {visible.has('orders') && <SystemLink label={t('Commerce & commandes', 'التجارة والطلبات')} note={t('orders · pricing · promos', 'orders · pricing · promos')} onOpen={() => navigate('orders')} />}
        {visible.has('reports') && <SystemLink label={t('Finance', 'المالية')} note="reports" onOpen={() => navigate('reports')} />}
        {visible.has('catalogue-products') && <SystemLink label={t('Catalogue', 'الكتالوج')} note={t('produits · catégories · marques', 'منتجات · أصناف · علامات')} onOpen={() => navigate('catalogue-products')} />}
        {visible.has('inventory') && <SystemLink label={t('Inventory', 'المخزون')} note={t('stock · mouvements · inventaires', 'مخزون · حركة · جرد')} onOpen={() => navigate('inventory')} />}
        {visible.has('purchasing') && <SystemLink label={t('Purchasing', 'المشتريات')} note={t('fournisseurs · commandes · réceptions', 'مزودون · أوامر · استلام')} onOpen={() => navigate('purchasing')} />}
        {visible.has('logistics') && <SystemLink label={t('Logistics', 'اللوجستيك')} note={t('arrivages · préparation · suivi', 'وصول · تجهيز · تتبّع')} onOpen={() => navigate('logistics')} />}
        {visible.has('crm-dashboard') && <SystemLink label={t('CRM & support', 'العلاقات والدعم')} note="CRM 360 · support" onOpen={() => navigate('crm-dashboard')} />}
        {visible.has('discovery-sources') && <SystemLink label={t('Discovery', 'الاكتشاف')} note={t('sources · marchés', 'مصادر · أسواق')} onOpen={() => navigate('discovery-sources')} />}
        {visible.has('aywebs-purchases') && <SystemLink label="AYWEBS Ops" note={t('acquisition · revue d’achat', 'اكتساب · مراجعة شراء')} onOpen={() => navigate('aywebs-purchases')} />}
        {visible.has('news') && <SystemLink label={t('CMS & contenus', 'المحتوى')} note={t('magazine · social · hero', 'مجلة · اجتماعي · واجهة')} onOpen={() => navigate('news')} />}
        {visible.has('merchant-ops') && <SystemLink label={t('Merchant Ops (cadre D07)', 'عمليات التجار (حدود D07)')} note={t('frontière future — lecture', 'حدود مستقبلية — قراءة')} onOpen={() => navigate('merchant-ops')} />}
        {visible.has('ads-ops') && <SystemLink label={t('Ads Ops (cadre D08)', 'عمليات الإعلانات (حدود D08)')} note={t('frontière future — lecture', 'حدود مستقبلية — قراءة')} onOpen={() => navigate('ads-ops')} />}
        {visible.has('intelligence') && <SystemLink label={t('Intelligence', 'الذكاء والتوثيق')} note={t('AI · Lens · données', 'AI · Lens · بيانات')} onOpen={() => navigate('intelligence')} />}
        {visible.has('users') && <SystemLink label={t('Administration', 'الإدارة والهوية')} note={t('identité · permissions · audit', 'هوية · صلاحيات · تدقيق')} onOpen={() => navigate('users')} />}
        {visible.has('platform-ops') && <SystemLink label={t('Platform Ops', 'تشغيل المنصّة')} note={t('métriques · événements · environnement', 'مقاييس · أحداث · بيئة')} onOpen={() => navigate('platform-ops')} />}
      </div>
    </Card>
  </div>;
};

/* ── IS07 — Logistics : arrivages + états de livraison (état ≠ paiement) ── */

export const LogisticsPage: React.FC<{ navigate: (section: string, request?: string) => void }> = ({ navigate }) => {
  const t = useOfficeText();
  const [lanes, setLanes] = useState<Array<{ key: string; label: string; sub: string; count: number | null; section: string; request?: string; icon: React.ComponentType<{ size?: number | string }> }>>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [review, shipped, transit, out] = await Promise.all([
          queueTotal('/arrival-ingestion/arrivals?status=REVIEW&pageSize=1'),
          queueTotal('/orders?status=SHIPPED&pageSize=1'),
          queueTotal('/orders?status=IN_TRANSIT&pageSize=1'),
          queueTotal('/orders?status=OUT_FOR_DELIVERY&pageSize=1'),
        ]);
        if (!alive) return;
        setLanes([
          { key: 'review', label: t('Arrivages à valider', 'شحنات تنتظر المراجعة'), sub: t('Documents d’arrivée — revue et classification', 'مستندات وصول — مراجعة وتصنيف'), count: review, section: 'arrival-ingestion', request: 'REVIEW', icon: Truck },
          { key: 'shipped', label: t('Expédiés', 'شُحنت'), sub: t('Préparation terminée, transporteur désigné', 'التجهيز اكتمل، الناقل مُعيَّن'), count: shipped, section: 'orders', request: 'SHIPPED', icon: Package },
          { key: 'transit', label: t('En transit', 'في الطريق'), sub: t('Suivi interne — le suivi n’est pas une réservation', 'تتبّع داخلي — التتبّع ليس حجزاً'), count: transit, section: 'orders', request: 'IN_TRANSIT', icon: Truck },
          { key: 'out', label: t('En livraison', 'قيد التوصيل'), sub: t('Dernier kilomètre', 'الميل الأخير'), count: out, section: 'orders', request: 'OUT_FOR_DELIVERY', icon: Package },
        ]);
      } catch { if (alive) setError(true); }
    })();
    return () => { alive = false; };
  }, [t]);

  return <div className="admin-grid">
    <BoundaryNotice>{t('L’état de livraison ne prouve pas le paiement ; aucun frais, remboursement ou politique d’achat n’est déduit du suivi (IS07).', 'حالة التسليم لا تُثبت الدفع؛ لا تُستنتج أجور ولا استردادات ولا سياسة شراء من التتبّع (IS07).')}</BoundaryNotice>
    {error && <Card wide title={t('Suivi indisponible', 'التتبّع غير متاح')} sub={t('Les compteurs de livraison n’ont pas répondu — aucune donnée inventée à la place.', 'عدّادات التسليم لم تستجب — لا بيانات مُختلعة بدلاً منها.')} />}
    <Card wide title={t('Couloirs logistiques — états réels', 'مسارات اللوجستيك — حالات فعلية')} sub={t('Compteurs en direct des systèmes propriétaires (arrivages, commandes).', 'عدّادات حيّة من الأنظمة أصحاب البيانات (وصول، طلبات).')}>
      <div className="admin-queues">{lanes.map(l => <QueueCard key={l.key} label={l.label} sub={l.sub} count={l.count} onOpen={() => navigate(l.section, l.request)} />)}</div>
    </Card>
    <Card title={t('Ouvrir les écrans propriétaires', 'افتح الشاشات أصحاب البيانات')}>
      <div className="admin-source-list">
        <SystemLink label={t('Arrival ingestion — documents & expéditions', 'استلام الوصول — مستندات وشحنات')} note="arrival-ingestion" onOpen={() => navigate('arrival-ingestion')} />
        <SystemLink label={t('Commandes — livraison & suivi', 'الطلبات — توصيل وتتبّع')} note="orders" onOpen={() => navigate('orders')} />
      </div>
    </Card>
  </div>;
};

/* ── IS12/D07 — Merchant Ops : cadre conceptuel, zéro opération exécutable ── */

const DECISION_ROWS = (t: (fr: string, ar: string) => string) => [
  { k: 'D07', title: t('Modèle marchand', 'نموذج التجار'), body: t('Onboarding, KYB, commissions, payouts, location d’espace : NON approuvés — rien n’existe côté serveur.', 'التسجيل، KYB، العمولات، الأداءات، الإيجار: غير معتمدة — لا شيء موجود في الخادم.'), ask: t('Décision MALK : approuver la titularité, l’identité, les droits catalogue, les commissions et les payouts avant tout écran exécutable.', 'قرار المالك: اعتماد التبعية والهوية وحقوق الكتالوج والعمولات والأداءات قبل أي شاشة تنفيذية.') },
  { k: 'D08', title: t('Plateforme publicitaire', 'منصّة الإعلانات'), body: t('Comptes pub, budgets, facturation, consentement d’audience, diffusion : NON approuvés — aucun API connecté.', 'حسابات إعلانية، ميزانيات، فوترة، موافقة الجمهور، نشر: غير معتمدة — لا واجهة متصلة.'), ask: t('Décision MALK : approuver la propriété de compte, le consentement, le budget, la facturation et la mesure.', 'قرار المالك: اعتماد ملكية الحساب والموافقة والميزانية والفوترة والقياس.') },
  { k: 'D01', title: t('Frontière Admin', 'حدود الإدارة'), body: t('L’Admin reste la gouvernance centrale — pas un super-dashboard fusionné.', 'الإدارة تبقى الحوكمة المركزية — ليست سوبر-لوحة مدموجة.'), ask: t('Organisation par navigation uniquement.', 'التنظيم عبر التنقّل فقط.') },
];

export const MerchantOpsPage: React.FC<{ navigate: (section: string, request?: string) => void }> = ({ navigate }) => {
  const t = useOfficeText();
  return <div className="admin-grid">
    <BoundaryNotice>{t('CADRE conceptuel (IS12/D07) : ce qui n’est pas approuvé est dit non approuvé — aucun bouton d’onboarding, de commission ou de payout n’est simulé ici.', 'لوحة حدود مفاهيمية (IS12/D07): ما لم يُعتمد يُعلن غير معتمد — لا زر تسجيل ولا عمولة ولا أداء يُحاكى هنا.')}</BoundaryNotice>
    <Card wide title={t('Décisions ouvertes qui bloquent ce système', 'قرارات مفتوحة تحجز هذا النظام')}>
      <div className="admin-source-list">
        {DECISION_ROWS(t).map(row => (
          <div key={row.k} className="admin-source-row" style={{ display: 'block' }}>
            <strong>{row.k} · {row.title}</strong>
            <p className="admin-muted" style={{ margin: '4px 0' }}>{row.body}</p>
            <small><MessageSquare size={12} /> {row.ask}</small>
          </div>
        ))}
      </div>
    </Card>
    <Card title={t('Précurseurs réels existants', 'المقدمات الحقيقية القائمة')} sub={t('Ce qui existe déjà et reste à sa place — sans modèle marchand déduit.', 'ما موجود فعلاً ويبقى في مكانه — دون استنتاج نموذج تاجر.')}>
      <div className="admin-source-list">
        <SystemLink label={t('Catalogue — définitions produit', 'الكتالوج — تعريفات المنتج')} note={t('précurseur contenu/offre', 'مقدمة محتوى/عرض')} onOpen={() => navigate('catalogue-products')} />
        <SystemLink label={t('CRM — fiches & relations', 'CRM — ملفات وعلاقات')} note={t('relations, pas de KYB', 'علاقات، لا KYB')} onOpen={() => navigate('crm-dashboard')} />
      </div>
    </Card>
  </div>;
};

export const AdsOpsPage: React.FC<{ navigate: (section: string, request?: string) => void }> = ({ navigate }) => {
  const t = useOfficeText();
  return <div className="admin-grid">
    <BoundaryNotice>{t('CADRE conceptuel (IS13/D08) : aucune campagne ne peut être créée, budgétée ou diffusée depuis cet écran — les règles de promotion existantes ne deviennent pas une plateforme Ads.', 'لوحة حدود مفاهيمية (IS13/D08): لا يمكن إنشاء حملة أو تمويلها أو نشرها من هذه الشاشة — قواعد العروض القائمة لا تصبح منصّة إعلانات.')}</BoundaryNotice>
    <Card wide title={t('Décisions ouvertes qui bloquent ce système', 'قرارات مفتوحة تحجز هذا النظام')}>
      <div className="admin-source-list">
        {DECISION_ROWS(t).filter(row => row.k !== 'D07').map(row => (
          <div key={row.k} className="admin-source-row" style={{ display: 'block' }}>
            <strong>{row.k} · {row.title}</strong>
            <p className="admin-muted" style={{ margin: '4px 0' }}>{row.body}</p>
            <small><MessageSquare size={12} /> {row.ask}</small>
          </div>
        ))}
      </div>
    </Card>
    <Card title={t('Précurseurs réels existants', 'المقدمات الحقيقية القائمة')} sub={t('Promotions et contenu publié — gestionnés dans leurs systèmes propriétaires.', 'العروض والمحتوى المنشور — تُدار في أنظمتها أصحابها.')}>
      <div className="admin-source-list">
        <SystemLink label={t('Promotions — règles commerciales', 'العروض — قواعد تجارية')} note="promos" onOpen={() => navigate('promos')} />
        <SystemLink label={t('Contenu publié — arrivages & promotions', 'المحتوى المنشور — شحنات وعروض')} note="arrivals" onOpen={() => navigate('arrivals')} />
      </div>
    </Card>
  </div>;
};

/* ── IS14 — Intelligence : parapluie AI (projections ≠ vérité transactionnelle) ── */

export const IntelligencePage: React.FC<{ navigate: (section: string, request?: string) => void }> = ({ navigate }) => {
  const t = useOfficeText();
  return <div className="admin-grid">
    <BoundaryNotice>{t('Parapluie (IS14) : les projections ne sont pas la vérité transactionnelle ; chaque métrique a une définition, une fraîcheur, un périmètre et une devise dans son écran propriétaire. ZPIC (SYS21) est DOCUMENTÉ/PLANIFIÉ et ZDRE (SYS22) NON TROUVÉ dans l’audit borné — aucun n’est présenté comme implémenté ici.', 'مظلة (IS14): الإسقاطات ليست حقيقة معاملات؛ لكل مؤشر تعريف وحداثة ونطاق وعملة في شاشته صاحبتها. ZPIC (SYS21) موثّق/مخطط وZDRE (SYS22) غير موجود في التدقيق المحكوم — ولا واحد يُعرض هنا كمنفّذ.')}</BoundaryNotice>
    <Card wide title={t('Capacités AI réellement présentes', 'قدرات AI الموجودة فعلاً')}>
      <div className="admin-source-list">
        <SystemLink label={t('Lens Lab — laboratoire de reconnaissance', 'مختبر Lens — مختبر التعرّف')} note="lens-lab" onOpen={() => navigate('lens-lab')} />
        <SystemLink label={t('Découverte IA — vues partielles', 'الاكتشاف الذكي — مشاهد جزئية')} note="ai-discovery" onOpen={() => navigate('ai-discovery')} />
        <SystemLink label={t('Assistant & support IA', 'المساعد ودعم AI')} note="assistant-support" onOpen={() => navigate('assistant-support')} />
        <SystemLink label={t('Rapports & transactions — Analytics', 'التقارير والمعاملات — التحليلات')} note={t('reports — réutilisé en lien, propriété Finance', 'reports — رابط ضمن المظلة، الملكية للمالية')} onOpen={() => navigate('reports')} />
      </div>
    </Card>
    <Card title={t('Ce que cette umbrella n’est PAS', 'ما ليست هذه المظلة')}>
      <div className="admin-source-list">
        <div className="admin-source-row" style={{ display: 'block' }}>
          <strong><CheckCircle2 size={14} /> {t('Ni ZPIC unifié, ni moteur de recommandation ZDRE', 'لا ZPIC موحّد ولا محرك توصيات ZDRE')}</strong>
          <p className="admin-muted" style={{ margin: '4px 0' }}>{t('Aucune console « produit-intelligence » unifiée n’est vérifiée côté exécution ; toute future implémentation passera par la décision MALK (roadmap WP10/WP12).', 'لا لوحة «ذكاء منتجات» موحّدة مُتحقَّق منها تنفيذياً؛ أي تنفيذ قادم يمر بقرار المالك (WP10/WP12 في الخارطة).')}</p>
        </div>
      </div>
    </Card>
  </div>;
};

/* ── IS16 — Platform Ops : services techniques partagés (accès ≠ autorité financière) ── */

export const PlatformOpsPage: React.FC<{ navigate: (section: string, request?: string) => void }> = ({ navigate }) => {
  const t = useOfficeText();
  const [metrics, setMetrics] = useState<Array<{ key: string; value: string }> | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await adminApi<any>('/ops/metrics');
        if (!alive) return;
        const source = data?.data ?? data ?? {};
        const rows = Object.entries(source as Record<string, unknown>)
          .filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value))
          .slice(0, 24)
          .map(([key, value]) => ({ key, value: String(value) }));
        setMetrics(rows.length ? rows : []);
      } catch { if (alive) setError(true); }
    })();
    return () => { alive = false; };
  }, []);

  return <div className="admin-grid">
    <BoundaryNotice>{t('Exploitation technique (IS16) : l’accès technique n’est pas une autorité financière ; aucune décision métier n’est prise ici. Les callbacks ne sont pas un outbox fiable — le multi-instance n’est pas actif par défaut.', 'تشغيل تقني (IS16): الوصول التقني ليس سلطة مالية؛ لا قرار تجاري يُتخذ هنا. الـcallbacks ليست outbox موثوقة — التعدد مثيلات غير مفعّل افتراضياً.')}</BoundaryNotice>
    <Card wide title={t('Métriques opérationnelles (/ops/metrics)', 'المقاييس التشغيلية (/ops/metrics)')} sub={t('Valeurs telles que servies par la plateforme — rien de recalculé ici.', 'قيم كما تخدمها المنصّة — لا إعادة حساب هنا.')}>
      {error && <p className="admin-muted">{t('Métriques indisponibles — aucune donnée inventée.', 'المقاييس غير متاحة — لا بيانات مُختلعة.')}</p>}
      {!error && metrics === null && <p className="admin-muted">{t('Chargement…', 'جاري التحميل…')}</p>}
      {!error && metrics?.length === 0 && <p className="admin-muted">{t('Aucune métrique scalaire exposée actuellement.', 'لا مقياس عددي معروض حالياً.')}</p>}
      {!!metrics?.length && <div className="admin-source-list">{metrics.map(row => (
        <div key={row.key} className="admin-source-row"><span><code>{row.key}</code></span><b>{row.value}</b></div>
      ))}</div>}
    </Card>
    <Card title={t('Surfaces d’exploitation', 'شاشات التشغيل')}>
      <div className="admin-source-list">
        <SystemLink label={t('Événements', 'الأحداث')} note="erp-events" onOpen={() => navigate('erp-events')} />
        <SystemLink label={t('Centre des modules / environnement', 'مركز الوحدات / البيئة')} note="erp-environment" onOpen={() => navigate('erp-environment')} />
        <SystemLink label={t('Journal d’audit', 'سجل التدقيق')} note="audit" onOpen={() => navigate('audit')} />
        <SystemLink label={t('Paramètres', 'الإعدادات')} note="settings" onOpen={() => navigate('settings')} />
      </div>
    </Card>
  </div>;
};
