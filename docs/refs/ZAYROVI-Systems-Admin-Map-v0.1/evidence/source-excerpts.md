# أدلة القراءة الساكنة لخريطة الأنظمة والإدارة

لا استيراد أو تشغيل تطبيق أو DB أو HTTP؛ أرقام الأسطر للمحتوى المحلي وقت الفحص. لا إثبات نشر أو فعالية صلاحية من وجود شيفرتها.

## M01 — src/server.ts
SHA256: `289e9d2dd9cddc0dad440418e3565c333d3c14028efaf99184ec897c3ff86116`

```text
598: app.use('/api/admin', createAdminRouter(db));
599: app.use('/api/zayrovix', createZayrovixRouter(db, scraper));
600: app.use('/api/ocerex', createOcerexRouter(db, scraper));
601: app.use('/api/customer', createCustomerRouter(db));
602: app.use('/api/assistant', createAssistantRouter(db, scraper));
603: app.use('/api/voice', createAssistantRouter(db, scraper));
604: app.use('/api/public', createPublicRouter(db));
605: app.use('/api/v1/aywebs', createAyWebsRouter(db, scraper));
```

```text
612: app.use('/api/sbase', createSbaseRouter({
613:   getPricingRules: () => db.getPricingRules(),
614:   /* عقد توفر المتغيّرات: ما تثبته فiche S Base من المصدر يُسجَّل — فيُقبل
615:      اختيار الزبون (لون/مقاس) عند الإضافة لأن التوفر قرأ فعلاً، لا تساهلاً. */
616:   recordVariantContract: (productKey, contract, checkedAt) =>
617:     recordVariantContract(productKey, contract, checkedAt),
618:   /* حارس الميزانية اليومية (P1-A(a) — D22 v1.1، اعتماد المالك 28/11/2026):
619:      سجل يومي محفوظ في جدول `settings` القائم (صفر migrations) بنمط
620:      check-and-reserve — يبقى عبر restart. بلا SBASE_DAILY_BUDGET_USD (أو
621:      قيمة ≤ 0): لا حارس — السلوك مطابق لما قبل التنفيذ حرفياً. */
622:   ...(readSbaseBudgetCapUsd(process.env.SBASE_DAILY_BUDGET_USD) !== null
623:     ? { checkBudget: createSbaseBudgetGuard(db, { capUsd: readSbaseBudgetCapUsd(process.env.SBASE_DAILY_BUDGET_USD) as number }) }
624:     : {}),
625: }));
626: app.use('/api', createApiRouter(db, scraper, visionExtractor));
627: 
628: app.use('/api/zsourcing', createZSourcingRouter(db));
629: /* المرحلة 9 من أمر Z Sourcing: أدوات MCP لCLEAN فوق خدماتنا — JSON-RPC 2.0
630:    على /api/zsourcing/mcp، والمفتاح يبقى على الخادم، والمزوّد قابل للتبديل. */
631: app.use('/api/zsourcing/mcp', createZsourcingMcpRouter());
```

## M02 — src/admin/routes.ts
SHA256: `0758ee98aa37798c11dc002bba0e4c980cb58577799e6161f3dd7316aa2d2447`

```text
624:   router.use('/arrival-ingestion', createArrivalIngestionRouter(db, arrivalIngestionDependencies));
625:   // ERP Core (P1): modules registry, employees, organization, permissions, audit, events.
626:   router.use('/core', createErpCoreRouter(db));
627:   // Catalogue (P2.1): produits, variantes/SKU, catégories, marques, médias, attributs.
628:   // Un nouveau préfixe — aucune route existante n'est déplacée ni renommée.
629:   router.use('/catalogue', createCatalogueRouter(db));
630:   // P2.2 — Stock : surface additive du back-office (`/api/admin/inventory/*`), gardée par
631:   // la matrice `inventory:*`. Rien d'existant n'est redirigé ni réécrit ici.
632:   router.use('/inventory', createInventoryRouter(db));
633:   // P2.3 — Achats : surface additive (`/api/admin/purchasing/*`), gardée par la matrice
634:   // `purchasing:*`. Le lien avec `arrival-ingestion` se fait par mes propres colonnes
635:   // (`purchase_orders.arrival_id`, `goods_receipts.arrival_id`) : aucune table du CRM n'est modifiée.
636:   router.use('/purchasing', createPurchasingRouter(db));
637:   // AYWEBs (§31) : section du back-office existant, jamais une seconde console.
638:   router.use('/aywebs', createAyWebsAdminRouter(db));
639:   // CRM 360 (E1/E2) : fiches relationnelles, contacts, relations, activités, tâches &
640:   // follow-ups, notes, issues/support, communications, timeline et tableau de bord —
641:   // surface additive `/api/admin/crm/*`, gardée par la matrice `crm360:*`.
642:   router.use('/crm', createCrmRouter(db));
643:   router.use('/finance', createFinanceRouter(db));
644:   router.use('/connections', createConnectionsRouter(db));
645:   // Back Office (P2.0): coquille + framework de ressources. Uniquement de la LECTURE : la
646:   // coquille décrit l'espace de travail (navigation, descripteurs, recherche, capacités) et ne
647:   // déplace aucune écriture. Le moteur générique s'y enregistre lui-même, source unique.
648:   router.use('/back-office', createBackOfficeRouter(db));
```

```text
1280:   router.get('/dashboard', requireAdmin(db, 'dashboard:read'), (req, res) => {
1281:     res.set('Cache-Control', 'private, no-store');
1282:     if (!hasPermission(admin(req).role, 'commerce:read')) return res.json({ success: true, data: { scope: 'workspace' } });
1283:     const range = Math.min(Math.max(Number(req.query.days) || 30, 7), 365);
1284:     const since = new Date(Date.now() - range * 86400000).toISOString();
1285:     const previousSince = new Date(Date.now() - range * 2 * 86400000).toISOString();
1286:     const metrics = db.get<any>(`SELECT COUNT(*) orders, COALESCE(SUM(total_tnd),0) revenue,
1287:       COUNT(DISTINCT customer_id) customers, COALESCE(AVG(total_tnd),0) average_basket
1288:       FROM orders WHERE created_at>=? AND status!='CANCELLED'`, since);
1289:     const previous = db.get<any>(`SELECT COUNT(*) orders, COALESCE(SUM(total_tnd),0) revenue,
1290:       COUNT(DISTINCT customer_id) customers, COALESCE(AVG(total_tnd),0) average_basket
1291:       FROM orders WHERE created_at>=? AND created_at<? AND status!='CANCELLED'`, previousSince, since);
1292:     const arrivals = db.all<any>(`SELECT type,COUNT(*) count FROM arrivals WHERE status='ACTIVE' AND expected_arrival_at>? GROUP BY type`, new Date().toISOString());
1293:     const statuses = db.all<any>('SELECT status,COUNT(*) count FROM orders GROUP BY status ORDER BY count DESC');
1294:     const daily = db.all<any>(`SELECT substr(created_at,1,10) date,COUNT(*) orders,ROUND(SUM(total_tnd),2) revenue
1295:       FROM orders WHERE created_at>=? AND status!='CANCELLED' GROUP BY substr(created_at,1,10) ORDER BY date`, since);
1296:     const sources = db.all<any>(`SELECT source,COUNT(*) orders,ROUND(SUM(total_tnd),2) revenue FROM orders
1297:       WHERE created_at>=? AND status!='CANCELLED' GROUP BY source ORDER BY orders DESC`, since);
1298:     const recentOrders = db.all<any>(`SELECT o.id,o.order_number,o.status,o.payment_status,o.total_tnd,o.created_at,COALESCE(NULLIF(o.recipient_name,''),c.name) customer_name
1299:       FROM orders o JOIN customers c ON c.id=o.customer_id ORDER BY o.created_at DESC LIMIT 8`);
1300:     const ratio = (current: number, before: number) => before ? Math.round(((current - before) / before) * 1000) / 10 : null;
1301:     res.json({ success: true, data: {
1302:       range,
1303:       metrics: {
1304:         orders: Number(metrics.orders), revenue: Number(metrics.revenue), customers: Number(metrics.customers), averageBasket: Number(metrics.average_basket),
1305:         changes: { orders: ratio(metrics.orders, previous.orders), revenue: ratio(metrics.revenue, previous.revenue), customers: ratio(metrics.customers, previous.customers), averageBasket: ratio(metrics.average_basket, previous.average_basket) },
1306:         activeStandardArrivals: Number(arrivals.find((row) => row.type === 'STANDARD')?.count || 0),
1307:         activeExpressArrivals: Number(arrivals.find((row) => row.type === 'EXPRESS')?.count || 0),
1308:       }, statuses, daily, sources, recentOrders,
1309:       // Le parcours d'achat, posé sur le même écran que les chiffres de vente : c'est la
1310:       // seule façon qu'une fuite (caisse ouverte / commande non conclue) soit vue au moment
1311:       // où l'on regarde les résultats, plutôt que découverte par un client mécontent.
1312:       funnel: funnelSummary(db, range),
1313:       aywebs: ayWebsAnalyticsSummary(db, range),
1314:     } });
1315:   });
1316: 
1317:   router.get('/aywebs/analytics', requireAdmin(db, 'commerce:read'), (req, res) => {
1318:     res.json({ success: true, data: ayWebsAnalyticsSummary(db, Math.min(Math.max(Number(req.query.days) || 30, 1), 365)) });
```

```text
2259:   router.get('/reports/finance', requireAdmin(db, 'reports:read'), (req, res) => {
2260:     const today = new Date().toISOString().slice(0, 10);
2261:     const monthStart = `${today.slice(0, 7)}-01`;
2262:     const from = datePattern.test(String(req.query.from || '')) ? String(req.query.from) : monthStart;
2263:     const to = datePattern.test(String(req.query.to || '')) ? String(req.query.to) : today;
2264:     if (from > to) return res.status(400).json({ success: false, error: 'Plage de dates invalide.' });
2265:     res.json({ success: true, data: db.getFinancialReport(from, to) });
2266:   });
2267:   router.get('/expenses', requireAdmin(db, 'reports:read'), (req, res) => {
2268:     const from = datePattern.test(String(req.query.from || '')) ? String(req.query.from) : undefined;
2269:     const to = datePattern.test(String(req.query.to || '')) ? String(req.query.to) : undefined;
2270:     res.json({ success: true, data: db.listExpenses(from, to) });
```

## M03 — src/back-office/resources.ts
SHA256: `8ab18ac213be5ef1c4e0e4f78668ed85ae1d52633fac14c5063c76554db7b96c`

```text
16:  *  • aucun chemin d'API inventé : `api.prefix` est le préfixe déjà servi (`/products`,
17:  *    `/catalogue/products`, `/core/employees`, `/arrival-ingestion`…) ;
18:  *  • aucun second système d'autorisation : `navPermission` est exactement la permission legacy
19:  *    qui gouverne l'entrée de navigation aujourd'hui (parité stricte, y compris les aberrations
20:  *    connues comme `settings` en `content:read` — corrigées par une donnée, pas par du code),
21:  *    et `permissions` sont des clés `module:action` résolues par `can()` (src/erp-core/permissions.ts) ;
22:  *  • aucun deep-link perdu : `section` + `aliases` couvrent les 39 identifiants `?section=`
23:  *    réellement atteignables aujourd'hui (37 dans la nav + `hero` et `stories` hors nav) ;
24:  *  • `arrival-ingestion` est déclaré, jamais redistribué.
25:  */
```

```text
59:   if (!frameworkConfigs) throw new Error('back-office: aucune ressource du moteur enregistrée — `registerFrameworkResources` doit être appelé au montage du router admin.');
60:   return frameworkConfigs;
61: }
62: 
```

```text
520:     key: 'aywebs.purchase_queue', label: 'Achats AYWEBs', singular: 'achat AYWEBs', module: 'aywebs', domain: 'COMMERCE',
521:     description: 'Commandes payées à acheter chez le marchand : lien du produit, informations du client, puis confirmation ou échec. Aucun achat automatique sans intégration.',
522:     navPermission: 'commerce:read',
523:     permissions: { list: 'sales:read', view: 'sales:read', edit: 'sales:write', approve: 'sales:write' },
524:     section: 'aywebs-purchases', nav: { group: 'Commerce', order: 215, icon: 'Package' },
525:     surface: 'custom', component: 'AyWebsPurchaseQueuePage', api: { prefix: '/aywebs/orders', kind: 'module' },
526:     columns: [
527:       { key: 'order_number', label: 'Référence', render: 'code', sortable: true },
528:       { key: 'status', label: 'Statut', render: 'status', sortable: true },
529:       { key: 'purchase_due_at', label: 'Échéance interne', render: 'datetime', sortable: true },
530:     ],
531:     fields: [],
532:     actions: ['list', 'view', 'edit', 'approve'],
533:     audit: { module: 'AYWEBS', resourceType: 'order' },
534:     notes: 'File des achats AYWEBs : les actions passent par les routes /api/admin/aywebs/orders/:id/purchase/*.',
535:   },
```

```text
600:   },
601:   {
602:     key: 'catalog.pricing', label: 'Prix & taux', singular: 'réglage de prix', module: 'catalog', domain: 'COMMERCE',
603:     description: 'Taux de conversion, douane par catégorie, frais — source de vérité des recalculs produits.',
604:     navPermission: 'commerce:read', permissions: { view: 'catalog:read', edit: 'catalog:write' },
605:     section: 'pricing', nav: { group: 'Commerce', order: 270, icon: 'Calculator' },
606:     surface: 'custom', component: 'PricingPage', api: { prefix: '/pricing', kind: 'generic' },
607:     columns: [], fields: [], actions: ['view', 'edit'], audit: { module: 'PRICING', resourceType: 'pricing_config' },
608:   },
609:   {
610:     key: 'catalog.promos', label: 'Promotions & offres', singular: 'règle promo', module: 'catalog', domain: 'COMMERCE',
611:     description: 'Moteur de promotions : grille jour de la semaine + règles catégorie/produit, plafonnées par le plancher de commission.',
612:     navPermission: 'commerce:read', permissions: { view: 'catalog:read', edit: 'catalog:write' },
613:     section: 'promos', nav: { group: 'Commerce', order: 271, icon: 'Tag' },
614:     surface: 'custom', component: 'PromosPage', api: { prefix: '/promos', kind: 'generic' },
615:     columns: [], fields: [], actions: ['view', 'edit'], audit: { module: 'PRICING', resourceType: 'promo_rules' },
616:   },
617:   {
618:     key: 'crm.arrival', label: 'Arrivals CRM', singular: 'arrivage', module: 'crm', domain: 'CRM',
619:     description: 'Ingestion d’arrivages : documents, extraction IA, revue, classification, cartons, expédition vers Warehouse Core.',
620:     navPermission: 'commerce:read',
621:     // Aucune clé ERP déclarée volontairement : le CRM est gated `commerce:*` en legacy et ne
622:     // possède pas encore de grants `crm:*`. Prétendre le contraire griserait des boutons valides.
623:     permissions: {},
624:     section: 'arrival-ingestion', nav: { group: 'Commerce', order: 240, icon: 'Package' },
625:     surface: 'custom', component: 'ArrivalIngestionPage', api: { prefix: '/arrival-ingestion', kind: 'module' },
626:     columns: [], fields: [], actions: ['list', 'view', 'create', 'edit', 'assign'],
627:     audit: { module: 'ARRIVAL_INGESTION', resourceType: 'crm_arrival' },
628:     notes: 'Intouchable en P2.0 : logique, tables, 45 routes et codes d’erreur restent tels quels. Seule la coquille entoure l’écran.',
629:   },
630:   {
631:     key: 'sales.order', label: 'Commandes', singular: 'commande', module: 'sales', domain: 'COMMERCE',
632:     description: 'OMS : statuts, acomptes, livraison, factures liées. Machine à états encore déclarée dans le handler (→ P2.3).',
633:     navPermission: 'commerce:read',
634:     permissions: { list: 'sales:read', view: 'sales:read', edit: 'sales:write', approve: 'sales:write', export: 'reports:read' },
635:     section: 'orders', nav: { group: 'Commerce', order: 210, icon: 'Package' },
636:     surface: 'custom', component: 'OrdersPage', api: { prefix: '/orders', kind: 'generic' },
637:     columns: [
638:       { key: 'order_number', label: 'Référence', render: 'code', sortable: true },
639:       { key: 'status', label: 'Statut', render: 'status' }, { key: 'payment_status', label: 'Paiement', render: 'status' },
640:       { key: 'deposit_status', label: 'Acompte', render: 'status' }, { key: 'governorate', label: 'Gouvernorat' },
641:       { key: 'total_tnd', label: 'Total', render: 'money' }, { key: 'created_at', label: 'Créée le', render: 'datetime', sortable: true },
642:     ],
643:     fields: [{ key: 'status', label: 'Statut', type: 'select', required: true }, { key: 'tracking_no', label: 'Numéro de suivi', type: 'text' }],
644:     actions: ['list', 'view', 'edit', 'approve', 'export'], statusField: 'status', statusVocabulary: 'sales.order',
645:     audit: { module: 'ORDERS', resourceType: 'order' },
```

```text
756:     key: 'finance.reports', label: 'Rapports', singular: 'rapport', module: 'reports', domain: 'ERP',
757:     description: 'Rapports financiers et export CSV (la lecture de l’export est auditée depuis P0).',
758:     navPermission: 'reports:read', permissions: { view: 'reports:read', export: 'reports:read' },
759:     section: 'reports', nav: { group: 'Commerce', order: 280, icon: 'ChartLine' },
760:     surface: 'custom', component: 'ReportsPage', api: { prefix: '/reports/finance', kind: 'generic' },
761:     columns: [], fields: [], actions: ['view', 'export'], audit: { module: 'REPORTS', resourceType: 'financial_report' },
```

```text
862:     key: 'crm360.dashboard', label: 'Tableau de bord relationnel', singular: 'indicateur', module: 'crm360', domain: 'CRM',
863:     description: 'KPI du module relationnel (E2) : clients actifs, tâches en retard, issues vivantes — calculés sur les vraies données.',
864:     navPermission: 'commerce:read', permissions: { view: 'commerce:read' },
865:     section: 'crm-dashboard', nav: { group: 'CRM', order: 10, icon: 'ChartLine' },
866:     surface: 'custom', component: 'CrmDashboardPage', api: { prefix: '/crm/dashboard', kind: 'module' },
867:     columns: [], fields: [], actions: ['view'], audit: { module: 'CRM', resourceType: 'dashboard' },
868:   },
869:   {
870:     key: 'crm360.party', label: 'Fiches clients & partenaires', singular: 'fiche relationnelle', module: 'crm360', domain: 'CRM',
871:     description: 'Fiche relationnelle (Party) : une identité, un historique, des prochaines actions — refus de doublon et archivage terminal tracés.',
872:     navPermission: 'commerce:read',
873:     permissions: { list: 'commerce:read', view: 'commerce:read', create: 'orders:write', edit: 'orders:write', delete: 'orders:write' },
874:     section: 'crm-parties', nav: { group: 'CRM', order: 20, icon: 'User' },
875:     surface: 'custom', component: 'CrmPartiesPage', api: { prefix: '/crm/parties', kind: 'module' },
876:     columns: [], fields: [], actions: ['list', 'view', 'create', 'edit', 'delete'],
877:     statusField: 'status', statuses: ['ACTIVE', 'INACTIVE', 'ARCHIVED'], statusVocabulary: 'crm.party',
878:     audit: { module: 'CRM', resourceType: 'party' },
879:     notes: 'Les écritures restent soumises aux grants ERP `crm360:<action>` ; l’écran lit les capacités réelles via `/crm/meta`. L’archivage (terminal, action `crm360:archive`) est exposé par l’écran sous le bouton « Archiver » ; la clé déclarative `delete` ci-dessus n’est qu’un libellé du moteur générique, jamais une suppression physique.',
880:   },
881:   {
882:     key: 'crm360.contact', label: 'Contacts', singular: 'contact', module: 'crm360', domain: 'CRM',
883:     description: 'Interlocuteurs rattachés aux fiches — l’unicité téléphone/e-mail par fiche est une règle de base.',
884:     navPermission: 'commerce:read',
885:     permissions: { list: 'commerce:read', view: 'commerce:read', create: 'orders:write', edit: 'orders:write', delete: 'orders:write' },
886:     section: 'crm-contacts', nav: { group: 'CRM', order: 30, icon: 'MessageSquare' },
887:     surface: 'custom', component: 'CrmContactsPage', api: { prefix: '/crm/contacts', kind: 'module' },
888:     columns: [], fields: [], actions: ['list', 'view', 'create', 'edit', 'delete'], audit: { module: 'CRM', resourceType: 'contact' },
889:   },
890:   {
891:     key: 'crm360.activity', label: 'Activités', singular: 'activité', module: 'crm360', domain: 'CRM',
892:     description: 'Appels, rendez-vous, visites, e-mails : ce qui a réellement été fait ou reste à faire sur une fiche.',
893:     navPermission: 'commerce:read',
894:     permissions: { list: 'commerce:read', view: 'commerce:read', create: 'orders:write', edit: 'orders:write' },
895:     section: 'crm-activities', nav: { group: 'CRM', order: 40, icon: 'Calendar' },
896:     surface: 'custom', component: 'CrmActivitiesPage', api: { prefix: '/crm/activities', kind: 'module' },
897:     columns: [], fields: [], actions: ['list', 'view', 'create', 'edit'],
898:     statusField: 'status', statuses: ['OPEN', 'COMPLETED', 'CANCELLED'], statusVocabulary: 'crm.activity',
899:     audit: { module: 'CRM', resourceType: 'activity' },
900:   },
901:   {
902:     key: 'crm360.task', label: 'Tâches & suivis', singular: 'tâche', module: 'crm360', domain: 'CRM',
903:     description: 'Les prochaines actions : propriétaire, échéance, priorité — le retard se calcule, jamais ne se devine.',
904:     navPermission: 'commerce:read',
905:     permissions: { list: 'commerce:read', view: 'commerce:read', create: 'orders:write', edit: 'orders:write' },
906:     section: 'crm-tasks', nav: { group: 'CRM', order: 50, icon: 'Clipboard' },
907:     surface: 'custom', component: 'CrmTasksPage', api: { prefix: '/crm/tasks', kind: 'module' },
908:     columns: [], fields: [], actions: ['list', 'view', 'create', 'edit'],
909:     statusField: 'status', statuses: ['OPEN', 'IN_PROGRESS', 'WAITING', 'COMPLETED', 'CANCELLED'], statusVocabulary: 'crm.task',
910:     audit: { module: 'CRM', resourceType: 'task' },
911:   },
912:   {
913:     key: 'crm360.issue', label: 'Issues & réclamations', singular: 'dossier', module: 'crm360', domain: 'CRM',
914:     description: 'Dossiers support rattachés aux fiches — la résolution s’écrit, la clôture se trace.',
915:     navPermission: 'commerce:read',
916:     permissions: { list: 'commerce:read', view: 'commerce:read', create: 'orders:write', edit: 'orders:write' },
917:     section: 'crm-issues', nav: { group: 'CRM', order: 60, icon: 'Bell' },
918:     surface: 'custom', component: 'CrmIssuesPage', api: { prefix: '/crm/issues', kind: 'module' },
919:     columns: [], fields: [], actions: ['list', 'view', 'create', 'edit'],
920:     statusField: 'status', statuses: ['OPEN', 'IN_PROGRESS', 'WAITING', 'RESOLVED', 'CLOSED'], statusVocabulary: 'crm.issue',
```

```text
925: /** Nav : un seul endroit au monde déclare ce que voit un administrateur (groupes, ordre, icônes). */
926: export const BACK_OFFICE_GROUP_ORDER = ['Vue générale', 'Contenu', 'Catalogue', 'Commerce', 'CRM', 'ERP', 'Système'] as const;
927: 
928: export const BACK_OFFICE_DOMAINS: ReadonlyArray<{ key: BackOfficeDomain; label: string; description: string; order: number }> = [
929:   { key: 'ERP', label: 'ERP', description: 'Cœur, identité, réglages, rapports', order: 10 },
930:   { key: 'COMMERCE', label: 'Commerce', description: 'Catalogue, ventes, finance, expéditions', order: 20 },
931:   { key: 'CRM', label: 'CRM', description: 'Arrivages, clients, support', order: 30 },
932:   { key: 'CONTENT', label: 'Contenu', description: 'Site, éditorial, campagnes', order: 40 },
933: ];
934: 
935: let cache: BackOfficeResourceDescriptor[] | null = null;
936: 
937: /** Registre complet, dérivé une seule fois par processus. */
938: export function resourceDescriptors(): BackOfficeResourceDescriptor[] {
939:   if (cache) return cache;
940:   const framework = Object.entries(frameworkResourceConfigs()).map(([name, config]) => descriptorFromLegacyConfig(name, config));
941:   cache = [...framework, ...CUSTOM_RESOURCES];
```

## M04 — src/back-office/navigation.ts
SHA256: `4873cedee32ab9a5acd7941eab32a30af6c3004adb455a6ac8acba567bb569d7`

```text
65:   if (!role) return false;
66:   const { module: permissionModule, action } = splitPermission(item.navPermission);
67:   if (hasPermission(role as AdminRole, item.navPermission as AdminPermission)) return true;
68:   // Un rôle peut n'avoir que le grant ERP (pas la chaîne legacy) : la navigation le suit,
69:   // sans jamais rien verrouiller de plus que ce que la route appliquera.
70:   const decision = can(db, role, { module: item.permissionModule ?? permissionModule, action, resourceType: null });
71:   return decision.allowed;
72: }
73: 
74: /** Payload complet de navigation pour un rôle donné (mis en cache par rôle pendant 30 s). */
75: export function backOfficeNavigation(db: QatafoDatabase, role: AdminRole | string | null | undefined): BackOfficeNavigation {
76:   const descriptors = resourceDescriptors();
77:   const items: BackOfficeNavItem[] = [];
78:   for (const descriptor of descriptors) {
79:     if (!descriptor.nav) continue;
80:     items.push({
81:       section: descriptor.section,
82:       label: descriptor.label,
83:       description: descriptor.description,
84:       icon: descriptor.nav.icon,
85:       group: descriptor.nav.group,
86:       domain: descriptor.domain,
87:       moduleKey: descriptor.module,
88:       moduleStatus: ERP_MODULES.find((module) => module.key === descriptor.module)?.status ?? 'legacy',
89:       surface: descriptor.surface,
90:       ...(descriptor.component ? { component: descriptor.component } : {}),
91:       navPermission: descriptor.navPermission,
92:       permitted: canSeeSection(db, role, { navPermission: descriptor.navPermission, module: descriptor.module, permissionModule: descriptor.permissionModule }),
93:       ...(descriptor.canonicalOf ? { canonicalOf: descriptor.canonicalOf } : {}),
94:     });
95:   }
96: 
97:   const groups: BackOfficeGroup[] = BACK_OFFICE_GROUP_ORDER.map((label) => {
98:     const inGroup = items.filter((item) => item.group === label).sort((a, b) => {
99:       const order = (item: BackOfficeNavItem) => {
100:         const descriptor = descriptors.find((candidate) => candidate.section === item.section);
101:         return descriptor?.nav?.order ?? 9999;
102:       };
103:       return order(a) - order(b);
104:     });
105:     return { label, domain: inGroup[0]?.domain ?? 'ERP', items: inGroup };
106:   });
107: 
108:   const visibleGroups = groups.map((group) => ({ ...group, items: group.items.filter((item) => item.permitted) })).filter((group) => group.items.length > 0);
109: 
110:   const modulesWithScreens = new Set(descriptors.map((descriptor) => descriptor.module));
111:   const roadmap = ERP_MODULES
112:     .filter((module) => module.status === 'planned' && !modulesWithScreens.has(module.key))
113:     .map((module) => ({ key: module.key, label: module.label, module: module.key, status: module.status, description: module.description ?? '' }));
114: 
115:   const domains = BACK_OFFICE_DOMAINS.map((domain) => {
```

## M05 — src/erp-core/modules.ts
SHA256: `56d915cfdbeb00b1ebec170c761a4017987c165dfa09742027a286123282a3d3`

```text
16:  * roadmap without creating empty pages.
17:  */
18: export type ErpModuleStatus = 'active' | 'legacy' | 'planned';
19: 
20: export interface ErpModuleDefinition {
21:   key: string;
22:   label: string;
23:   /** Stable grouping used by the back-office navigation. */
24:   section: 'CORE' | 'OPERATIONS' | 'FINANCE' | 'CONTENT' | 'SYSTEM';
25:   status: ErpModuleStatus;
26:   /** Base permission name from the existing system (never invented). */
27:   basePermission: string;
28:   /** Route prefix under /api/admin. */
29:   apiPrefix?: string;
30:   /** Section id of the existing AdminApp navigation. */
31:   adminSection?: string;
32:   description?: string;
33: }
34: 
35: export const ERP_MODULES: readonly ErpModuleDefinition[] = [
36:   // ---- ERP Core (built in P1) ----
37:   { key: 'core', label: 'ERP Core', section: 'CORE', status: 'active', basePermission: 'dashboard:read', apiPrefix: '/core', adminSection: 'core', description: 'Registre des modules, environnements, événements' },
38:   { key: 'employees', label: 'Employés', section: 'CORE', status: 'active', basePermission: 'users:write', apiPrefix: '/core/employees', adminSection: 'employees', description: 'Identité employée, code EMP-, rattachements' },
39:   { key: 'organization', label: 'Organisation', section: 'CORE', status: 'active', basePermission: 'users:write', apiPrefix: '/core/organization', adminSection: 'organization', description: 'Organisation, succursales, départements, équipes' },
40:   { key: 'permissions', label: 'Rôles & permissions', section: 'CORE', status: 'active', basePermission: 'users:write', apiPrefix: '/core/permissions', adminSection: 'permissions', description: 'Moteur module:action:resource:scope, sans remplacer les rôles actuels' },
41:   { key: 'audit', label: 'Journal d’audit', section: 'CORE', status: 'active', basePermission: 'audit:read', apiPrefix: '/core/audit', adminSection: 'audit-core', description: 'Un seul système d’audit pour tous les modules' },
42: 
43:   // ---- Existing capabilities, now declared as modules ----
44:   { key: 'crm', label: 'CRM / Arrivals', section: 'OPERATIONS', status: 'active', basePermission: 'commerce:read', apiPrefix: '/arrival-ingestion', adminSection: 'arrival-ingestion', description: 'Arrivages, sources, extraction IA, classification, expéditions' },
45:   { key: 'sales', label: 'Ventes & commandes', section: 'OPERATIONS', status: 'legacy', basePermission: 'commerce:read', adminSection: 'orders', description: 'OMS existant (orders/order_items/deliveries)' },
46:   { key: 'customers', label: 'Clients', section: 'OPERATIONS', status: 'legacy', basePermission: 'commerce:read', adminSection: 'customers', description: 'Fiches clients CRM + comptes clients' },
47:   // CRM 360 (E1) — le domaine relationnel (Party/Contact/…). Distingué de `crm` (arrivages)
48:   // pour ne jamais mélanger la gestion de relation et la machine d'ingestion logistique.
49:   { key: 'crm360', label: 'CRM 360', section: 'OPERATIONS', status: 'active', basePermission: 'commerce:read', apiPrefix: '/crm', description: 'Fiches relationnelles, contacts, activités, tâches & follow-ups, notes, issues, communications — module relationnel' },
50:   { key: 'catalog', label: 'Catalogue', section: 'OPERATIONS', status: 'active', basePermission: 'content:read', apiPrefix: '/catalogue', adminSection: 'products', description: 'P2.1 — produit canonique, variantes/SKU, arborescence de catégories, marques, médias, attributs' },
51:   // GLOBAL DISCOVERY — la plateforme n'est plus construite autour d'une liste fermée
52:   // de boutiques : les sources du web mondial (marketplaces, marchands, marques,
53:   // boutiques locales) et les marchés sont des registres administrables.
54:   { key: 'discovery', label: 'Découverte globale', section: 'OPERATIONS', status: 'active', basePermission: 'content:read', apiPrefix: '/discovery-sources', adminSection: 'discovery-sources', description: 'Registre des sources et couche marchés — GLOBAL DISCOVERY, source-agnostic' },
55:   { key: 'inventory', label: 'Stock', section: 'OPERATIONS', status: 'active', basePermission: 'commerce:read', apiPrefix: '/inventory', adminSection: 'inventory', description: 'P2.2 — lignes de stock par emplacement, journal de mouvements append-only, inventaires physiques avec validation' },
56:   { key: 'purchasing', label: 'Achats', section: 'OPERATIONS', status: 'active', basePermission: 'commerce:read', apiPrefix: '/purchasing', adminSection: 'purchasing', description: 'P2.3 — fournisseurs, commandes d’achat avec approbation, réceptions partielles et mouvements de stock' },
57:   { key: 'shipping', label: 'Expéditions', section: 'OPERATIONS', status: 'legacy', basePermission: 'commerce:read', adminSection: 'orders', description: 'Livraisons client + cartons CRM' },
58:   // AYWEBs (Master Order §31) : domaine de premier niveau, rattaché au back-office
59:   // existant. `active` = ce qui est pilotable aujourd'hui (boutiques, adaptateurs,
60:   // commandes, demandes, exceptions, paiements, audit) ; l'entrepôt, le groupement
61:   // et l'expédition internationale arrivent en phases 6-8 et le disent (§48).
62:   { key: 'aywebs', label: 'AYWEBs', section: 'OPERATIONS', status: 'active', basePermission: 'commerce:read', apiPrefix: '/aywebs', adminSection: 'dashboard', description: 'Achat sur le web mondial : boutiques, adaptateurs, panier AYWEBs, commandes, demandes avec URL, exceptions, paiements, audit' },
63: 
64:   { key: 'finance', label: 'Finance', section: 'FINANCE', status: 'legacy', basePermission: 'payments:write', adminSection: 'reports', description: 'Paiements, transactions, justificatifs, factures, dépenses' },
65:   { key: 'accounting', label: 'Comptabilité', section: 'FINANCE', status: 'planned', basePermission: 'reports:read', description: 'Plan comptable, écritures, périodes — P10' },
66: 
67:   { key: 'cms', label: 'CMS', section: 'CONTENT', status: 'legacy', basePermission: 'content:read', adminSection: 'arrivals', description: 'Contenu, hero, blocks, trust bar, social, magazine — reste dans /admin' },
68:   { key: 'marketing', label: 'Marketing', section: 'CONTENT', status: 'legacy', basePermission: 'content:read', adminSection: 'promotions', description: 'Promotions et campagnes' },
69:   { key: 'support', label: 'Support', section: 'CONTENT', status: 'legacy', basePermission: 'commerce:read', adminSection: 'assistant-support', description: 'Tickets de l’assistant' },
70:   { key: 'reports', label: 'Rapports', section: 'FINANCE', status: 'legacy', basePermission: 'reports:read', adminSection: 'reports', description: 'Rapports financiers, export CSV' },
71:   { key: 'automation', label: 'Automatisation', section: 'SYSTEM', status: 'planned', basePermission: 'settings:write', description: 'Workflows, règles, jobs — P9' },
72: 
73:   { key: 'settings', label: 'Paramètres', section: 'SYSTEM', status: 'legacy', basePermission: 'settings:write', adminSection: 'settings' },
74:   { key: 'users', label: 'Comptes administrateur', section: 'SYSTEM', status: 'legacy', basePermission: 'users:write', adminSection: 'users', description: 'admin_users : comptes de connexion (conservés tels quels)' },
75: ] as const;
76: 
```

## M06 — client/src/admin/back-office/workspaces.ts
SHA256: `cf153016fdf70e2af4e1ced19082158a9b18fecb1cf3ca3b289f222a19b01804`

```text
7: export const officeText = (lang: OfficeLanguage, fr: string, ar: string) => lang === 'ar' ? ar : fr;
8: 
9: // Presentation only: membership never creates a route/grant. The server payload is
10: // still the only source of visible destinations, and unclassified screens stay reachable.
11: const workspaces: Array<{ key: OfficeWorkspaceKey; fr: string; ar: string; sections: string[] }> = [
12:   { key: 'overview', fr: 'Vue générale', ar: 'نظرة عامة', sections: ['dashboard'] },
13:   { key: 'crm', fr: 'Clients & relations', ar: 'العملاء والعلاقات', sections: [
14:     'crm-dashboard', 'customers', 'crm-parties', 'crm-contacts', 'crm-activities', 'crm-tasks', 'crm-issues',
15:     'assistant-support', 'lens-requests', 'arrival-ingestion',
16:   ] },
17:   { key: 'erp', fr: 'Ventes & ressources', ar: 'المبيعات والموارد', sections: [
18:     'orders', 'aywebs-purchases', 'catalogue-products', 'catalogue-categories', 'catalogue-brands', 'inventory',
19:     'inventory-movements', 'inventory-stocktakes', 'purchasing', 'purchasing-orders', 'purchasing-receipts',
20:     'pricing', 'promos', 'erp-employees', 'erp-organization',
21:   ] },
22:   { key: 'finance', fr: 'Finance & contrôle', ar: 'المالية والرقابة', sections: ['reports'] },
23:   { key: 'cms', fr: 'Contenus & apparence', ar: 'المحتوى والمظهر', sections: [
24:     'zayrovi-news', 'zayrovi-highlights', 'news', 'magazine-agent', 'social', 'stories', 'hero', 'home-featured', 'home-sections', 'public-nav',
25:     'lens-section', 'arrivals', 'promotions', 'interface', 'design', 'products', 'brands',
26:   ] },
27:   { key: 'admin', fr: 'Administration', ar: 'الإدارة والصلاحيات', sections: [
28:     'users', 'erp-permissions', 'erp-audit', 'audit', 'erp-events', 'erp-environment', 'settings', 'assistant',
29:     'discovery-sources', 'discovery-markets', 'lens-lab', 'ai-discovery',
30:   ] },
31: ];
32: 
33: export function buildOfficeWorkspaces(groups: BackOfficeNavigation['groups']) {
34:   const remaining = new Map(groups.flatMap(group => group.items).filter(item => item.permitted).map(item => [item.section, item]));
35:   const organized = workspaces.map(({ sections, ...workspace }) => ({ ...workspace, items: sections.flatMap(section => {
36:     const item = remaining.get(section);
37:     remaining.delete(section);
38:     return item ? [item] : [];
39:   }) }));
40:   if (remaining.size) organized.push({ key: 'other', fr: 'Autres outils', ar: 'أدوات أخرى', items: [...remaining.values()] });
```

```text
63:   'erp-environment': 'Centre des modules', orders: 'Commandes & factures', reports: 'Rapports & transactions', 'home-sections': 'Sections de l’accueil historique', 'public-nav': 'Navigation de l’interface historique',
64: };
65: 
66: export function officeItemLabel(item: Pick<BackOfficeNavItem, 'section' | 'label'>, lang: OfficeLanguage) {
67:   return (lang === 'ar' ? arabic[item.section] : french[item.section]) ?? item.label;
68: }
```

## M07 — client/src/admin/back-office/BackOfficeShell.tsx
SHA256: `15e1150713e96e1d1f025b84637b39d080fedbbac702b48ae957bced41fb609d`

```text
60: }> = ({ identity, onLogout, renderPage }) => {
61:   const { context, navigation, resources, loading, error, retry, descriptorFor } = useBackOffice();
62:   // Garde d'environnement : le rendu serveur (tests, pré-rendu) n'a pas d'URL — la coquille
63:   // démarre alors sur le tableau de bord, sans jamais lever d'exception.
64:   const initialParams = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
65:   const initialSection = initialParams.get('section')
66:     || (typeof window === 'undefined' ? null : sectionFromAdminPath(window.location.pathname))
67:     || 'dashboard';
68:   const [section, setSection] = useState(initialSection);
69:   const [requestedReview, setRequestedReview] = useState(initialParams.get('request') || '');
70:   // `?focus=` ; les anciens liens « Nouvelle commande » portent `?order=`.
```

```text
106: 
107:   const can = useCallback((permission: string) => identity.permissions.includes(permission as never), [identity.permissions]);
108:   const navigate = useCallback((id: string, request?: string, focus?: string) => {
109:     setWorkspaceChoice(null); setSection(id); setRequestedReview(request || ''); setFocusedRecord(focus || ''); setMobile(false);
110:     const params = new URLSearchParams({ section: id });
111:     if (request) params.set('request', request);
112:     if (focus) params.set('focus', focus);
113:     pushUrlPreservingNavigation(`/admin?${params}`);
114:     if (id === 'arrival-ingestion') window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
115:   }, []);
116:   const openMagazineDraft = useCallback((draftId?: string) => { setPendingMagazineDraft(draftId || ''); navigate('news'); }, [navigate]);
117:   const clearPendingMagazineDraft = useCallback(() => setPendingMagazineDraft(''), []);
118: 
119:   useEffect(() => {
120:     const onPop = () => {
121:       setWorkspaceChoice(null);
122:       const params = new URLSearchParams(location.search);
123:       setSection(params.get('section') || sectionFromAdminPath(location.pathname) || 'dashboard');
124:       setRequestedReview(params.get('request') || '');
125:       setFocusedRecord(params.get('focus') || params.get('order') || '');
126:     };
127:     addEventListener('popstate', onPop);
```

```text
292:         </div>
293:         <nav aria-label={t('Écrans — espaces de travail', 'أقسام الإدارة')}>
294:           <p className="bo-rail-caption">{t('ESPACE DE TRAVAIL', 'مساحة العمل')}</p>
295:           {loading && <p className="bo-nav-state">{t('Chargement de la navigation…', 'جاري تحميل القائمة…')}</p>}
296:           {error && <p className="bo-nav-state is-error">{t('Navigation indisponible', 'القائمة غير متاحة')} · <button type="button" onClick={retry}>{t('Réessayer', 'عاود المحاولة')}</button></p>}
297:           {workspaces.map(group => group.key === 'overview' ? <div className="bo-office-overview" key={group.key}>{group.items.map(renderNavButton)}</div> : (
298:             <div className="bo-office-group" key={group.key} data-active={activeWorkspace?.key === group.key}>
299:               <button type="button" className="bo-office-module" aria-expanded={openWorkspace === group.key} aria-controls={`bo-group-${group.key}`}
300:                 aria-label={t(group.fr, group.ar)} title={t(group.fr, group.ar)} onClick={() => { if (compactRail) setCompactRail(false); setWorkspaceChoice({ section, key: compactRail || openWorkspace !== group.key ? group.key : null }); }}>
301:                 <OfficeIcon name={group.key} size="navigation" /><span>{t(group.fr, group.ar)}{['crm', 'erp', 'cms'].includes(group.key) && <> <small>{group.key.toUpperCase()}</small></>}</span><ChevronDown size={14} />
302:               </button>
303:               <ul id={`bo-group-${group.key}`} hidden={openWorkspace !== group.key}>
304:                 {group.items.filter(item => !isSecondaryOfficeScreen(item.section, item.canonicalOf)).map(item => <li key={item.section}>{renderNavButton(item)}</li>)}
305:                 {group.items.some(item => isSecondaryOfficeScreen(item.section, item.canonicalOf)) && <li><details className="office-legacy" key={section} open={group.items.some(item => item.section === activeItem?.section && isSecondaryOfficeScreen(item.section, item.canonicalOf)) || undefined}>
306:                   <summary>{t('Outils historiques', 'أدوات قديمة')}</summary>
307:                   <ul>{group.items.filter(item => isSecondaryOfficeScreen(item.section, item.canonicalOf)).map(item => <li key={item.section}>{renderNavButton(item)}</li>)}</ul>
308:                 </details></li>}
309:                 {connectedAccess?.teams.some(team => team === group.key) && <li><ConnectedButton onClick={() => { setConnectedTeam(group.key as ConnectedTeam); setMobile(false); }} /></li>}
310:               </ul>
```

## M08 — client/src/admin/back-office/framework.tsx
SHA256: `e040438fa15682802f18ee420155cd6a50aedc1fb9cb8f293179aabb9702dea9`

```text
171: 
172: /**
173:  * Deep link de section. `?section=…` reste la forme écrite par l'application ; la forme
174:  * `/admin/<section>` est acceptée en lecture (liens sortants, e-mails, favoris anciens) : elle
175:  * n'ajoute aucune route, elle ne fait qu'initialiser la même variable d'écran. La validation
176:  * « cette section est-elle permise ? » reste faite par la navigation serveur, pas ici.
177:  */
178: export function sectionFromAdminPath(pathname: string): string | null {
179:   const match = /^\/admin\/([a-z0-9][a-z0-9-]{0,40})$/.exec(pathname || '');
180:   return match ? match[1] : null;
181: }
182: 
```

## M09 — client/src/admin/AdminApp.tsx
SHA256: `a1da1f3c3dcf478a6fc137e2a0f6a7690b68b85968d9cc9f0a63604eb7fa8833`

```text
1132:  * navigation viennent maintenant de la coquille (deep links `?section=&request=` conservés).
1133:  */
1134: const AdminShell:React.FC<{user:UserIdentity;onLogout:()=>void}>=({user,onLogout})=>{
1135:   const { descriptorFor } = useBackOffice();
1136:   const renderSection=(ctx:BackOfficeRenderContext)=>{
1137:     const {section,requestedReview,focusedRecord,pendingMagazineDraft,openMagazineDraft,clearPendingMagazineDraft,can:has}=ctx;
1138:   let page:React.ReactNode;if(section==='dashboard')page=<DashboardPage navigate={ctx.navigate}/>;else if(section==='news')page=<MagazinePage canWrite={has('content:write')} pendingDraftId={pendingMagazineDraft||undefined} onPendingHandled={clearPendingMagazineDraft}/>;else if(section==='magazine-agent')page=<MagazineAgentPage canWrite={has('content:write')} onOpenMagazine={openMagazineDraft}/>;else if(section==='hero')page=<HeroSlidesManagePage canWrite={has('content:write')}/>;else if(section==='stories')page=<StoriesStudioPage canWrite={has('content:write')}/>;else if(resources[section])page=<ContentPage resource={section} canWrite={has(resources[section].permission)}/>;else if(section==='arrival-ingestion')page=<ArrivalIngestionPage canWrite={has('orders:write')} canManageStores={has('settings:write')} initialStatus={requestedReview}/>;else if(section==='orders')page=<OrdersPage canWrite={has('orders:write')} canPay={has('payments:write')} initialStatus={requestedReview||undefined} focusedId={focusedRecord||undefined}/>;else if(section==='lens-requests')page=<LensRequestsPage canWrite={has('orders:write')} requestedId={requestedReview||undefined}/>;else if(section==='assistant-support')page=<AssistantSupportPage canWrite={has('orders:write')} requestedId={focusedRecord || (requestedReview !== 'PENDING' ? requestedReview : undefined)} initialStatus={requestedReview === 'PENDING' ? 'PENDING' : undefined}/>;else if(section==='lens-section')page=<LensSectionPage canWrite={has('content:write')}/>;else if(section==='home-sections')page=<HomeSectionsPage canWrite={has('content:write')}/>;else if(section==='zayrovi-highlights')page=<ZayroviHighlightsStudio canWrite={has('content:write')}/>;else if(section==='zayrovi-news')page=<ZayroviNewsStudio canWrite={has('content:write')}/>;else if(section==='home-featured')page=<div className="admin-grid"><HomeFeaturedPage canWrite={has('content:write')}/><BlackFridayStudio canWrite={has('content:write')} canPrice={has('pricing:write')}/></div>;else if(section==='social')page=<SocialAdminPage canWrite={has('content:write')}/>;else if(section==='lens-lab')page=<LensLabPage/>;else if(section==='ai-discovery')page=<AiDiscoveryPage/>;else if(section==='customers')page=<CustomersPage canWrite={has('orders:write')}/>;else if(section==='pricing')page=<PricingPage canWrite={has('pricing:write')}/>;else if(section==='promos')page=<PromosPage canWrite={has('pricing:write')}/>;else if(section==='reports')page=<FinanceWorkspace navigate={ctx.navigate} canRead={has('reports:read')} canWrite={has('reports:write')} renderReports={() => <ReportsPage canWrite={has('reports:write')}/>}/>;else if(section==='interface')page=<InterfaceStudio canWrite={has('settings:write')}/>;else if(section==='design')page=<DesignPage canWrite={has('settings:write')}/>;else if(section==='settings')page=<SettingsPage canWrite={has('settings:write')}/>;else if(section==='users')page=<UsersPage/>;else if(section==='audit')page=<AuditPage/>;else if(section==='catalogue-products')page=<CatalogueProductsPage/>;else if(section==='catalogue-categories')page=<CatalogueCategoriesPage/>;else if(section==='catalogue-brands')page=<CatalogueBrandsPage/>;else if(section==='erp-employees')page=<ErpEmployeesPage canManage={has('users:write')}/>;else if(section==='erp-organization')page=<ErpOrganizationPage canManage={has('users:write')}/>;else if(section==='erp-permissions')page=<ErpPermissionsPage canManage={has('users:write')} role={user.role}/>;else if(section==='erp-audit')page=<ErpAuditPage onOpenLegacy={()=>ctx.navigate('audit')}/>;else if(section==='erp-events')page=<ErpEventsPage/>;else if(section==='erp-environment')page=<ErpEnvironmentPage canInspect={has('settings:read')} onNavigate={ctx.navigate}/>;
1139:     else if(section==='inventory')page=<InventoryStockPage/>;
1140:     else if(section==='inventory-movements')page=<InventoryMovementsPage/>;
1141:     else if(section==='inventory-stocktakes')page=<InventoryStocktakesPage/>;
1142:     // P2.3 — Achats : la liste des fournisseurs EST le descripteur serveur (ResourceWorkspace),
1143:     // les commandes et les réceptions sont des écrans métier qui appellent le même moteur.
1144:     else if(section==='purchasing')page=<PurchasingSuppliersPage/>;
1145:     else if(section==='purchasing-orders')page=<PurchasingOrdersPage/>;
1146:     else if(section==='purchasing-receipts')page=<PurchasingReceiptsPage/>;
1147:     else if(section==='aywebs-purchases')page=<AyWebsPurchaseQueuePage canWrite={has('orders:write')} canControlCapture={has('payments:write')} requestedId={requestedReview||undefined}/>;
1148:     // E5 — CRM 360 : tableau de bord + cinq écrans métier. La navigation reste `commerce:read`,
1149:     // chaque action d'écriture est décidée par l'écran lui-même via `/crm/meta` (grants `crm360:*`).
1150:     else if(section==='crm-dashboard')page=<CrmDashboardPage/>;
1151:     else if(section==='crm-parties')page=<CrmPartiesPage/>;
1152:     else if(section==='crm-contacts')page=<CrmContactsPage/>;
1153:     else if(section==='crm-activities')page=<CrmActivitiesPage/>;
1154:     else if(section==='crm-tasks')page=<CrmTasksPage/>;
1155:     else if(section==='crm-issues')page=<CrmIssuesPage/>;
1156:     // P2.2 — premier écran métier servi par `ResourceWorkspace` : la liste de stock n'a pas
1157:     // de page dédiée, elle EST le descripteur serveur (colonnes, tri, droits, audit).
1158:     else { const descriptor = descriptorFor(section); if (descriptor?.surface === 'framework') page = <ResourceWorkspace descriptor={descriptor} />; }
1159:     return page;
1160:   };
1161:   return <BackOfficeShell identity={user} onLogout={onLogout} renderPage={renderSection}/>;
1162: };
```

## M10 — client/src/admin/FinanceWorkspace.tsx
SHA256: `a13f3d40cfb6c6c2fed2e8ad1873e6ce511dac43169db91566db2885ed03335e`

```text
14: export function FinanceWorkspace({ navigate, canRead, canWrite, renderReports }: { navigate: BackOfficeRenderContext['navigate']; canRead: boolean; canWrite: boolean; renderReports: () => React.ReactNode }) {
15:   const t = useOfficeText();
16:   const [view, setView] = useState<'reports' | 'register' | 'gifts'>('reports');
17:   if (!canRead) return <p role="alert">{t('Ce module exige le droit de lecture des rapports.', 'القسم هذا يلزمو صلاحية قراءة التقارير.')}</p>;
18:   return <>
19:     <OfficeViewSwitch label={t('Vues de la finance', 'طرق عرض المالية')} value={view} onChange={setView} options={[
20:       { value: 'reports', icon: 'analytics', label: t('Rapports et dépenses', 'التقارير والمصاريف') },
21:       { value: 'register', icon: 'table', label: t('Registre des transactions', 'سجل المعاملات') },
22:       { value: 'gifts', icon: 'finance', label: t('Cartes cadeaux', 'بطاقات الهدايا') },
23:     ]} />
24:     {view === 'register' ? <TransactionRegister navigate={navigate} /> : view === 'gifts' ? <FinanceGiftCardLab canWrite={canWrite} /> : renderReports()}
25:   </>;
26: }
27: 
28: const DEFAULT_FILTERS = { days: '30', status: '', reference: '' };
29: 
30: function TransactionRegister({ navigate }: { navigate: BackOfficeRenderContext['navigate'] }) {
31:   const t = useOfficeText();
32:   const [draft, setDraft] = useState(DEFAULT_FILTERS);
33:   const [filter, setFilter] = useState({ ...DEFAULT_FILTERS, page: 1 });
34:   const [result, setResult] = useState<FinanceRegisterResult | null>(null);
35:   const [error, setError] = useState('');
36:   const [loading, setLoading] = useState(true);
37:   const [revision, setRevision] = useState(0);
38:   useEffect(() => {
39:     const controller = new AbortController();
40:     setLoading(true); setResult(null); setError('');
```

```text
47:   return <>
48:     <PageHeader title={t('Registre des transactions', 'سجل المعاملات')} eyebrow="ZAYROVI FINANCE"
49:       description={t('Consultez les tentatives enregistrées par date de création, sans modifier les paiements.', 'شوف محاولات الدفع المسجّلة حسب تاريخ الإنشاء، من غير تعديل الدفوعات.')} />
50:     <p className="bo-notice"><AlertCircle size={18} /><span>{t('Lecture seule : ce registre opérationnel ne représente ni le solde bancaire ni un rapprochement.', 'قراءة فقط: السجل هذا موش رصيد بنكي ولا مطابقة مع كشف حساب.')}</span></p>
51:     <section className="admin-list-card office-finance-register">
52:       <form onSubmit={event => { event.preventDefault(); setFilter({ ...draft, page: 1 }); }}>
53:         <OfficeListToolbar label={t('Filtres du registre', 'فلاتر السجل')} trailing={<>
54:           <Button type="button" variant="ghost" onClick={() => { setDraft(DEFAULT_FILTERS); setFilter({ ...DEFAULT_FILTERS, page: 1 }); }}>{t('Réinitialiser', 'فسّخ الفلاتر')}</Button>
55:           <Button type="submit" disabled={loading}>{t('Appliquer', 'طبّق')}</Button>
56:         </>}>
57:           <Field label={t('Référence exacte', 'المرجع الكامل')}><input dir="ltr" maxLength={80} pattern="[A-Za-z0-9_\\-]*" placeholder="TXN… / AYR…" value={draft.reference} onChange={event => setDraft({ ...draft, reference: event.target.value.trim() })} /></Field>
```

## M11 — src/finance/routes.ts
SHA256: `08a5297f833d47bade01a6a43ae198edf86239b65d019a56ef5015fac2b9b534`

```text
9: export function createFinanceRouter(db: QatafoDatabase) {
10:   const router = Router();
11:   router.use('/gift-card-specimens', createGiftCardLabRouter(db));
12:   router.get('/transactions', (req, res, next) => {
13:     res.set('Cache-Control', 'private, no-store');
14:     next();
15:   }, requireAdmin(db), (req, res) => {
16:     const actor = auditActorFromRequest(req);
17:     const auditOptions = { resourceType: 'payment_transaction', context: auditContextFromAdminRequest(req) };
18:     if (!hasPermission((req as typeof req & { admin: AdminIdentity }).admin.role, 'reports:read')) {
19:       recordAdminAudit(db, actor, 'ACCESS_DENIED', 'FINANCE', null, null, { screen: 'transaction-register' }, auditOptions);
20:       return res.status(403).json({ success: false, error: 'Vous ne disposez pas de cette permission.' });
21:     }
22:     const filter = parseRegisterQuery(req.query as Record<string, unknown>);
23:     if (!filter) return res.status(400).json({ success: false, error: 'Filtres du registre invalides.' });
24:     const data = readRegister(db, filter);
25:     recordAdminAudit(db, actor, 'ACCESS', 'FINANCE', null, null,
26:       { screen: 'transaction-register', page: filter.page, days: filter.days, rowCount: data.rows.length },
27:       auditOptions);
28:     return res.json({ success: true, data });
29:   });
30:   return router;
31: }
```

## M12 — src/aywebs/adminRoutes.ts
SHA256: `d39ce12a10b91d68a04781d609a593623df237963ad041a1b0441fe4297de8d9`

```text
111:   router.get('/overview', ...requireAyWebsAdmin(db, 'read'), wrap((req, res) => {
112:     const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
113:     const orders = db.all<any>(
114:       `SELECT status, COUNT(*) AS count, COALESCE(SUM(payable_tnd),0) AS amount
115:        FROM ayweb_orders WHERE created_at >= date('now', ?) GROUP BY status`, `-${days} days`,
116:     );
117:     const exceptions = db.all<any>(
118:       `SELECT COALESCE(exception_state,'NONE') AS state, COUNT(*) AS count FROM ayweb_orders
119:        WHERE exception_state IS NOT NULL AND created_at >= date('now', ?) GROUP BY exception_state ORDER BY count DESC`, `-${days} days`,
120:     );
121:     const blockedCartItems = db.get<{ count: number }>(
122:       `SELECT COUNT(*) AS count FROM ayweb_cart_items WHERE status!='ACTIVE' AND status!='REMOVED'`,
```

```text
233:   router.get('/orders', ...requireAyWebsAdmin(db, 'read'), wrap((req, res) => {
234:     const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
235:     const status = String(req.query.status || '').trim();
236:     const rows = status
237:       ? db.all<any>(`SELECT * FROM ayweb_orders WHERE status=? ORDER BY created_at DESC LIMIT ?`, status, limit)
238:       : db.all<any>(`SELECT * FROM ayweb_orders ORDER BY created_at DESC LIMIT ?`, limit);
239:     const orders = rows.map((row) => readAyWebsOrderById(db, String(row.id))).filter(Boolean);
240:     res.json({
241:       success: true,
242:       data: orders,
243:       pagination: { page: 1, page_size: limit, total: orders.length },
244:       statuses: ayWebsOrderMachine.states(),
245:     });
246:   }));
247: 
248:   router.get('/orders/:id', ...requireAyWebsAdmin(db, 'read'), wrap((req, res) => {
249:     const order = readAyWebsOrderById(db, String(req.params.id));
250:     if (!order) {
```

```text
269:   router.post('/orders/:id/purchase/start', ...requireAyWebsAdmin(db, 'write', 'order'), wrap((req, res) => {
270:     const order = startAyWebsPurchase(db, {
271:       orderId: String(req.params.id),
272:       actorType: 'admin',
273:       actorId: String((req as AyWebsAdminRequest).admin?.id || ''),
274:       requestId: String((req as any).requestId || ''),
275:     });
276:     res.json({ success: true, data: order });
277:   }));
278: 
279:   router.post('/orders/:id/purchase/confirm', ...requireAyWebsAdmin(db, 'approve', 'order'), wrap((req, res) => {
280:     const order = confirmAyWebsPurchase(db, {
281:       orderId: String(req.params.id),
282:       actorType: 'admin',
283:       actorId: String((req as AyWebsAdminRequest).admin?.id || ''),
284:       note: String(req.body?.note || ''),
285:       requestId: String((req as any).requestId || ''),
286:     });
287:     res.json({ success: true, data: order });
288:   }));
289: 
```

```text
453:   router.get('/events', ...requireAyWebsAdmin(db, 'read'), wrap((req, res) => {
454:     const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
455:     const eventName = String(req.query.event || '').trim();
456:     res.json({ success: true, data: listAyWebsDomainEvents(db, { limit, ...(eventName ? { eventName } : {}) }) });
457:   }));
458: 
459:   /* ---- Warehouse / Consolidation / Shipping : phases 6-8 (§48) ---- */
460:   const notImplemented = (what: string) => wrap((_req, res) => {
461:     res.status(501).json({
462:       success: false,
463:       code: 'NOT_IMPLEMENTED',
464:       error: `${what} n’est pas encore disponible : aucune donnée simulée n’est renvoyée.`,
465:       error_contract: {
466:         errorCode: 'NOT_IMPLEMENTED',
467:         userMessage: `${what} n’est pas encore disponible.`,
468:         technicalMessage: 'Master Order phases 6-8 : procurement physique, entrepôt, groupement, expédition',
469:         recoverable: false,
470:         retryAllowed: false,
471:         requiredAction: 'WAIT_FOR_REVIEW',
472:       },
473:     });
474:   });
475: 
476:   router.get('/warehouse', ...requireAyWebsAdmin(db, 'read'), notImplemented('Le suivi entrepôt AyWebs'));
477:   router.get('/consolidation', ...requireAyWebsAdmin(db, 'read'), notImplemented('Le groupement de colis AyWebs'));
478:   router.get('/shipping', ...requireAyWebsAdmin(db, 'read'), notImplemented('L’expédition internationale AyWebs'));
```

## M13 — src/aywebs/zayroviBridge.ts
SHA256: `1c164867991f7815ed7aa87a8c07394d2797dea19f49148d0c2f9cbc1797b3b3`

```text
1: import type { QatafoDatabase } from '../db/database';
2: import type { AddToCartRequest } from '../types';
3: import { createZayrovixPriceToken } from '../zayrovix/priceQuote';
4: import { recordFunnelEvent, funnelVisitorKey } from '../analytics/funnel';
5: import { findAyWebsStore } from '../../shared/aywebsStores';
6: import { ensureAyWebsSchema } from './schema';
7: import { AyWebsDomainError } from './errors';
8: import { writeAyWebsAudit, emitAyWebsEvent } from './events';
9: import { listAyWebsCartItems, readAyWebsCart, readAyWebsCartItem, type AyWebsCartItem } from './cart';
10: 
11: /**
12:  * AYWEBs → ZAYROVI : le pont (§2, §16).
13:  *
14:  * Le panier AYWEBs est ZAYROVI-propriétaire et distinct du panier marchand (§4),
15:  * mais ZAYROVI dispose déjà d'un panier, d'un checkout, d'un OMS et d'un système
16:  * de paiement éprouvés. Ce module est le SEUL chemin qui fait passer une ligne
17:  * AYWEBs dans le panier ZAYROVI existant — sans dupliquer ce panier et sans
18:  * court-circuiter ses gardes :
19:  *
20:  *  • le prix est signé avec le jeton de devis existant (`createZayrovixPriceToken`)
21:  *    car il provient d'une capture serveur vérifiée, exactement comme Lens ;
22:  *  • la porte de variante existante (`inspectVariantOrder`, appelée par
23:  *    `POST /api/cart/items`) continue de s'appliquer : AYWEBs n'affaiblit
24:  *    aucune garantie du panier ZAYROVI ;
25:  *  • l'identité SOURCE (boutique, URL, identifiant marchand) est conservée, et
26:  *    l'identité AYWEBs (AYWITEM-…) est portée dans la note de ligne pour que la
27:  *    revue opérationnelle retrouve la trace (§53).
28:  */
29: 
30: export interface AyWebsBridgeLine {
31:   aywebsItemId: string;
32:   aywebsItemNumber: string;
33:   cartItemId: string;
34:   store: string;
35:   title: string;
36:   quantity: number;
37:   priceTnd: number;
38:   /** Une ligne ZAYROVI portant la MÊME identité existait déjà. */
39:   duplicate: boolean;
40:   /**
41:    * `true` = la ligne existante a été SYNCHRONISÉE (quantité remise à celle du
42:    * panier AYWEBs). Jamais une seconde addition : transférer deux fois ne doit
43:    * pas doubler la quantité (défaut corrigé le 04/10/2026).
44:    */
45:   synced: boolean;
46: }
47: 
48: export interface AyWebsBridgeResult {
49:   moved: AyWebsBridgeLine[];
50:   skipped: Array<{ aywebsItemId: string; code: string; message: string }>;
51:   totalItemsCount: number;
52:   totalTnd: number;
53:   deliveryTnd: number;
54:   message: string;
55: }
56: 
57: export interface BridgeAyWebsCartInput {
58:   sessionId: string;
59:   accountId: string | null;
60:   /** Ne transférer que certaines lignes (défaut : toutes les lignes prêtes). */
61:   itemIds?: string[];
62:   requestId?: string | null;
63: }
64: 
65: /** Transfère les lignes AYWEBs prêtes dans le panier ZAYROVI existant. */
66: export function bridgeAyWebsCartToZayrovi(db: QatafoDatabase, input: BridgeAyWebsCartInput): AyWebsBridgeResult {
67:   ensureAyWebsSchema(db);
68:   const cart = readAyWebsCart(db, input.sessionId, input.accountId);
69:   if (!cart) throw new AyWebsDomainError('CART_EMPTY');
70: 
71:   const items = listAyWebsCartItems(db, cart.id);
72:   const selected = input.itemIds?.length
73:     ? items.filter((item) => input.itemIds!.includes(item.id))
74:     : items;
75:   if (!selected.length) throw new AyWebsDomainError('CART_EMPTY');
```

## M14 — src/erp-core/events.ts
SHA256: `66030ecfefbb257cb1872792255519d25d910e4831561f42f78d9f904c624751`

```text
1: /**
2:  * ZAYROVI ERP Core — Central event foundation (P1).
3:  *
4:  * No queue, no broker: an in-process typed bus plus a durable `erp_events`
5:  * record so that "what happened" is queryable before any consumer exists.
6:  * Consumers are registered at boot; the audit writer feeds domain events from
7:  * audited mutations so order/payment/content changes are observable today.
8:  */
9: import { randomUUID } from 'node:crypto';
10: import type { QatafoDatabase } from '../db/database';
11: 
12: export const ERP_EVENTS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS erp_events (
13:   id TEXT PRIMARY KEY,
14:   event_name TEXT NOT NULL,
15:   module_key TEXT NOT NULL,
16:   resource_type TEXT,
17:   resource_id TEXT,
18:   payload TEXT NOT NULL DEFAULT '{}',
19:   origin TEXT NOT NULL DEFAULT 'audit',
20:   created_at TEXT NOT NULL
21: );
22: CREATE INDEX IF NOT EXISTS idx_erp_events_name ON erp_events(event_name, created_at DESC);
23: CREATE INDEX IF NOT EXISTS idx_erp_events_resource ON erp_events(resource_type, resource_id, created_at DESC);`;
24: 
25: export interface ErpEvent {
```

```text
53:   try {
54:     db.run(`INSERT INTO erp_events (id,event_name,module_key,resource_type,resource_id,payload,origin,created_at)
55:       VALUES (?,?,?,?,?,?,?,?)`, `evt_${randomUUID()}`, String(event.name).slice(0, 80), String(event.module).slice(0, 40),
56:     event.resourceType ? String(event.resourceType).slice(0, 60) : null, event.resourceId ? String(event.resourceId).slice(0, 80) : null,
57:     JSON.stringify(event.payload ?? {}).slice(0, 20_000), 'audit', occurredAt);
58:   } catch { /* an event must never break a business transaction */ }
59:   for (const handler of handlers.get(event.name) ?? []) {
60:     try { handler({ ...event, occurredAt }); } catch { /* consumer isolation */ }
61:   }
62:   for (const handler of wildcardHandlers) {
63:     try { handler({ ...event, occurredAt }); } catch { /* consumer isolation */ }
64:   }
65: }
66: 
67: let eventsSchemaReady = new WeakSet<object>();
68: 
69: /** Idempotent: emitErpEvent stays safe even if called before bootstrap. */
70: export function ensureEventsSchemaIfMissing(db: QatafoDatabase): void {
71:   if (eventsSchemaReady.has(db)) return;
72:   db.runSchema(ERP_EVENTS_TABLE_SQL);
```

## M15 — src/analytics/funnel.ts
SHA256: `92c803f705208d27910db354710f0d642a7e58e03950159a75189dff142a0412`

```text
38: import { keyedHash } from '../customer/auth';
39: 
40: export const FUNNEL_STEPS = ['cart_item_added', 'checkout_started', 'checkout_failed', 'order_created'] as const;
41: export type FunnelStep = (typeof FUNNEL_STEPS)[number];
42: 
43: export const FUNNEL_SCHEMA_SQL = `
44:   CREATE TABLE IF NOT EXISTS funnel_events (
45:     id TEXT PRIMARY KEY,
46:     step TEXT NOT NULL CHECK(step IN ('cart_item_added','checkout_started','checkout_failed','order_created')),
47:     code TEXT,
48:     method TEXT,
49:     delivery_mode TEXT,
50:     locale TEXT,
51:     value_tnd REAL,
52:     visitor_key TEXT,
53:     created_at TEXT NOT NULL
54:   );
55:   CREATE INDEX IF NOT EXISTS idx_funnel_step_created ON funnel_events(step, created_at);
56: `;
57: 
```

## M16 — src/db/database.ts
SHA256: `f980acc0e3b9b30b54387cac04a78fb4540b21e0e9c9e2060af9cf48274ab9c6`

```text
196: const ORDERS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS orders (
197:   id TEXT PRIMARY KEY,
198:   order_number TEXT NOT NULL UNIQUE,
199:   customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
200:   account_id TEXT REFERENCES customer_accounts(id) ON DELETE SET NULL,
201:   /* source-agnostic: la source d'une commande est une métadonnée libre (registre discovery_sources), jamais une liste fermée */
202:   source TEXT NOT NULL DEFAULT 'OTHER',
203:   arrival_id TEXT REFERENCES arrivals(id) ON DELETE SET NULL,
204:   status TEXT NOT NULL CHECK(status IN ('CREATED','AWAITING_DEPOSIT','AWAITING_PAYMENT_VERIFICATION','CONFIRMED','PREPARING','SHIPPED','IN_TRANSIT','OUT_FOR_DELIVERY','DELIVERED','CANCELLED')),
205:   payment_status TEXT NOT NULL DEFAULT 'PENDING' CHECK(payment_status IN ('PENDING','PENDING_VERIFICATION','PAID','PARTIALLY_PAID','FAILED','REJECTED','REFUNDED')),
206:   payment_method TEXT NOT NULL DEFAULT 'PENDING_SELECTION' CHECK(payment_method IN ('PENDING_SELECTION','COD','D17','FLOUCI','CARD','BANK_TRANSFER','POSTE')),
207:   deposit_percent REAL NOT NULL DEFAULT 20,
208:   deposit_amount_tnd REAL NOT NULL DEFAULT 0,
209:   deposit_discount_tnd REAL NOT NULL DEFAULT 0,
210:   deposit_status TEXT NOT NULL DEFAULT 'PENDING' CHECK(deposit_status IN ('NONE','PENDING','SUBMITTED','PAID','REJECTED')),
211:   deposit_proof_path TEXT NOT NULL DEFAULT '',
212:   deposit_submitted_at TEXT,
213:   deposit_paid_at TEXT,
214:   deposit_reviewed_by TEXT,
215:   deposit_review_note TEXT NOT NULL DEFAULT '',
216:   tracking_code TEXT NOT NULL DEFAULT '',
217:   invoice_number TEXT NOT NULL DEFAULT '',
218:   invoice_path TEXT NOT NULL DEFAULT '',
219:   subtotal_tnd REAL NOT NULL,
220:   customs_tnd REAL NOT NULL DEFAULT 0,
221:   shipping_tnd REAL NOT NULL DEFAULT 0,
222:   service_tnd REAL NOT NULL DEFAULT 0,
223:   express_tnd REAL NOT NULL DEFAULT 0,
224:   discount_tnd REAL NOT NULL DEFAULT 0,
225:   total_tnd REAL NOT NULL,
226:   pricing_snapshot TEXT NOT NULL,
227:   governorate TEXT NOT NULL,
228:   address TEXT NOT NULL,
229:   phone TEXT NOT NULL,
230:   contact_email TEXT NOT NULL DEFAULT '',
231:   recipient_name TEXT NOT NULL DEFAULT '',
232:   delivery_latitude REAL,
233:   delivery_longitude REAL,
234:   /* Mode de livraison : sans lui, l'entrepot ne sait pas OU envoyer le colis. */
235:   delivery_mode TEXT NOT NULL DEFAULT 'home' CHECK(delivery_mode IN ('home','desk','pickup')),
236:   /* Point de retrait choisi (bureau ZAYROVI ou relais). Vide pour une livraison à domicile. */
237:   pickup_point_id TEXT NOT NULL DEFAULT '',
238:   terms_accepted_at TEXT,
239:   locale TEXT NOT NULL DEFAULT 'fr-TN',
240:   notes TEXT NOT NULL DEFAULT '',
241:   created_at TEXT NOT NULL,
242:   updated_at TEXT NOT NULL
243: );`;
244: 
245: const ORDERS_INDEXES_SQL = [
246:   'CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id, created_at DESC);',
```

```text
4144: 
4145:   public markCardTransactionFailed(transactionId: string, reason: string, providerPayload: unknown = {}) {
4146:     const transaction = this.get<any>('SELECT * FROM payment_transactions WHERE id=?', transactionId);
4147:     if (!transaction || transaction.status === 'PAID') return transaction;
4148:     const now = new Date().toISOString();
4149:     this.transaction(() => {
4150:       this.run(`UPDATE payment_transactions SET status='FAILED',failure_reason=?,provider_payload=?,updated_at=? WHERE id=?`,
4151:         String(reason || 'Gateway payment failed').slice(0, 500), JSON.stringify(providerPayload ?? {}).slice(0, 10_000), now, transaction.id);
4152:       this.run(`UPDATE payments SET status='FAILED',updated_at=? WHERE id=?`, now, transaction.payment_id);
4153:       this.run(`UPDATE orders SET payment_status='FAILED',status='AWAITING_DEPOSIT',deposit_status='PENDING',updated_at=? WHERE id=?`, now, transaction.order_id);
4154:     });
4155:     return this.get<any>('SELECT * FROM payment_transactions WHERE id=?', transaction.id);
4156:   }
4157: 
4158:   /** Card success is written only after a server-to-server provider verification. */
4159:   public confirmCardTransaction(transactionId: string, providerPayload: unknown) {
4160:     return this.transaction(() => {
4161:       const transaction = this.get<any>(`SELECT t.*,p.method payment_method,o.order_number,o.status order_status
4162:         FROM payment_transactions t JOIN payments p ON p.id=t.payment_id JOIN orders o ON o.id=t.order_id WHERE t.id=?`, transactionId);
4163:       if (!transaction) throw new Error('TRANSACTION_NOT_FOUND');
4164:       if (transaction.status === 'PAID') return this.get<any>('SELECT * FROM orders WHERE id=?', transaction.order_id);
4165:       if (transaction.payment_method !== 'CARD' || !transaction.provider_reference) throw new Error('CARD_TRANSACTION_INVALID');
4166:       const now = new Date().toISOString();
4167:       this.run(`UPDATE payment_transactions SET status='PAID',failure_reason='',provider_payload=?,confirmed_at=?,updated_at=? WHERE id=?`,
4168:         JSON.stringify(providerPayload ?? {}).slice(0, 10_000), now, now, transaction.id);
4169:       this.run(`UPDATE payments SET status='PAID',reference=?,confirmed_by='STRIPE',confirmed_at=?,updated_at=? WHERE id=?`,
4170:         transaction.provider_reference, now, now, transaction.payment_id);
4171:       this.run(`UPDATE orders SET status='CONFIRMED',payment_status='PAID',deposit_status='PAID',deposit_paid_at=?,
4172:         deposit_reviewed_by='STRIPE',deposit_review_note='',updated_at=? WHERE id=?`, now, now, transaction.order_id);
4173:       this.run(`INSERT INTO order_status_history (id,order_id,from_status,to_status,note,changed_by,created_at)
4174:         VALUES (?,?,?,'CONFIRMED',?,'STRIPE',?)`, `history_${randomUUID()}`, transaction.order_id, transaction.order_status,
4175:         `Acompte carte ${Number(transaction.amount_tnd).toFixed(3)} DT vérifié par Stripe. Transaction ${transaction.transaction_number}.`, now);
4176:       if (transaction.account_id && customerAcceptsNotification(this, transaction.account_id, 'payment')) {
4177:         this.run(`INSERT INTO customer_notifications (id,account_id,type,title,message,action_url,created_at)
4178:           VALUES (?,?,'PAYMENT','Paiement carte confirmé',?,?,?)`, `notification_${randomUUID()}`, transaction.account_id,
4179:           `L’acompte de la commande ${transaction.order_number} est payé. Transaction ${transaction.transaction_number}.`, `/compte/commandes/${transaction.order_id}`, now);
4180:       }
4181:       return this.get<any>('SELECT * FROM orders WHERE id=?', transaction.order_id);
4182:     });
4183:   }
```

## M17 — src/purchasing/receipts.ts
SHA256: `6d4d9144c68bf61d16a29f275721befba88499ac506c08db99d5fc53aa8be4c5`

```text
1: /**
2:  * ZAYROVI Purchasing (P2.3) — réceptions de marchandise.
3:  *
4:  * **Ce fichier est le seul endroit du module qui fait bouger une quantité**, et il ne le fait
5:  * pas à sa façon : il appelle `recordMovement` du module Stock (P2.2), qui est l'unique écriture
6:  * des quantités dans tout le back-office. Aucun `UPDATE inventory_*` ici — la règle est tenue par
7:  * un test qui lit le texte source de ce module.
8:  *
9:  * Quatre règles métier :
10:  *  • réception **partielle** normale : un bon ne couvre qu'une partie de la commande ;
11:  *  • **sur-réception refusée** : on ne reçoit pas plus que ce qui est engagé (la borne est
12:  *  calculée depuis les bons déjà POSTÉS, jamais depuis une colonne « reçus ») ;
13:  *  • qualité : `GOOD` entre en stock ; `DAMAGED` entre **puis sort** (deux mouvements — ce qui
14:  *  est physiquement arrivé doit apparaître dans le journal) ; `REJECTED` n'entre pas (refusé au
15:  *  quai) et ne compte pas comme reçu, donc la ligne reste à re-réceptionner ;
16:  *  • un bon `POSTED` est **immuable** : une erreur se corrige par un mouvement ADJUST côté stock.
17:  *
18:  * Le bon (DRAFT) est un brouillon papier : rien ne bouge avant l'affichage. Tout l'affichage
19:  * tient dans un `withSavepoint`, donc un refus en plein milieu laisse le stock intact.
20:  */
21: import { randomUUID } from 'node:crypto';
22: import type { QatafoDatabase } from '../db/database';
23: import { nextSequenceNumber } from '../erp-core/sequences';
24: import { withSavepoint } from '../db/savepoint';
25: import { createStockItem, recordMovement } from '../inventory/stock';
26: import { auditPurchasing, auditPurchasingTransition, purchasingContext, type PurchasingActor } from './audit';
27: import { MAX_LINES_PER_ORDER, PURCHASING_ERRORS, RECEIPT_QUALITIES, type ReceiptQuality } from './types';
28: import { invalid, isIdentifier, lineQuantityField, paginationOf, propagate, qualityField, receiptLocationField, sortOf, textField } from './validation';
29: import type { Result } from './orders';
30: 
31: const RECEIPT_SELECT = `
32:   SELECT r.id, r.receipt_number, r.purchase_order_id, r.arrival_id, r.status, r.location, r.note,
33:          r.received_at, r.posted_at, r.posted_by, r.discard_reason, r.created_at, r.updated_at,
34:          po.po_number, po.currency, po.exchange_rate, po.status AS order_status,
35:          s.name AS supplier_name, s.code AS supplier_code,
36:          a.name AS arrival_name,
37:          (SELECT COALESCE(SUM(rl.quantity), 0) FROM goods_receipt_lines rl WHERE rl.receipt_id = r.id) AS units,
38:          (SELECT COALESCE(SUM(rl.quantity * l.unit_cost), 0)
39:             FROM goods_receipt_lines rl JOIN purchase_order_lines l ON l.id = rl.purchase_order_line_id
40:            WHERE rl.receipt_id = r.id) AS cost
41:   FROM goods_receipts r
42:   JOIN purchase_orders po ON po.id = r.purchase_order_id
43:   JOIN suppliers s ON s.id = po.supplier_id
44:   LEFT JOIN crm_arrivals a ON a.id = r.arrival_id`;
45: 
46: const RECEIPT_SORTS = ['receipt_number', 'status', 'created_at', 'po_number', 'supplier_name'] as const;
47: const RECEIPT_SORT_EXPRESSIONS: Record<string, string> = {
48:   receipt_number: 'r.receipt_number', status: 'r.status', created_at: 'r.created_at',
49:   po_number: 'po.po_number', supplier_name: 's.name',
50: };
51: 
52: export function listReceipts(db: QatafoDatabase, query: Record<string, unknown> = {}): Result<{ items: any[]; total: number; page: number; pageSize: number }> {
53:   const { page, pageSize } = paginationOf(query as any);
54:   const { key: sortKey, direction } = sortOf(query as any, RECEIPT_SORTS, 'r.created_at');
55:   const search = String(query.search ?? '').trim().slice(0, 200);
56:   const status = String(query.status ?? '').trim().toUpperCase();
57:   const where: string[] = [];
58:   const params: unknown[] = [];
59:   if (search) {
60:     where.push('(r.receipt_number LIKE ? OR po.po_number LIKE ? OR s.name LIKE ?)');
61:     const like = `%${search}%`;
62:     params.push(like, like, like);
63:   }
64:   if (status) {
65:     if (!['DRAFT', 'POSTED', 'DISCARDED'].includes(status)) {
66:       return { ok: false, code: PURCHASING_ERRORS.VALIDATION, message: '« status » de réception inconnu : DRAFT, POSTED ou DISCARDED.', details: [{ field: 'status', reason: 'ENUM' }] };
67:     }
68:     where.push('r.status = ?');
69:     params.push(status);
70:   }
```

## M18 — src/inventory/stock.ts
SHA256: `e97b22440f49b435a9ab29fa55b78f918a9e27c87f41fbb3e84565bc3ead1fb6`

```text
1: /**
2:  * ZAYROVI Inventory (P2.2) — lignes de stock et mouvements.
3:  *
4:  * Ce fichier est la seule écriture du stock : ni la coquille, ni un écran, ni un futur
5:  * module Achats ne touchent `inventory_stock_items` sans passer par ici. Trois
6:  * invariants y sont tenus, et aucun n'est « de confiance » :
7:  *  • une quantité ne descend jamais sous zéro — vérifié avant l'écriture, et `CHECK`
8:  *    en base pour tout autre écriveur ;
9:  *  • `inventory_stock_movements` est append-only : aucun UPDATE, aucun DELETE ; une
10:  *    erreur se corrige par un mouvement de plus ;
11:  *  • le mouvement et la quantité sont écrits dans le même point de sauvegarde, donc un
12:  *    échec au milieu laisse le stock exactement où il était.
13:  *
14:  * `QatafoDatabase` n'expose pas de transaction publique ; un `SAVEPOINT` est l'idiome
15:  * SQLite qui marche aussi bien au niveau racine qu'imbriqué dans une transaction déjà
16:  * ouverte (appel futur depuis un job), contrairement à `BEGIN`.
17:  */
18: import { randomUUID } from 'node:crypto';
19: import type { QatafoDatabase } from '../db/database';
20: import { auditInventory, type InventoryActor, type InventoryAuditInput } from './audit';
21: import { isIdentifier, paginationOf, sortOf } from './validation';
22: import { INVENTORY_ERRORS, MAX_MOVEMENT_QUANTITY } from './types';
23: 
24: /**
25:  * Forme plate (comme `Check` du catalogue) : avec `strict: false`, une union discriminée
26:  * ne se réduit pas, et chaque appelant finirait par un `!`. On teste `ok`, puis on lit
27:  * `value` (succès) ou `code`/`message` (refus).
28:  */
29: export interface StockResult<T> { ok: boolean; value?: T; code?: string; message?: string }
30: 
31: type Result<T> = StockResult<T>;
32: 
33: function fail(code: string, message: string): Result<never> {
34:   return { ok: false, code, message };
35: }
36: 
37: /**
38:  * Transaction imbriquable : l'idiome vit désormais dans `src/db/savepoint.ts` (le module
39:  * Achats en a eu besoin et ne devait pas en recopier une seconde version). Ré-exporté pour
40:  * que les appelants du stock n'aient pas à bouger.
41:  */
42: import { withSavepoint } from '../db/savepoint';
43: export { withSavepoint };
44: 
45: const STOCK_SELECT = `
46:   SELECT item.id, item.product_id, item.variant_id, item.location, item.quantity, item.reorder_point,
47:          item.status, item.last_movement_at, item.created_at, item.updated_at,
48:          product.name AS product_name, product.product_code AS product_code, product.slug AS product_slug,
49:          variant.sku AS sku, variant.size AS variant_size, variant.color AS variant_color
50:   FROM inventory_stock_items item
51:   LEFT JOIN products product ON product.id = item.product_id
52:   LEFT JOIN catalogue_variants variant ON variant.id = item.variant_id`;
53: 
54: const STOCK_SORTS = ['quantity', 'reorder_point', 'location', 'product_name', 'last_movement_at', 'updated_at'] as const;
55: 
56: export interface StockListQuery {
57:   search?: unknown; location?: unknown; status?: unknown; low?: unknown;
58:   productId?: unknown; page?: unknown; pageSize?: unknown; page_size?: unknown;
59:   sort?: unknown; direction?: unknown;
60: }
61: 
62: /** État dérivé, jamais stocké : « bas » et « vide » sont des lectures, pas des colonnes. */
63: function stockState(quantity: number, reorderPoint: number): 'OUT' | 'LOW' | 'OK' {
64:   if (quantity <= 0) return 'OUT';
65:   if (reorderPoint > 0 && quantity <= reorderPoint) return 'LOW';
66:   return 'OK';
67: }
68: 
69: export function listStock(db: QatafoDatabase, query: StockListQuery = {}) {
70:   const { page, pageSize } = paginationOf(query);
71:   const { key: sortKey, direction, fallback } = sortOf(query, STOCK_SORTS, 'item.updated_at');
72:   const search = String(query.search ?? '').trim().slice(0, 200);
73:   const location = String(query.location ?? '').trim().toUpperCase();
74:   const status = String(query.status ?? '').trim().toUpperCase();
75:   const where: string[] = [];
76:   const params: Array<string | number> = [];
77:   if (search) {
78:     where.push('(product.name LIKE ? OR product.product_code LIKE ? OR variant.sku LIKE ? OR item.location LIKE ?)');
79:     params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
80:   }
81:   if (location) { where.push('item.location = ?'); params.push(location); }
82:   if (status === 'ACTIVE' || status === 'ARCHIVED') { where.push('item.status = ?'); params.push(status); }
83:   else if (status === 'LOW') { where.push('item.quantity > 0 AND item.reorder_point > 0 AND item.quantity <= item.reorder_point'); }
84:   else if (status === 'OUT') { where.push('item.quantity <= 0'); }
85:   else { where.push("item.status = 'ACTIVE'"); }
```

## M19 — src/crm/routes.ts
SHA256: `f9c28e76bf5b69ed0d17bf19bf6a9244777a9acaa8d525d61562031785cf09f5`

```text
1: /**
2:  * ZAYROVI CRM 360 (E1/E2) — API du back-office.
3:  *
4:  * Monté sous `/api/admin/crm` par le routeur admin : hérite du cookie de session et
5:  * compose les deux gardes existantes — `requireAdmin(db)` (session + CSRF sur les
6:  * écritures) puis le moteur de permissions ERP `crm360:<action>` sur la ressource
7:  * (refus tracé). Chaque mutation passe par `recordCrmMutation` (audit unique + événement
8:  * de timeline) et les listes parlent le dialecte du framework (`{success,data,pagination}`).
9:  */
10: import { Router, type Request, type Response } from 'express';
11: import type { QatafoDatabase } from '../db/database';
12: import type { AdminIdentity } from '../admin/auth';
13: import { requireAdmin } from '../admin/auth';
14: import { bootstrapCrm } from './bootstrap';
15: import { canCrm, requireCrm } from './permissions';
16: import { crmContext } from './audit';
17: import { httpStatusFor } from './validation';
18: import {
19:   ACTIVITY_KINDS, ACTIVITY_STATUSES, COMM_CHANNELS, COMM_DIRECTIONS, CONTACT_STATUSES,
20:   ISSUE_PRIORITIES, ISSUE_STATUSES, PARTY_KINDS, PARTY_TYPES, PARTY_SOURCES, PARTY_STATUSES,
21:   RELATIONSHIP_TYPES, TASK_PRIORITIES, TASK_STATUSES, CRM_ACTIONS, CRM_RESOURCES,
22: } from './types';
23: import type { Outcome } from './parties';
24: import {
25:   addRelationship, archiveParty, cleanPartyPayload, createContact, createParty, deleteContact, duplicateCandidates,
26:   getParty360, linkParty, listContacts, listParties, listRelationships, removeRelationship,
27:   unlinkParty, updateContact, updateParty,
28: } from './parties';
29: import { createActivity, getActivity, listActivities, setActivityStatus, updateActivity } from './activities';
30: import { createTask, getTask, listTasks, transitionTask, updateTask, nextActionForParty } from './tasks';
31: import { createNote, deleteNote, listNotes, updateNote } from './notes';
32: import {
33:   createIssue, getIssue, listCommunications, listIssues, recordCommunication, transitionIssue, updateIssue,
34: } from './issues';
35: import { crmDashboard } from './dashboard';
36: import { crmRecentActivity, partyTimeline } from './timeline';
37: 
38: type CrmRequest = Request & {
39:   admin?: AdminIdentity;
40:   erpEmployee?: { id: string; firstName?: string | null; lastName?: string | null; employeeCode?: string | null } | null;
41: };
42: 
43: function answer(res: Response, result: Outcome) {
44:   if (result.ok) return res.json({ success: true, data: result.value ?? null });
45:   const failure = result as { code?: string; message?: string; details?: Array<{ field: string; reason: string }> };
46:   const code = failure.code || 'CRM_VALIDATION';
47:   const status = httpStatusFor(code);
48:   return res.status(status).json({
49:     success: false,
50:     code,
51:     error: failure.message || 'Requête refusée par le module relationnel.',
52:     ...(failure.details?.length ? { details: failure.details } : {}),
53:   });
54: }
55: 
56: function listResponse(res: Response, result: { items: any[]; total: number; page: number; pageSize: number }) {
57:   return res.json({
58:     success: true,
59:     data: result.items,
60:     pagination: { page: result.page, pageSize: result.pageSize, total: result.total, totalPages: Math.max(1, Math.ceil(result.total / result.pageSize)) },
```

## M20 — src/customer/auth.ts
SHA256: `42bb667c58519240def62b69504228e407adf77ab8c882e02129e0a47fb17a06`

```text
1: import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
2: import { NextFunction, Request, Response } from 'express';
3: import { QatafoDatabase } from '../db/database';
4: 
5: const COOKIE_NAME = 'zayrovi_customer_session';
6: const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
7: const DEVELOPMENT_SECRET = 'zayrovi-development-customer-auth-secret-not-for-production';
8: 
9: export interface CustomerIdentity {
10:   id: string;
11:   displayName: string;
12:   email: string | null;
13:   phone: string | null;
14:   avatarUrl: string;
15:   emailVerified: boolean;
16:   phoneVerified: boolean;
17:   status: 'ACTIVE' | 'BLOCKED' | 'DELETED';
18:   locale: string;
19:   marketingOptIn: boolean;
20: }
21: 
22: export interface ResolvedCustomer extends CustomerIdentity {
23:   sessionId: string;
24:   /** Fin de validité de la session — l'application l'affiche et s'y fie. */
25:   expiresAt: string;
26: }
27: 
28: function configuredSecret(): string {
29:   return (process.env.CUSTOMER_AUTH_SECRET || (process.env.NODE_ENV === 'production' ? '' : DEVELOPMENT_SECRET)).trim();
30: }
31: 
32: export function customerAuthReady(): boolean {
33:   return configuredSecret().length >= 32;
34: }
35: 
36: export function requireCustomerAuthSecret(): string {
37:   const secret = configuredSecret();
38:   if (secret.length < 32) throw new Error('CUSTOMER_AUTH_NOT_CONFIGURED');
39:   return secret;
40: }
41: 
42: export function hashToken(token: string): string {
43:   return createHash('sha256').update(token).digest('hex');
44: }
45: 
```

## M21 — src/catalogue/bootstrap.ts
SHA256: `bd5593bba90303aa1b136f48751be70d0bb0be229bab556d26b719f00fa2965e`

```text
1: /**
2:  * ZAYROVI Catalogue (P2.1) — schema + bootstrap.
3:  *
4:  * Database rules this file obeys (lessons already paid for in P1):
5:  *   • additive only: `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`,
6:  *     `ALTER TABLE … ADD COLUMN` on a column that is missing. Nothing is renamed,
7:  *     dropped or rewritten — the existing `products`/`brands` rows and every consumer
8:  *     of them (storefront, cart, promotions, AI search, order_items) keep working;
9:  *   • multi-statement DDL goes through `db.runSchema()` (`db.run()` is
10:  *     `prepare().run()`, i.e. ONE statement only — that silently created a single table
11:  *     in P1 and is exactly what this phase must not reintroduce);
12:  *   • idempotent: a fresh database, an existing database and a repeated boot all end in
13:  *     the same shape (asserted in tests/catalogue-foundation.test.ts);
14:  *   • ERP Core is reused, never duplicated: numbering from `erp_sequences`, grants from
15:  *     `erp_role_permissions`, audit from `writeAuditEvent`, events derived by that writer.
16:  *
17:  * `products` gains (all NULLable, so no existing row is rewritten):
18:  *   product_code (PRD-nnnnnn, unique), slug (unique), category_id (FK), product_type,
19:  *   created_by / updated_by (admin_users ids, for audit attribution).
20:  * A variant — not the product — carries the SKU, because a product is not the unit.
21:  */
22: import type { QatafoDatabase } from '../db/database';
23: import { ensureSequencesSchema } from '../erp-core/sequences';
24: import { seedCataloguePermissions } from './permissions';
25: 
26: /** Catalogue numbering, inside the shared sequence table (no second generator). */
27: export const CATALOGUE_SEQUENCES = [
28:   { key: 'product_code', prefix: 'PRD', padding: 6, yearScoped: 0, description: 'Code produit lisible, référencé par les autres modules' },
29:   { key: 'variant_sku', prefix: 'SKU', padding: 6, yearScoped: 0, description: 'SKU généré quand le catalogueur n’en impose pas un' },
30: ] as const;
31: 
32: export const CATALOGUE_SCHEMA_SQL = `
33: CREATE TABLE IF NOT EXISTS catalogue_categories (
34:   id TEXT PRIMARY KEY,
35:   name TEXT NOT NULL,
36:   slug TEXT NOT NULL UNIQUE,
37:   parent_id TEXT REFERENCES catalogue_categories(id) ON DELETE SET NULL,
38:   status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT','ACTIVE','ARCHIVED')),
39:   sort_order INTEGER NOT NULL DEFAULT 100,
40:   description TEXT NOT NULL DEFAULT '',
41:   created_at TEXT NOT NULL,
42:   updated_at TEXT NOT NULL
43: );
44: CREATE INDEX IF NOT EXISTS idx_catalogue_categories_parent ON catalogue_categories(parent_id, sort_order);
45: CREATE INDEX IF NOT EXISTS idx_catalogue_categories_status ON catalogue_categories(status, sort_order);
46: 
47: CREATE TABLE IF NOT EXISTS catalogue_variants (
48:   id TEXT PRIMARY KEY,
49:   product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
50:   sku TEXT NOT NULL,
51:   barcode TEXT,
52:   size TEXT,
53:   color TEXT,
54:   status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT','ACTIVE','ARCHIVED')),
55:   sort_order INTEGER NOT NULL DEFAULT 100,
```

## M22 — apps/mobile/src/features/zsourcing/sourcingCart.ts
SHA256: `44bbf011fbb1010547ebad737f027334da4bab15152e2c3e1242ac87bd01ed67`

```text
1: /**
2:  * Z Sourcing — سلة التوريد (أمر المالك §7): **سلّة مستقلة** لا تخلط بسلة
3:  * Shopping Direct المرتبطة بـAYWEBS. كل سطر يحتفظ بحقول الأمر كاملة.
4:  *
5:  * التخزين محلي (جهاز) في هذه المرحلة: التخزين الخادمي للطلبات يحتاج جدولاً
6:  * جديداً — قرار مالك بقاعدة 11 (لا تغيير بنية قاعدة البيانات دون مراجعة).
7:  * حالة الطلب: DRAFT ثم PENDING_REVIEW — وليس شراء نهائياً ولا قبولاً من المورّد.
8:  */
9: import AsyncStorage from '@react-native-async-storage/async-storage';
10: 
11: export const ZSOURCING_CART_KEY = 'zayrovi.zsourcing.cart';
12: export const ZSOURCING_REQUESTS_KEY = 'zayrovi.zsourcing.requests';
13: 
14: export interface ZsourcingCartLine {
15:   lineId: string;
16:   offerId: string;
17:   title: string;
18:   imageUrl: string | null;
19:   productUrl: string | null;
20:   supplier: string | null;
21:   /** الاختيار المعروض كما هو — بلا إعادة صياغة. */
22:   variantLabel: string;
23:   color: string | null;
24:   size: string | null;
25:   quantity: number;
26:   moq: number | null;
27:   unitPriceCny: number | null;
28:   lineTotalCny: number | null;
29:   currency: 'CNY';
30:   addedAt: number;
31:   /** إعادة التحقق قبل الطلب (الأمر §7) — الخادم يقرّر، الجهاز يعرض. */
32:   verification: 'PENDING' | 'FRESH' | 'STALE' | 'UNAVAILABLE';
33:   verificationNote: string;
34:   lastVerifiedAt: number | null;
35: }
36: 
37: export interface ZsourcingRequest {
38:   requestId: string;
39:   status: 'DRAFT' | 'PENDING_REVIEW';
40:   lines: ZsourcingCartLine[];
41:   note: string;
42:   createdAt: number;
43:   updatedAt: number;
44: }
```

```text
226:     note,
227:     createdAt: Date.now(),
228:     updatedAt: Date.now(),
229:   };
230:   const requests = [...await readZsourcingRequests(), request];
231:   await writeJson(ZSOURCING_REQUESTS_KEY, requests);
232:   await clearZsourcingCart();
233:   return { requests, request };
234: }
235: 
236: export async function markZsourcingRequestPendingReview(requestId: string): Promise<ZsourcingRequest[]> {
237:   const requests = await readZsourcingRequests();
238:   const next = requests.map((request) => request.requestId === requestId
239:     ? { ...request, status: 'PENDING_REVIEW' as const, updatedAt: Date.now() }
240:     : request);
241:   await writeJson(ZSOURCING_REQUESTS_KEY, next);
242:   return next;
243: }
```

## M23 — src/arrival-ingestion/warehouseDispatchService.ts
SHA256: `003569ebffdbd8b3ca0dbf6a8a1f993b38212eb91013a4aca5914cd7f49bbc5f`

```text
1: import { randomUUID } from 'node:crypto';
2: import type { QatafoDatabase } from '../db/database';
3: import { recordAdminAudit, type AdminAuditActor } from '../admin/audit';
4: import { ArrivalIngestionError } from './errors';
5: import type { CategoryClassificationService } from './categoryClassificationService';
6: 
7: /**
8:  * Sends a Customer Arrival Card to the Warehouse Core over its integration
9:  * API. This is a real server-to-server HTTPS call — never a mock. The Warehouse
10:  * stores the card as an EXPECTED arrival (goods are not physically received).
11:  *
12:  * Configuration (server-side environment only; never exposed to the frontend):
13:  *   WAREHOUSE_API_URL   e.g. https://warehouse.example.com
14:  *   WAREHOUSE_API_KEY   static integration secret (x-api-key)
15:  *
16:  * Idempotency: the card id is stable (`card_<arrivalClientId>`) and is also
17:  * sent as the `Idempotency-Key` header, so a retried double-send resolves to
18:  * the SAME Expected Arrival in the Warehouse.
19:  */
20: 
21: export type DispatchStatus = 'READY_TO_SEND' | 'SENDING' | 'SENT' | 'SEND_FAILED';
22: 
23: const ENDPOINT_PATH = '/api/v1/integrations/arrivals/customer-cards';
24: 
25: export class WarehouseDispatchError extends ArrivalIngestionError {
26:   constructor(
27:     public code: string,
28:     message: string,
29:     public httpStatus?: number,
30:   ) {
31:     // The upstream Warehouse rejecting a card is an EXTERNAL/upstream failure,
32:     // never an admin-session failure. We always surface HTTP 502 (Bad Gateway)
33:     // to the CRM admin UI so the global "401 => session expired => logout"
34:     // handler does NOT sign the admin out. The real upstream status (401/503/…)
35:     // is preserved separately in `httpStatus` / the dispatch record for audit.
36:     super(code, message, 502);
37:     this.name = 'WarehouseDispatchError';
38:   }
39: }
40: 
41: interface DispatchRow {
42:   id: string;
43:   arrival_id: string;
44:   arrival_client_id: string;
45:   card_id: string;
46:   status: DispatchStatus;
47:   warehouse_arrival_id: string | null;
48:   http_status: number | null;
49:   error_code: string | null;
50:   error_message: string | null;
51:   idempotency_key: string | null;
52:   sent_at: string | null;
53:   sent_by: string | null;
54:   attempts: number;
55:   payload_summary: string | null;
56:   created_at: string;
57:   updated_at: string;
58: }
59: 
60: export class WarehouseDispatchService {
61:   constructor(
62:     private readonly db: QatafoDatabase,
63:     /** Optional: blocks a Card whose new lines are not classified yet. */
64:     private readonly classifier?: CategoryClassificationService,
65:   ) {}
```

## M24 — src/shipping/dhlRoutes.ts
SHA256: `bb63cf0a6bed4cbca5b0f92c7f38f488f69f74480f5d8246bb09b545009bcf45`

```text
1: import type { Request, Router } from 'express';
2: import type { QatafoDatabase } from '../db/database';
3: import { requireAdmin, type AdminIdentity } from '../admin/auth';
4: import { auditActorFromRequest, auditContextFromAdminRequest, recordAdminAudit } from '../admin/audit';
5: import { hasConnectedTeam } from '../connections/routes';
6: import { trackingCarrier } from '../../shared/shippingTracking';
7: import { dhlKey, readDhlStatus } from './dhlRead';
8: 
9: const canUse = (db: QatafoDatabase, actor: AdminIdentity) => actor.mfaVerified && hasConnectedTeam(db, actor, 'erp');
10: function approved(db: QatafoDatabase) {
11:   return Boolean(db.get("SELECT provider FROM team_connection_requests WHERE provider='erp-dhl-tracking' AND status='APPROVED_FOR_SETUP'"));
12: }
13: const isTrackable = (status: string, carrier: string) => ['SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(status) && trackingCarrier(carrier) === 'DHL Express';
14: export function canOfferDhlTracking(db: QatafoDatabase, req: Request, status: string, carrier: string) {
15:   return isTrackable(status, carrier) && canUse(db, (req as Request & { admin: AdminIdentity }).admin) && Boolean(dhlKey()) && approved(db);
16: }
17: 
18: export function registerDhlTrackingRoute(router: Router, db: QatafoDatabase) {
19:   let lastCall = 0;
20:   let activeUntil = 0;
21:   let inFlight = false;
22:   router.post('/orders/:id/dhl-status', (req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); }, requireAdmin(db, 'orders:write'), async (req, res) => {
23:     const actor = (req as Request & { admin: AdminIdentity }).admin;
24:     const audit = (action: string, outcome: string, orderId: string | null = null) => recordAdminAudit(db, auditActorFromRequest(req), action, 'DELIVERIES', orderId, null,
25:       { provider: 'DHL_EXPRESS', outcome }, { resourceType: 'delivery', context: auditContextFromAdminRequest(req) });
26:     if (!canUse(db, actor)) {
27:       audit('ACCESS_DENIED', 'scope-or-mfa');
28:       return res.status(403).json({ success: false, error: 'Accès au suivi transporteur non autorisé.' });
29:     }
30:     if (req.body && Object.keys(req.body).length) return res.status(400).json({ success: false, error: 'Utilisez le numéro enregistré sur la livraison.' });
31:     const key = dhlKey();
32:     if (!key || !approved(db)) return res.status(409).json({ success: false, error: 'Raccordement DHL non activé.' });
33:     const row = db.get<{ status: string; carrier: string; tracking_number: string }>(`SELECT o.status,d.carrier,d.tracking_number FROM deliveries d JOIN orders o ON o.id=d.order_id WHERE o.id=?`, req.params.id);
34:     if (!row || !isTrackable(row.status, row.carrier) || !/^[A-Za-z0-9-]{4,64}$/.test(row.tracking_number)) return res.status(404).json({ success: false, error: 'Livraison DHL éligible introuvable.' });
35:     const now = Date.now();
36:     if (inFlight || now - lastCall < 3_000 || now < activeUntil) return res.set('Retry-After', String(Math.max(3, Math.ceil((activeUntil - now) / 1000)))).status(429).json({ success: false, error: 'Patientez avant une nouvelle consultation.' });
37:     inFlight = true;
38:     lastCall = now;
39:     try {
40:       const result = await readDhlStatus(row.tracking_number, key);
41:       audit('ACCESS', result.kind, String(req.params.id));
42:       if (result.kind === 'rate-limited') {
43:         activeUntil = Date.now() + 60_000;
44:         return res.set('Retry-After', '60').status(429).json({ success: false, error: 'Limite du transporteur atteinte.' });
45:       }
46:       if (result.kind === 'verified') return res.json({ success: true, data: result.data });
47:       if (result.kind === 'missing') return res.status(404).json({ success: false, error: 'Aucun résultat vérifié pour ce numéro.' });
48:       return res.status(502).json({ success: false, error: 'Le service transporteur ne répond pas avec un statut vérifiable.' });
49:     } finally { inFlight = false; }
50:   });
51: }
```

## M25 — src/ai-core/core.ts
SHA256: `7cdda01c0b155261945c16c651c71dcef01bdeb948802b600ba81113ba427196`

```text
1: import type {
2:   AiProviderRegistrySnapshot,
3:   AiRealtimeProviderAdapter,
4:   AiResponsesProviderAdapter,
5:   AiWorkload,
6: } from './contracts';
7: import { AnthropicAdapter } from './adapters/anthropic/AnthropicAdapter';
8: import { LegacyVoiceAdapter } from './adapters/legacy/LegacyVoiceAdapter';
9: import { OpenAIRealtimeAdapter } from './adapters/openai/OpenAIRealtimeAdapter';
10: import { OpenAIResponsesAdapter } from './adapters/openai/OpenAIResponsesAdapter';
11: import { AiProviderCircuitBreaker, PolicyResponsesAdapter } from './policy';
12: 
13: export interface AiCapabilityReadiness {
14:   capability: AiWorkload;
15:   configured: boolean;
16:   state: 'READY' | 'NOT_CONFIGURED' | 'PAUSED_RATE_LIMIT' | 'PAUSED_FAILURES';
17:   circuitOpen: boolean;
18:   retryAllowed: boolean;
19:   retryAt: string | null;
20: }
21: 
22: /**
23:  * ZAYROVI owns routing. Phase 1 intentionally keeps the production-compatible
24:  * adapter active so contract extraction is behavior-preserving. Environment
25:  * variables cannot silently promote the candidate before reviewed gates.
26:  */
27: export class ZayroviAiCore {
28:   private readonly activeResponsesAdapter: AiResponsesProviderAdapter;
29:   private readonly candidateResponsesAdapter: AiResponsesProviderAdapter;
30:   private readonly candidateRealtimeAdapter: AiRealtimeProviderAdapter;
31:   private readonly legacyRealtimeAdapter: AiRealtimeProviderAdapter;
32:   readonly circuitBreaker: AiProviderCircuitBreaker;
33: 
34:   constructor(adapters: {
35:     activeResponses?: AiResponsesProviderAdapter;
36:     candidateResponses?: AiResponsesProviderAdapter;
37:     candidateRealtime?: AiRealtimeProviderAdapter;
38:     legacyRealtime?: AiRealtimeProviderAdapter;
39:   } = {}) {
40:     this.circuitBreaker = new AiProviderCircuitBreaker();
41:     this.activeResponsesAdapter = new PolicyResponsesAdapter(
42:       adapters.activeResponses || new AnthropicAdapter(),
43:       this.circuitBreaker,
44:     );
45:     this.candidateResponsesAdapter = new PolicyResponsesAdapter(
46:       adapters.candidateResponses || new OpenAIResponsesAdapter(),
47:       this.circuitBreaker,
48:     );
49:     this.candidateRealtimeAdapter = adapters.candidateRealtime || new OpenAIRealtimeAdapter();
50:     this.legacyRealtimeAdapter = adapters.legacyRealtime || new LegacyVoiceAdapter();
51:   }
52: 
53:   /** Current production-compatible route for Phase 1. */
54:   responses(): AiResponsesProviderAdapter {
55:     return this.activeResponsesAdapter;
56:   }
57: 
58:   /**
59:    * Provider-neutral readiness contract. Provider identity and breaker internals
60:    * stay inside AI Core and never cross into Business Core or Administration UI.
```

## M26 — src/social-commerce/feed.ts
SHA256: `f73cf433a999e6a8fae43e1dfc106738fd5bda0f8ccbec9c64a27bd3fdb4c62b`

```text
1: import { createHash } from 'node:crypto';
2: import type { QatafoDatabase } from '../db/database';
3: import { readPublishedSocial } from '../magazine/publicSocialReads';
4: import { publicProductsByContent } from '../services/contentProducts';
5: import { linkedProductFromJoin, LINKED_PRODUCT_JOIN_SELECT } from '../services/shoppableContent';
6: import { isSocialFilter, isSocialId, type SocialEdition, type SocialFeedItem, type SocialFeedFilter, type SocialFeedPage, type SocialProduct } from '../../shared/socialCommerce';
7: import { activeEdition, readEditionState } from './editions';
8: 
9: const NEW_PRODUCT_DAYS = 30;
10: function isRecentProduct(createdAt: unknown, now: Date): boolean {
11:   const created = Date.parse(String(createdAt ?? ''));
12:   const age = now.getTime() - created;
13:   return age >= 0 && age <= NEW_PRODUCT_DAYS * 86_400_000;
14: }
15: 
16: const PAGE_SIZE = 8;
17: const SOURCE_LIMIT = 24;
18: const CURSOR_TTL_MS = 60 * 60 * 1000;
19: const sources = ['reel', 'editorial', 'story'] as const;
20: type Source = (typeof sources)[number];
21: type Position = { at: string; id: string };
22: type Cursor = {
23:   at: string; filter: SocialFeedFilter; edition: string;
24:   positions: Partial<Record<'reel' | 'story', Position>>; editorial: number;
25:   nextSource: number; lastKind: SocialFeedItem['kind'] | null; recentBrands: string[][];
26: };
27: type Candidate = { item: SocialFeedItem; position?: Position; brands: string[] };
28: 
29: export class SocialFeedRequestError extends Error {
30:   constructor(readonly code: 'INVALID_SOCIAL_PAGE' | 'SOCIAL_FEED_CHANGED') { super(code); }
31: }
32: const validAt = (at: unknown): at is string => typeof at === 'string' && at.length <= 40 && Number.isFinite(Date.parse(at));
33: const kinds = ['reel', 'story', 'article', 'look', 'pick'];
34: function parsePage(rawFilter: unknown, rawCursor: unknown, now: string, edition: string): Cursor {
35:   const filter = rawFilter ?? 'all';
36:   if (!isSocialFilter(filter)) throw new SocialFeedRequestError('INVALID_SOCIAL_PAGE');
37:   if (rawCursor === undefined) return { filter, edition, at: now, positions: {}, editorial: 0, nextSource: 0, lastKind: null, recentBrands: [] };
38:   try {
39:     if (typeof rawCursor !== 'string' || rawCursor.length > 5700 || !/^[\w-]+$/.test(rawCursor)) throw new Error();
40:     const cursor = JSON.parse(Buffer.from(rawCursor, 'base64url').toString('utf8')) as Cursor;
41:     if (!validAt(cursor.at) || cursor.at > now || cursor.filter !== filter || !Number.isInteger(cursor.editorial) || cursor.editorial < 0 || cursor.editorial > 32 ||
42:       !Number.isInteger(cursor.nextSource) || cursor.nextSource < 0 || cursor.nextSource > 2 || (cursor.lastKind !== null && !kinds.includes(cursor.lastKind)) ||
43:       !Array.isArray(cursor.recentBrands) || cursor.recentBrands.length > 9 || cursor.recentBrands.some((row) => !Array.isArray(row) || row.length > 6 || row.some((brand) => typeof brand !== 'string' || !/^[0-9a-f]{12}$/.test(brand))) ||
44:       !cursor.positions || Object.entries(cursor.positions).some(([key, val]) => !['reel', 'story'].includes(key) || !val || !isSocialId(val.id) || !validAt(val.at))) throw new Error();
45:     if (Date.parse(now) - Date.parse(cursor.at) > CURSOR_TTL_MS || cursor.edition !== edition) throw new SocialFeedRequestError('SOCIAL_FEED_CHANGED');
46:     return cursor;
47:   } catch (error) {
48:     if (error instanceof SocialFeedRequestError) throw error;
49:     throw new SocialFeedRequestError('INVALID_SOCIAL_PAGE');
50:   }
51: }
52: 
53: function catalogueCards(db: QatafoDatabase, ids: string[], now: string): Map<string, SocialProduct> {
54:   if (!ids.length) return new Map();
55:   const rows = db.all<Omit<SocialProduct, 'available' | 'currency' | 'isNew'> & { created_at: string }>(`SELECT p.id,p.name,COALESCE(p.brand_name,'') brand,COALESCE(p.image,'') image,
56:     p.final_price price,CASE WHEN p.compare_at_price>p.final_price THEN p.compare_at_price END compareAtPrice,p.stock_status stockStatus,p.created_at FROM products p
57:     WHERE p.id IN (${ids.map(() => '?').join(',')}) AND p.status='ACTIVE' AND p.final_price>0
58:       AND p.stock_status IN ('AVAILABLE','LIMITED')
59:       AND (
60:         (NOT EXISTS(SELECT 1 FROM catalogue_variants v WHERE v.product_id=p.id AND v.status='ACTIVE')
```

## M27 — docs/design/zpim/D20-zpic-final-design-execution-plan.md
SHA256: `77736495ce342eaae682511ff8ddc12c536ff8db83739dea2426c423aefd449c`

```text
1: # D20 — ZPIC: التصميم النهائي وخطة التنفيذ
2: **الحالة:** **v1.1 — منقّح بعد مراجعة المالك (26/11) · بانتظار المراجعة النهائية — غير معتمد للتنفيذ. NO CODE.**
3: **الاسم:** **ZPIC = ZAYROVI Product Intelligence Core** — النواة المشتركة لذكاء بيانات المنتجات (تدرّج ZPIM بعد تدقيق D19).
4: **سجل المراجعة v1.0 → v1.1** (معالجة ملاحظات المالك الخمس + الإضافية):
5: 
6: | # | الملاحظة | موضع المعالجة |
7: |---|---|---|
8: | 1 | ملكية Quote-Token وحدودها مع Commerce Core | §4 — ملكية Commerce Core، توحيد تنفيذي خارج ZPIC |
9: | 2 | ProductIntel يحفظ مصدر كل حقل وتاريخ الجلب/التحقق والحداثة | §2 — fieldProvenance/verifiedAt/dataFreshness/confidence + امتدادات لكل مصدر |
10: | 3 | اتجاه التبعيات ومنع الدورات (الرسم v1.0 كان ملتبساً في BrightData/AYWEBS) | §1 + §8 — رسم موجه صريح وقواعد منع الدورات |
11: | 4 | سياسة Raw Store والكاش والترجمة، وفك ارتباط ZPIC باكتمال AI Core | §5 · §6 · §7 |
12: | + | فصل سجل المصادر عن مسارات الاكتساب (D19) | D19 v1.1 س1 + §1 هنا |
13: 
14: ---
15: 
16: ## §0 · المبدأ الحاكم (يثبّته المالك)
17: 
18: > **ZPIC نواة تنظّم ذكاء بيانات المنتجات — لا نواة تستحوذ على مسؤوليات الأنظمة الأخرى.**
19: > تستقل Z Lens وS BASE وAYWEBS بوظائفها، وتحصل على بنية بيانات مشتركة قابلة للتوسع. ما لا تملكه ZPIC صراحة:
20: > توقيع/تحقق الأسعار (Commerce Core) · التوصيات · Best Sellers · Analytics · أي منطق سلة/دفع/طلب.
21: 
22: **التثبيت بالمبدأ ② من التعريف المؤسسي (26/11 — `GLOSSARY-systems-definition.md`):**
23: «استقلالية المحركات — لا يُفرض محرك بحث أو استخراج موحد على جميع الأنظمة» ⇒ ZPIC تُوحِّد **بنية البيانات الذكية** (عقد ProductIntel/إثبات/كاش/خام) كخدمة اختيارية، ولا تستبدل ولا تفرض محركاً لأي نظام: adapters AYWEBS تبقى محرك استخراجه، SerpApi يبقى داخل Z Lens، ومحرك S BASE يبقى مالكاً لدلالات الجملة. كل انتقال connector إلى ZPIC قرار تكامل منفصل ببوّته — لا «توحيد محركات».
24: 
25: **ترتيب الصلاحيات + الركائز السبع مثبتة في D19 صفر (v1.4) — والفصل الملزم:** **ZPIC ≠ AI Core**: ZPIC ذكاء بيانات منتجات (خطوط حتمية)، AI Core قدرات ذكاء اصطناعي مشتركة — ZPIC يستدعيه لاحقاً كadapter اختياري، ولا يملك أي منهما دلالات الآخر.
26: 
27: **إجابات مراجعة المالك الخمس على التصميم (26/11):**
28: 
29: | فحص المالك | الجواب في هذه الوثيقة |
30: |---|---|
31: | لا يستبدل محركات الأنظمة | §0 + المبدأ ② أعلاه — التوحيد في بنية البيانات لا المحركات |
32: | لا يتدخل في منطق AYWEBS | §8 (فحص imports: لا استيراد ZPIC من src/aywebs) + معيار قبول §11-5 (git diff نصي صفر) |
33: | لا يغيّر دلالات S BASE | §2 امتدادات `ext.sbase` تحفظ MOQ/سلّم/دلالات الجملة + Mapper يحافظ على SbaseItem كما هو (P1-B) |
34: | لا يتحول إلى Commerce Core بديل | §10 حجب صريح (سلة/دفع/توقيع أسعار/توصيات) + حدود D16 |
35: | يحافظ على توسع AI Core مستقبلاً | §7 provider-adapter مستقل — adapter AI Core يُضاف لنفس الواجهة في مرحلته بلا تغيير ZPIC أو المستهلكين |
36: 
37: ## §1 · المعمارية المحدثة — اتجاهات صريحة وملكية لكل connector
38: 
39: ```text
40:    Z Lens (zayrovix)          S BASE (sbase)           AYWEBS (aywebs)
41:    lens·candidates·UX         lanes·scoring·MOQ        adapters §8·متاجر
42:    مالك مزوّده: SerpApi        مالك مزوّده: Apify-1688    مالك مزوّده: BrightData
43:         │                            │                        │
44:         │ pull (عند الحاجة)           │ pull (عميل أول)         │ push (نشر اختياري عند ملامسة ميزات جديدة)
45:         │                            │                        │  — BrightData لا يخرج من AYWEBS أبداً
46:    ┌────▼────────────────────────────▼────────────────────────▼────┐
47:    │                     ZPIC CORE (ملك الحدود هذي)                 │
48:    │ ① Connector Registry — سجل مركزي فوق discovery_sources        │
49:    │     مزوّدو ZPIC الحاليون: Apify(1688) فقط                     │
50:    │     مستقبل: Official API · Yiwugo · مزوّد ترجمة — كلها        │
51:    │     بconnectors يملكها ZPIC بنفسه (لا استعارة مزوّد منظومة)    │
52:    │ ② Acquisition Engine + Budget Guard                           │
53:    │ ③ Raw Store (بسياسة §5)   ④ Normalization → ProductIntel (§2) │
54:    │ ⑤ Translation (provider-adapter، §7)  ⑥ Image Line            │
55:    │ ⑦ Dedup  ⑧ Supplier Intel  ⑨ FX قراءة فقط (§3)  ⑩ Cache (§6) │
56:    │ ⑪ Quality & Validation                                        │
57:    └──────────────────────────────┬────────────────────────────────┘
58:                     خدمة الثقة السعرية الموحّدة (خارج ZPIC — §4)
59:                     مالكها: Commerce Core · موضعها: طبقة services
60:                     مستهلكوها: AYWEBS · zayrovix · Commerce Core
61:    Analytics ◄── بيانات مبيعات فعلية        Recommendations ◄── تفاعل + منتجات
62:    Best Sellers ◄── مبيعات فعلية            (الثلاثة تطلب من ZPIC بيانات منظمة فقط)
63: ```
64: 
65: **قواعد الاتجاه (تُقرأ مع §8):**
66: 1. اتجاه واحد دائماً: **المستهلك → ZPIC → مزوّد ZPIC الخارجي**. ZPIC لا يستدعي أي منظومة، ولا أحد يستدعي داخلها عكسياً.
67: 2. كل منظومة تبقى **مالك مزوّدها الحالي** (مزوّد = وصول/جلب فقط — **الاستخراج سكريبتات المنظومة نفسها**): SerpApi ملك Z Lens (للمدخل البصري فقط)، BrightData ملك AYWEBS، Apify-1688 ملك S BASE اليوم — وينتقل لـZPIC فقط عند بوّة P1-B كconnector يملكه ZPIC ويُستهلك به.
68: 3. AYWEBS تشارك ZPIC عبر **النشر** (push) عند ملامسة ميزات جديدة، لا عبر قيادة adaptersها من ZPIC.
69: 4. لا استعارة مزوّد بين المنظومات: من يحتاج مزوّداً جديداً يملك connectorه وميزانيته.
70: 
```

## M28 — AGENTS.md
SHA256: `774025c249121a4f8d28babdfd605aeb472ba0555b3a3fe7f8e6c9ada9a5fc2e`

```text
1: # Development guidance for ZAYROVI
2: 
3: Read [the owner-approved development and evolution agreement](docs/architecture/DEVELOPMENT_AND_EVOLUTION_AR.md) before architectural changes or new features. It applies to human contributors and coding agents across this repository. See also the contributor link in README.md.
4: 
5: ## Required direction
6: 
7: - This is feature-building and experimentation, not a production launch. Continue implementing and testing functionality; do not force an infrastructure migration or microservices rewrite.
8: - Keep a modular application with explicit domain boundaries. Separate business logic from HTTP/UI and progressively contain database access within domain-specific modules. Reuse existing abstractions; do not introduce speculative framework layers.
9: - Existing SQLite calls, local filesystem storage and process-local state are not automatically PostgreSQL-, S3- or multi-instance-ready. Document real gaps. Add appropriate seams incrementally when touching those areas; do not claim configuration-only portability.
10: - Preserve behavior, pricing, authorization, transactions, public/private file boundaries and backwards compatibility. Refactor large mixed-responsibility files incrementally, not through unrelated broad rewrites.
11: - Bound expensive work and list growth. Test regressions and representative data growth as features are added. Distinguish functional tests, local benchmarks and actual production/device measurements; do not promise capacity or latency without evidence.
12: - Stronger CPU is not a substitute for these boundaries. Splitting workers, databases or services is a later, measured decision with contracts and migration/rollback planning.
13: 
14: ## Owner constraints
15: 
16: - Keep current hosting/storage configuration unless separately authorized. No purchases, paid-plan upgrades, database/file migration, destructive resets or deletion of content under the authority of this guidance alone.
17: - Stripe is test-only; the owner plans to remove it before release. Do not expand this into a live-payment implementation without a new decision.
18: - Protect experimental CMS/configuration data too. A later migration needs backups and a tested restore/rollback path.
19: 
20: For each delivery, state what changed, what was actually tested, and what remains unverified. Record materially different architectural decisions, their tradeoffs and owner approval rather than silently replacing this agreement.
21: 
22: ## Database changes
23: 
24: Consult [the schema inventory and staged backlog](docs/architecture/DATABASE_STRUCTURE_INVENTORY_AR.md). Run `npm run audit:database` and the schema/reopen/migration tests listed there when changing relationships, indexes or bootstrapping. New child-FK index gaps require an appropriate index or an explicitly justified review entry in `docs/architecture/database-index-review.json`; legacy entries are pending investigation, not proof of optimal indexing. Keep that backlog current when resolving gaps. Verify upgrades and preservation of existing data, not only creation of empty tables.
25: 
26: `runSchema` now rolls back its batch and propagates errors; use `IF NOT EXISTS` or explicit column checks, never depend on swallowed DDL errors. Its splitter supports simple DDL with quoted/comment semicolons, not trigger bodies or transaction-control statements. See [schema/restore safety](docs/architecture/SQLITE_SCHEMA_AND_RESTORE_SAFETY_AR.md). Test backup restoration only in isolation (`npm run backup:verify -- <backup-file>`); that command does not boot the app or verify uploads, and is not permission to overwrite a running database.
27: 
28: ## Current client scope (owner decision)
29: 
30: New client features and UI fixes target the mobile application. Website/client UI updates are paused until the owner makes a separate decision; do not mirror mobile changes into `client/` without approval. Shared backend work remains separately scoped and must preserve API contracts.
```

## M29 — docs/architecture/DEVELOPMENT_AND_EVOLUTION_AR.md
SHA256: `7143384d8c4cb8e64356d97bbc1e3a7f7101f30e334532f258252dace6ae3d9f`

```text
1: # اتفاق تطوير ZAYROVI والتحضير للتوسّع
2: 
3: **الحالة: توجّه وافق عليه صاحب المشروع وسجّله للمطوّرين اللاحقين.**
4: 
5: ## 1. المرحلة والهدف
6: 
7: نحن في مرحلة تصميم التطبيق وإضافة الوظائف وتجربتها، وليس إطلاق تشغيل تجاري. لا نؤخر البناء لشراء خدمات إنتاجية أو لإنشاء microservices. نستخدم بيانات اختبار، ونختبر الوظائف فعليًا دون حذفها أو تبسيط المشروع لإخفاء مشاكل الأداء.
8: 
9: الهدف: **تطبيق واحد بحدود داخلية واضحة الآن، يمكن تطويره ونقل أجزائه تدريجيًا لاحقًا، دون إعادة كتابة من الصفر.** تكلفة الاستضافة وقوة CPU لا تعوّضان تنظيم الكود؛ ولا تُعتبر اختبارات الوظائف وحدها إثباتًا لتحمل الحمل أو سلاسة الهاتف.
10: 
11: ## 2. الحقيقة الحالية، لا افتراضات الجاهزية
12: 
13: - الخلفية مقسمة إلى مجالات مثل CRM والكتالوج والمخزون والمشتريات والعملاء، لكنها تشترك حاليًا في عملية خادم وقاعدة SQLite.
14: - التطبيق الأصلي يفصل API والميزات والتصميم والحالة؛ وتوجد عقود مشتركة في `shared`.
15: - توجد استعلامات مرتبطة بـSQLite مباشرة داخل مسارات، وملفات كبيرة تجمع مسؤوليات كثيرة؛ ترتيب المجلدات وحده لا يعني استقلال المجالات.
16: - التخزين في مواضع يعتمد على ملفات محلية، وبعض المسارات مرتبطة بمكان قاعدة البيانات. دعم رفع النسخ الاحتياطية إلى S3-compatible ليس تنفيذًا عامًا لتخزين صور التطبيق على S3.
17: - الانتقال إلى PostgreSQL أو S3 أو عدة خوادم **ممكن لكنه غير جاهز بمجرد تغيير متغيرات البيئة**. لا تُقدَّم هذه الإمكانات كميزات مكتملة قبل تنفيذها واختبارها.
18: - إعدادات المستودع لا تثبت خطة الخدمة الفعلية أو النسخة المثبتة. راجع deployment identity والبيئة الحقيقية عند التشخيص.
19: 
20: ## 3. قواعد كل وظيفة جديدة
21: 
22: 1. **حدود المجال:** ضع السلوك داخل مجاله الحالي. افصل منطق العمل عن HTTP وعن JSX. المسار يتحقق من الطلب والصلاحيات ويستدعي خدمة ويحوّل النتيجة إلى رد، ولا يجمع سير عمل كاملًا في ملف متضخم.
23: 2. **الوصول إلى البيانات:** وجّه العمل الجديد تدريجيًا إلى وحدات وصول للبيانات خاصة بالمجال، بدل زيادة SQL الموزع. أبق تفاصيل SQLite خلف هذه الحدود قدر الإمكان. لا تنشئ abstraction عامة بلا حاجة، ولا تعِد كتابة الاستعلامات القديمة كلها دفعة واحدة.
24: 3. **التخزين:** وجّه العمل الجديد/المعدّل نحو واجهة واضحة للرفع والقراءة والحذف يمكن تنفيذها محليًا ثم بمزوّد خارجي. افصل الملفات الدائمة عن الكاش القابل لإعادة التوليد، والملفات العامة عن الوثائق الخاصة. لا تجعل واجهة المستخدم تعتمد على مسار ملف مطلق على الخادم.
25: 4. **الاعتمادات:** استخدم الاعتمادات الصريحة والعقود الموجودة بدل إنشاء اتصالات قاعدة أو عملاء تخزين أو حالات عامة جديدة داخل كل ميزة. العقود المشتركة تُحفظ في مكان مناسب مثل `shared`، ولا تُنسخ عبر التطبيق والموقع والخادم.
26: 5. **حجم الملفات:** فكّك الملفات الكبيرة بحسب المسؤولية عند العمل عليها. لا توجد حاجة لتقسيم شكلي حسب عدد الأسطر؛ المطلوب تقليل الترابط وتسهيل الاختبار، دون تغيير سلوك غير ذي صلة.
27: 6. **العمليات الثقيلة:** لا تُضف معالجة غير محدودة للصور/OCR أو قوائم بيانات كاملة لمجرد توفر CPU لاحقًا. ضع حدودًا للتوازي والانتظار، واستخدم pagination وvirtualization حيث يلزمان، وحافظ على التصنيف الصحيح للفشل وإعادة المحاولة.
28: 7. **الصلاحيات والنتائج:** أي نقل داخلي يحافظ على المصادقة وCSRF وRBAC والأسعار والمعاملات وحدود إتاحة المحتوى وخصوصية الملفات. لا تُخزّن أسعارًا أو بيانات شخصية في كاش عام لتسريعها.
29: 8. **الاختبار المتواصل:** اختبر الوظيفة والارتدادات ونمو البيانات والأداء مع كل مجموعة إضافات. لا نؤجل اكتشاف اختناقات الأداء إلى اكتمال المشروع، ولا نقدّم نسب تحسن أو وعود سعة بلا قياس.
30: 
31: ## 4. التوسّع المستقبلي: متطلبات لا وعود جاهزة
32: 
33: | الخطوة المحتملة | ما يجب تحضيره والتحقق منه |
34: |---|---|
35: | CPU/RAM أعلى وخطة مدفوعة | قياس المورد المختنق، والتحقق من الإعدادات والتخزين؛ لا وعد بتسارع خطي |
36: | S3/CDN للصور | واجهة تخزين، مفاتيح ملفات وروابط مناسبة، ترحيل آمن، فصل العام والخاص وسياسات الوصول |
37: | PostgreSQL مستقلة | فصل الوصول للبيانات، مراجعة SQL والمعاملات والتحويل إلى I/O غير متزامن، ترحيل وتحقق واسترجاع |
38: | worker للصور/OCR | طابور وعقود مهام وحدود عمل، retries محدودة وidempotency ومعالجة الفشل |
39: | عدة نسخ API | حالة مشتركة مناسبة، وعدم الاعتماد على القرص المحلي أو قفل داخل عملية واحدة، ومنع تكرار المهام الدورية |
40: | فصل CRM أو مجال آخر | دليل على الحاجة وحدود وعقود بيانات وصلاحيات واضحة، لا فصل مبكر لمجرد زيادة عدد الخدمات |
41: 
42: تُنفّذ هذه الخطوات حسب الحاجة المقاسة وموافقة المالك، لا كتحويل شامل أثناء إضافة ميزة عادية. لا نشارك ملف SQLite محليًا بين خوادم مستقلة كاختصار للتوسّع.
43: 
44: ## 5. قيود وقرارات المالك حاليًا
45: 
46: - نواصل إضافة الوظائف وتجربتها على الخدمات الحالية إلى حين قرار الترقية.
47: - Stripe تجريبي فقط، وخطة المالك إزالته قبل الإصدار؛ لا يُفتح مشروع دفع حقيقي من تلقاء المطوّر.
48: - لا تغيير لإعدادات القرص أو شراء خدمات أو نقل قاعدة/ملفات أو حذف بيانات بلا موافقة منفصلة. هذه الوثيقة ليست إذنًا بالتنفيذ أو الإنفاق.
49: - حتى بيانات التجربة قد تمثل تعب إعداد CMS؛ لا تُعد تهيئة القاعدة أو تمسح المحتوى لإصلاح مشكلة. قبل أي ترحيل لاحق، تُؤخذ نسخة ويُختبر الاسترجاع وخطة الرجوع.
50: 
51: ## 6. قائمة مراجعة التسليم
52: 
53: - هل الإضافة في المجال الصحيح وتستعمل العقود القائمة؟
54: - هل منطق العمل منفصل بما يكفي عن HTTP والعرض وتفاصيل التخزين؟
55: - هل زادت SQL أو ملفات محلية أو حالة عامة موزعة بلا ضرورة؟
56: - هل السلوك والصلاحيات والأسعار والملفات الخاصة محفوظة؟
57: - هل القوائم والعمل الثقيل محدودة الكلفة مع نمو البيانات؟
58: - ما الاختبارات والقياسات التي نُفّذت فعلًا، وما الذي بقي غير متحقق؟
59: - هل تغيّر عقد عام؟ وثّق التوافق والترحيل وخطة الرجوع إن لزم.
60: - هل التغيير بنية تحتية أو تكلفة أو تغيير بيانات؟ اطلب الموافقة قبل التنفيذ.
61: 
62: أي تغيير جوهري لهذا التوجه يُوثّق كقرار جديد مع السبب والبدائل والأثر وموافقة المالك. لا تُعدّل الاتفاق بصمت لتبرير اختيار جديد.
63: 
64: ## مراجع مرتبطة
65: 
66: - [تدقيق الأداء وقيوده](../performance/PERFORMANCE_AUDIT_2026-11-05_AR.md)
67: - [إصلاحات تفاعل التطبيق](../maintenance/native-interaction-repair-2026-11-05.md)
68: - [إصلاحات مسارات الصور والصفحات](../maintenance/performance-repair-2026-11-05.md)
69: - [وثيقة توسّع مسار المنتج التاريخية](../ARCHITECTURE_SCALE.md): وصف أقدم ومحدود النطاق؛ ليس إثباتًا أن كل تحضيرات هذه الوثيقة منفذة.
```

## M30 — web/runtime/routes.mjs
SHA256: `ca5bf1558d23460af676189ff87cbb059f37b108bc90411387dc02ddd3ae862d`

```text
8: // Evaluate on the unchanged incoming URL; forwarding must preserve the query and method.
9: export function routeSurface({ pathname, searchParams }) {
10:   const path = pathname.replace(/\/+$/, '') || '/';
11:   if (['/admin', '/admin-build'].some(prefix => startsAt(path, prefix))) return 'admin';
12:   if (path === '/' && returns.some(key => searchParams.has(key))) return 'legacy';
13:   if (['/', '/ar', '/robots.txt', '/sitemap.xml'].includes(path) || startsAt(path, '/site-assets') ||
14:       legalPaths.includes(path.replace(/^\/(?:ar\/)?/, '')) ||
15:       /^\/(?:ar\/)?[prs](?:\/|$)/.test(path)) return 'landing';
16:   // Includes API, media/uploads, old SPA assets, reset/native OAuth, Published shares and association files.
17:   return 'legacy';
18: }
19: 
20: export function shareRoute(path) {
```

## M31 — src/back-office/routes.ts
SHA256: `92d196cbba1bb392826818ba93735d4410b3e8f6b2f2e74269a1a57c63783334`

```text
1: /**
2:  * ZAYROVI Back Office (P2.0) — API de la coquille et du framework de ressources.
3:  *
4:  * Montée sous `/api/admin/back-office` depuis le router admin existant : elle hérite donc du
5:  * cookie de session (`Path=/api/admin`), de la règle CSRF sur les écritures et des mêmes gardes
6:  * que tout le reste du back office. Aucun nouveau système :
7:  *   • autorisation  → `requireAdmin` (session + legacy) et `can()` (src/erp-core/permissions) ;
8:  *   • audit         → `writeAuditEvent` (src/erp-core/audit), rédacteur unique ;
9:  *   • identité      → `resolveEmployee` (src/erp-core/identity) ;
10:  *   • modules       → `ERP_MODULES` (src/erp-core/modules) ;
11:  *   • ressources    → registry dérivé de `src/back-office/resources.ts`.
12:  *
13:  * Tout est en LECTURE seule en P2.0 : la coquille décrit l'espace de travail, elle ne déplace
14:  * aucune écriture métier. Les écrans continuent d'appeler leurs routes actuelles.
15:  */
16: import path from 'node:path';
17: import { Router, type Request, type Response } from 'express';
```

```text
108: 
109: export function createBackOfficeRouter(db: QatafoDatabase): Router {
110:   const router = Router();
111: 
112:   /** Contexte minimal de la coquille : qui est connecté, ce qu'il voit, ce qui existe. */
113:   router.get('/context', requireAdmin(db), (req: BackOfficeRequest, res: Response) => {
114:     const admin = identity(req);
115:     const navigation = backOfficeNavigation(db, admin.role);
116:     res.json({
117:       success: true,
118:       data: {
119:         frameworkVersion: BACK_OFFICE_FRAMEWORK_VERSION,
120:         role: admin.role,
121:         legacyPermissions: permissionsForRole(admin.role),
122:         employee: (() => {
123:           const employee = resolveEmployee(db, admin.id);
124:           return employee ? {
125:             code: employee.employeeCode, label: employee.fullName || null,
126:             jobTitle: employee.jobTitle || null, status: employee.status,
127:             branch: employee.branchName ?? null, department: employee.departmentName ?? null,
128:           } : null;
129:         })(),
130:         counts: navigation.counts,
131:         domains: navigation.domains,
132:         roadmap: navigation.roadmap,
133:         session: { name: admin.name, email: admin.email },
134:       },
135:     });
136:   });
137: 
138:   /** Navigation de la barre latérale — dérivée, jamais recopiée (groupes, ordre, visibilité). */
139:   router.get('/navigation', requireAdmin(db), (req: BackOfficeRequest, res: Response) => {
140:     res.json({ success: true, data: backOfficeNavigation(db, identity(req).role) });
141:   });
142: 
143:   /** Descripteurs de ressources, avec le drapeau « ce rôle peut ouvrir cet écran ». */
144:   router.get('/resources', requireAdmin(db), (req: BackOfficeRequest, res: Response) => {
145:     const admin = identity(req);
146:     const items = resourceDescriptors().map((descriptor) => ({
147:       ...publicDescriptor(descriptor),
148:       visible: hasPermission(admin.role, descriptor.navPermission as AdminPermission)
149:         || can(db, admin.role, { module: descriptor.permissionModule ?? descriptor.module, action: 'read', resourceType: null }).allowed,
```

## M32 — client/src/admin/api.ts
SHA256: `b58201c8f37c624790275c619ea9dc699d6757ae86a35bececb2b0f53761dcb0`

```text
21:   else sessionStorage.removeItem(CSRF_KEY);
22: }
23: 
24: export async function adminApi<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
25:   const headers = new Headers(options.headers);
26:   if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
27:   const csrf = sessionStorage.getItem(CSRF_KEY);
28:   if (csrf && !['GET','HEAD'].includes(String(options.method || 'GET').toUpperCase())) headers.set('x-csrf-token', csrf);
29:   const response = await fetch(`/api/admin${endpoint}`, { ...options, headers, credentials: 'same-origin' });
30:   const contentType = response.headers.get('content-type') || '';
31:   const payload = contentType.includes('application/json') ? await response.json() : await response.text();
32:   if (!response.ok) {
33:     if (response.status === 401 && endpoint !== '/auth/login') {
34:       setCsrfToken(null);
```

## M33 — src/zsourcing/routes.ts
SHA256: `c2b03eb6a3ddcc481d46d62b5dc48af0147b577e1ddeeea5bc144966d33fd438`

```text
1: /**
2:  * Z Sourcing — مسارات REST (المرحلة 3 من الأمر التنفيذي للمالك 28/11).
3:  *
4:  * الحدود المعمارية المطبّقة:
5:  *  • هذه المسارات **جديدة ومستقلة** — لا تلمس /api/sbase ولا AYWEBS ولا Z Lens.
6:  *  • Nexscope مزوّد خارجي عبر adapter (`nexscope.ts`) — الواجهة تستهلك
7:  *    `ZSourcingProvider` لا بنية المزوّد.
8:  *  • بلا مفتاح على الخادم: رفض 503 صادق — لا واجهة شكلية ولا بيانات وهمية
9:  *    (قاعدة 7 من الأمر).
10:  *  • الاستجابة تحمل `raw` كما وصل — شفافية كاملة حتى نقطة التوقف (اختبار حقيقي
11:  *    على 1688) ثم تُقيَّد الحقول الموثّقة حيّاً.
12:  */
13: import { Router, type Request, type Response } from 'express';
14: import multer from 'multer';
15: 
16: import type { QatafoDatabase } from '../db/database';
17: import { normalizeUploadedImage } from '../services/imageValidation';
18: import { createZsourcingMcpRouter } from './mcp';
19: import { zsourcingFx } from './fx';
20: import { normalizeZsourcingDetail } from './detail';
21: import { createNexscopeProvider, nexscopeConfigured, ZSourcingError } from './nexscope';
22: import { looksChinese, prepareSearchQuery } from './translation';
23: 
24: function failure(res: Response, error: unknown): Response {
25:   const err = error instanceof ZSourcingError
26:     ? error
27:     : new ZSourcingError('ZS_UNKNOWN', 'خطأ غير متوقّع في Z Sourcing.', 502);
28:   const payload: Record<string, unknown> = { success: false, code: err.code, error: err.message };
29:   if (err.providerCode) payload.providerCode = err.providerCode;
30:   if (err.retryAfterMs !== null) payload.retryAfterMs = err.retryAfterMs;
31:   return res.status(err.status).json(payload);
32: }
33: 
34: const NOT_CONFIGURED = {
35:   success: false,
36:   code: 'ZS_NEXSCOPE_NOT_CONFIGURED',
37:   error: 'مفتاح Nexscope غير مضبوط على الخادم — Z Sourcing موقوف حتى يضبط المالك المفتاح في env.',
38: };
39: 
40: export function createZSourcingRouter(db: QatafoDatabase): Router {
41:   const router = Router();
42:   const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 } });
43:   /* سعر الصرف المرجعي يُقرأ عند كل نداء — تحديث مزوّد الصرف الحي يظهر فوراً. */
44:   const fx = () => zsourcingFx(db);
45: 
46:   router.post('/search', async (req: Request, res: Response) => {
47:     const body = (req.body ?? {}) as Record<string, unknown>;
48:     const zhQuery = typeof body.zhQuery === 'string' ? body.zhQuery.trim() : '';
49:     const query = typeof body.query === 'string' ? body.query.trim() : '';
50:     if (!zhQuery && !query) {
51:       return res.status(400).json({ success: false, code: 'ZS_QUERY_EMPTY', error: 'كلمة بحث مطلوبة.' });
52:     }
53:     if (!nexscopeConfigured()) return res.status(503).json(NOT_CONFIGURED);
54:     let provider;
55:     try { provider = createNexscopeProvider(); } catch (error) { return failure(res, error); }
56:     try {
57:       /*
58:        * تصحيح المالك 28/11: لا AI في البحث إطلاقاً — AI Core لمحادثة CLEAN حصراً.
59:        * zhQuery الصريحة تُمرَّر كما هي؛ وكلمة المستعمل تمرّ كما هي (الموثّق:
60:        * صينية ≤50 — وما زاد رفض صادق ZS_QUERY_TOO_LONG قبل كلفة المزوّد).
```

## M34 — src/sbase/routes.ts
SHA256: `e5ff65c8f7c1f81dfff439a7b1efcfef30fc11657096bb4416ad977cb19442e1`

```text
1: /**
2:  * S Base — مسارات البحث (مزوّد Apify + قناة الصورة).
3:  *
4:  *   GET  /api/sbase/sources → المتاجر + قدراتها الحقيقية + readiness
5:  *   POST /api/sbase/search  → بحث بكلمة على **المتاجر المختارة**، كل واحد بوحدو،
6:  *                              بالتوازي، وكل واحد بزمنو/خطئو/كاشو الخاص
7:  *   POST /api/sbase/item    → بطاقة منتج (product_detail عبر Apify)
8:  *   POST /api/sbase/image   → بحث بصورة على 1688: الصورة تُرسل **base64** في
9:  *                              POST واحد للـServer actor — بلا نشر رابط عمومي
10:  *   GET  /api/sbase/health  → حالة المفاتيح (بلا أي كشف)
11:  *
12:  * الفكرة: شريط بحث واحد، أما **ما فماش محرّك موحّد**: كل متجر يبقى نداء مستقلّ،
13:  * ونتائجه تتجمّع في مجموعة موسومة باسمه، والفلتر في الشاشة يخفي/يظهر المجموعات.
14:  * لهذا الزمن والخطأ والكاش معروضين **لكل متجر** موش للكل.
15:  *
16:  * 26/11/2026 — قرار المالك (نهائي): مزوّد واحد = Apify. الترتيب احترم العقد:
17:  * المزوّد الجديد بُني جانب القديم، فُعّل بمتغيّر بيئة، والتحقيق الحيّ بمفتاح
18:  * المالك يتمّ على الخادم المنشور — وما يبقى التطبيق بلا مصدر لحظة.
19:  */
20: import { Router } from 'express';
21: import multer from 'multer';
22: 
23: import {
24:   SBASE_IMAGE_SOURCES,
25:   SBASE_IMAGE_SOURCE,
26:   describeSbaseSources,
27:   findSbaseSource,
28:   validateSbaseQuery,
29:   type SbaseProviderId,
30:   type SbaseSourceDescriptor,
31:   type SbaseSupports,
32: } from './descriptors';
33: import { SbaseError } from './errors';
34: 
35: /** عقد توفر المتغيّرات — نوع محلي بنيوي مطابق لكاتب العقد المحقون من
36:  * نقطة التركيب (server.ts هو مفتاح الحدود المشروع للمراجع، لا sbase). */
37: type SbaseAvailability = 'available' | 'unavailable' | 'unknown';
38: export interface SbaseVariantContractInput {
39:   attribute: string;
40:   productAvailability: SbaseAvailability;
41:   source?: string | null;
42:   variants: Array<{ value: string; color?: string | null; availability: SbaseAvailability; reason: string }>;
43: }
44: import {
45:   apifyConfigured,
46:   apifyImageBase64,
47:   apifyImageEndpoint,
48:   APIFY_IMAGE_MAX_RESULTS,
49:   isApifyLegacyDisabled,
50:   runApifyDetail,
51:   runApifySearch,
52:   searchApifyAliexpressByImage,
53:   searchApifyByImage,
54: } from './apify';
55: import { extractProducts, missingFacets, type SbaseProduct } from './extract';
56: import { extractDetail, type SbaseDetail } from './detail';
57: import { normalizeUploadedImage } from '../services/imageValidation';
58: import type { PricingRules } from '../services/pricing';
59: import { estimateSbasePrice, type SbasePriceEstimate } from './pricing';
60: import { sbaseImageFailureFrom } from './image';
```

## M35 — src/ocerex/pipeline.ts
SHA256: `167a3c20c555b0f9c0421cd16cfec572f2640b381b9839d1800f5035852113cc`

```text
1: import { InvalidImageError } from '../services/imageValidation';
2: import { getExchangeRate, type PricingRules } from '../services/pricing';
3: import { markStruckPrices, prepareOcerexImage } from './imageService';
4: import { tokensFromWords, type OcerexOcrReader } from './ocrService';
5: import { resolveOcerexPrices } from './priceResolver';
6: import type { OcerexDecision } from './types';
7: 
8: export async function analyzeOcerexImage(
9:   input: Buffer,
10:   declaredMimeType: string | undefined,
11:   reader: OcerexOcrReader,
12:   rules?: PricingRules,
13: ): Promise<{ decision: OcerexDecision; width: number; height: number }> {
14:   const prepared = await prepareOcerexImage(input, declaredMimeType);
15:   const read = await reader(prepared.analysis);
16:   const tokens = await markStruckPrices(prepared.analysis, tokensFromWords(read.words));
17:   const decision = resolveOcerexPrices(tokens, {
18:     currencySupported: (code) => !rules || getExchangeRate(rules, code) != null,
19:   });
20:   return { decision, width: prepared.width, height: prepared.height };
21: }
22: 
23: export function ocerexFailureCode(error: unknown): 'INVALID_IMAGE' | 'PROCESSING_ERROR' {
24:   if (error instanceof InvalidImageError || (error as { code?: string })?.code === 'INVALID_IMAGE') return 'INVALID_IMAGE';
25:   return 'PROCESSING_ERROR';
26: }
```

## M36 — src/zayrovix/services/lensPipeline.ts
SHA256: `5524244a7fac7571eb2819fe9359c9e70ce7b4e5d471c5ed6699b2051b975a08`

```text
1: import { createHash } from 'node:crypto';
2: import type { QatafoDatabase } from '../../db/database';
3: import type { OcrPriceReport } from './ocrPrices';
4: import type { ZayrovixScannedCode } from './codeScanner';
5: import { recognizeImage } from './lensEngine';
6: import type { ZayrovixCandidate, ZayrovixIdentification } from '../types';
7: import type { AiExecutionLane } from '../../ai-core/contracts';
8: import { AiLaneBoundResult } from '../../ai-core/execution';
9: import { getZayroviAiCore } from '../../ai-core/core';
10: import { readCanonicalLensCache, writeCanonicalLensCache } from './lensCache';
11: 
12: /**
13:  * ZAYROVI Lens pipeline — SEE → READ → UNDERSTAND → EXTRACT → VERIFY.
14:  * Orchestre Vision via AI Core + OCR (Tesseract, image entière/améliorée/segments)
15:  * + codes (ZXing) + correspondances visuelles (Google Lens), puis fusionne en
16:  * un résultat standard avec confiance et avertissements. Aucune valeur inventée.
17:  */
18: 
19: export interface LensPricing {
20:   sale_price: number | null;
21:   original_price: number | null;
22:   shipping_price: number | null;
23:   total_price: number | null;
24:   currency: string | null;
25:   discount_percent: number | null;
26: }
27: 
28: export interface LensStandardResult {
29:   image_id: string;
30:   products: Array<{ name: string; brand: string | null; category: string; price: number | null; currency: string | null }>;
31:   pricing: LensPricing;
32:   seller: string | null;
33:   url: string | null;
34:   confidence: number;
35:   verified: boolean;
36:   warnings: string[];
37:   cache_hit: boolean;
38:   identification: ZayrovixIdentification | null;
39:   visual_matches: ZayrovixCandidate[];
40:   sources: {
41:     vision: { confidence: number; identified: boolean };
42:     ocr: { text_chars: number; confidence: number; segments: number };
43:     code: { kind: string; value: string } | null;
44:     visual_matches: number;
45:   };
46: }
47: 
48: export function hashImage(image: Buffer): string {
49:   return createHash('sha256').update(image).digest('hex');
50: }
51: 
52: function close(a: number | null, b: number | null, tolerance = 0.015): boolean {
53:   if (a == null || b == null) return false;
54:   const base = Math.max(Math.abs(a), Math.abs(b), 0.01);
55:   return Math.abs(a - b) / base <= tolerance;
```

## M37 — src/services/pricing.ts
SHA256: `e952d6e8cda906c2ba3973a08547f88985209e49a41fb070c0ecfe3fcda1e036`

```text
1: export type CustomsCategoryStatus = 'ALLOWED' | 'WARNING' | 'RESTRICTED';
2: 
3: export interface CustomsCategory {
4:   id: string;
5:   label: string;
6:   keywords: string[];
7:   customsRate: number;
8:   tvaRate: number;
9:   defaultWeightKg: number;
10:   status: CustomsCategoryStatus;
11: }
12: 
13: export interface PricingRules {
14:   id: string;
15:   version: number;
16:   rateEUR: number;
17:   rateUSD: number;
18:   rateGBP: number;
19:   rateJPY: number;
20:   exchangeBufferPercent: number;
21:   freightPerKgTND: number;
22:   localDeliveryTND: number;
23:   commissionPercent: number;
24:   minimumCommissionTND: number;
25:   rpdPercent: number;
26:   rpdMinimumTND: number;
27:   defaultTvaRate: number;
28:   expressFeeTND: number;
29:   categories: CustomsCategory[];
30:   /**
31:    * Provenance des taux de change (audit 23/09/2026) :
32:    * 'seed' = valeurs d'installation, 'live' = API de change (src/services/fxRates.ts),
33:    * 'manual' = saisie admin — la synchronisation automatique se suspend.
34:    */
35:   fxSource?: string;
36:   /**
37:    * Taux LIVE des devises secondaires (TND par unité) — CAD, AUD, PLN, SEK, TRY,
38:    * INR, EGP, SAR, AED… Remplis UNIQUEMENT par la synchronisation de marché
39:    * (`fxRates.ts`), jamais par une valeur codée en dur : sans taux de marché, la
40:    * devise reste non cotée (pas de devis) plutôt que mal convertie.
41:    */
42:   extraRates?: Record<string, number>;
43:   fxUpdatedAt?: string;
44:   updatedAt: string;
45: }
46: 
47: /**
48:  * Plafond sanitaire du total commande (audit 23/09/2026) : au-delà, la commande
49:  * exige un accompagnement humain (négociation, acompte, assurance) plutôt qu'un
50:  * tunnel en ligne. 100 000 TND ≈ un panier premium excessif pour la beta.
51:  */
52: export const MAX_ORDER_TOTAL_TND = 100_000;
53: 
54: /**
55:  * Garde-fou « cargo lourd » (matrice management 23/09/2026) : au-delà de 5 kg
```

## M38 — src/services/cartPriceTrust.ts
SHA256: `0ba4a3479258d89c72bd8505d76c369308eae78d14298bf4fab71bea1f249b35`

```text
1: import { catalogId } from '../catalogue/localSale';
2: import type { QatafoDatabase } from '../db/database';
3: import {
4:   inspectZayrovixPriceToken,
5:   verifyZayrovixPriceToken,
6: } from '../zayrovix/priceQuote';
7: import type { CartItem } from '../types';
8: 
9: /**
10:  * CONFIANCE DU PRIX AU MOMENT DE LA COMMANDE (05/10/2026).
11:  *
12:  * Le défaut fermé ici : le panier mémorisait `priceVerificationStatus` mais pas
13:  * la preuve signée du prix. La commande faisait donc confiance à un statut —
14:  * une chaîne de caractères — et un prix attesté il y a trois semaines devenait
15:  * un montant encaissable sans qu'aucune source ne soit relue.
16:  *
17:  * Règle désormais : une ligne `VERIFIED` doit présenter, AU MOMENT de la
18:  * commande, le jeton signé par le serveur (`createZayrovixPriceToken`) pour
19:  * exactement le prix, la devise, le titre et le lien de la ligne. Le jeton porte
20:  * sa propre expiration (30 minutes par défaut, comme la cotation Lens). Passé
21:  * ce délai, la ligne est `STALE` : la commande est refusée avec la raison, et
22:  * rien n'est créé — pas de commande bloquée, pas de montant périmé encaissé.
23:  *
24:  * Le chemin manuel historique n'est PAS modifié : une ligne `PENDING_MANUAL`
25:  * suit la revue humaine existante (contrat de variante, confirmation ZAYROVI).
26:  */
27: 
28: /** Durée de vie de la cotation Lens ; le jeton signé la porte lui-même. */
29: export const CART_QUOTE_TTL_MS = 30 * 60_000;
30: 
31: /**
32:  * Fenêtre accordée aux lignes écrites AVANT la persistance des jetons : leur
33:  * ajout a bien été vérifié par le serveur, mais la preuve n'a pas été gardée.
34:  * On accepte une ligne récente, jamais une ligne ancienne.
35:  */
36: export const CART_QUOTE_LEGACY_GRACE_MS = 30 * 60_000;
37: 
38: export type CartLinePriceTrustStatus = 'FRESH' | 'MANUAL' | 'STALE';
39: 
40: export interface CartLinePriceTrust {
41:   itemId: string;
42:   status: CartLinePriceTrustStatus;
43:   reason: string;
44:   /** Expiration de la cotation signée, quand elle existe et est authentique. */
45:   expiresAt: string | null;
46: }
47: 
48: export interface CartPriceTrustReport {
49:   lines: CartLinePriceTrust[];
50:   /** Lignes qui interdisent la création de la commande. */
51:   blocking: CartLinePriceTrust[];
52:   byId: Record<string, CartLinePriceTrust>;
53: }
54: 
55: function lineTrust(
```
