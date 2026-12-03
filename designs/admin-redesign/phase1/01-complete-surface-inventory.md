# 01 — الجرد الكامل للأسطح (Complete Surface Inventory)

Phase 1 · Deep Technical Surface Mapping · تاريخ الإنتاج: 03/12/2026

المصدر البرمجي: `src/back-office/resources.ts` (63 مدخل navigable — محلل بلاطات كامل) + `client/src/admin/` (مكونات مقاسة سطراً سطراً) + `src/admin/routes.ts` (120 endpoint) + قاعدة SQLite (**187 جدول**). كل سطر مستخرج من الكود — ما تعذر قياسه موثق «TBF» (To Be Verified) دون افتراض.

## منهجية المعرّفات (منع الاحتساب المزدوج)

| البادئة | التعريف | المستوى |
|---|---|---|
| `S-NNN` | سطح ملاحة (أحد ال63) — مسار URL مستقل | L1 |
| `S-101..105` | شاشات داخلية أعلى المستوى خارج القائمة | L1 |
| `S-NNN/V` | شاشة تفصيل (فعل view) | L2-in-screen |
| `S-NNN/C` · `S-NNN/E` | نموذج إنشاء/تعديل (نافذة داخل المسار) | L2-modal |
| `S-NNN/T#` | تبويب داخلي مُقاس | L2-tab |


## G01 — Leadership & Workspace Structure

### S-001 · `dashboard` — Tableau de bord
- **مفتاح المورد**: `core.dashboard` · **module/domain**: core/ERP · **مجموعة الملاحة**: Command Center (order 1 · icon `Home`)
- **surface**: custom · **component**: `DashboardPage` (client/src/admin/AdminApp.tsx · 1154 سطر)
- **api**: `/dashboard` (kind: generic) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Vue d’ensemble : commandes, revenus, arrivages, tâches en attente.

### S-002 · `control` — Control — القيادة
- **مفتاح المورد**: `control.overview` · **module/domain**: control/ERP · **مجموعة الملاحة**: Command Center (order 3 · icon `ChartLine`)
- **surface**: custom · **component**: `ControlPage` (client/src/admin/SystemsSixteen.tsx · 287 سطر)
- **api**: `/dashboard` (kind: none) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Lecture exécutive agrégée : files du jour + accès aux seize systèmes. Ne marque jamais un paiement, ne bouge aucun stock, ne modifie pas l’identité (IS01/D01).
- **ملاحظات معمارية**: Agrégat en lecture seule — chaque donnée reste la propriété de son système.


## G03 — Commerce

### S-003 · `orders` — Commandes
- **مفتاح المورد**: `sales.order` · **module/domain**: sales/COMMERCE · **مجموعة الملاحة**: Commerce (order 210 · icon `Package`)
- **surface**: custom · **component**: `OrdersPage` (client/src/admin/AdminApp.tsx · 1154 سطر)
- **api**: `/orders` (kind: generic) · **أفعال**: list, view, edit, approve, export
- **أعمدة**: 7 · **حقول النماذج**: 2 · **حالات**: sales.order
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: OMS : statuts, acomptes, livraison, factures liées. Machine à états encore déclarée dans le handler (→ P2.3).

### S-004 · `pricing` — Prix & taux
- **مفتاح المورد**: `catalog.pricing` · **module/domain**: catalog/COMMERCE · **مجموعة الملاحة**: Commerce (order 270 · icon `Calculator`)
- **surface**: custom · **component**: `PricingPage` (client/src/admin/AdminPricingPage.tsx · 200 سطر)
- **api**: `/pricing` (kind: generic) · **أفعال**: view, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Taux de conversion, douane par catégorie, frais — source de vérité des recalculs produits.

### S-005 · `promos` — Promotions & offres
- **مفتاح المورد**: `catalog.promos` · **module/domain**: catalog/COMMERCE · **مجموعة الملاحة**: Commerce (order 271 · icon `Tag`)
- **surface**: custom · **component**: `PromosPage` (client/src/admin/AdminPromosPage.tsx · 209 سطر)
- **api**: `/promos` (kind: generic) · **أفعال**: view, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Moteur de promotions : grille jour de la semaine + règles catégorie/produit, plafonnées par le plancher de commission.

### S-006 · `merchant-ops` — Merchant Ops — عمليات التجار
- **مفتاح المورد**: `merchantops.board` · **module/domain**: merchant-ops/COMMERCE · **مجموعة الملاحة**: Commerce (order 400 · icon `ShoppingBag`)
- **surface**: custom · **component**: `MerchantOpsPage` (client/src/admin/SystemsSixteen.tsx · 287 سطر)
- **api**: `/catalogue/products` (kind: none) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: CADRE conceptuel (IS12/D07) : le modèle marchand — onboarding, KYB, commissions, payouts — n’est ni approuvé ni implémenté. Affiche les précurseurs réels et les décisions attendues ; aucun bouton factice.
- **ملاحظات معمارية**: Décision D07 : frontière future — aucune opération marchande exécutable depuis cet écran.


## G02 — ERP & Finance

### S-007 · `reports` — Rapports
- **مفتاح المورد**: `finance.reports` · **module/domain**: reports/ERP · **مجموعة الملاحة**: Finance (order 280 · icon `ChartLine`)
- **surface**: custom · **component**: `ReportsPage` (client/src/admin/AdminApp.tsx · 1154 سطر)
- **api**: `/reports/finance` (kind: generic) · **أفعال**: view, export
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Rapports financiers et export CSV (la lecture de l’export est auditée depuis P0).


## G04 — Catalogue & Inventory

### S-008 · `products` — Produits (ancien écran)
- **مفتاح المورد**: `cms.products` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Catalogue (order 98 · icon `ShoppingBag`)
- **surface**: None · **component**: `None` (? · ? سطر)
- **api**: `None` (kind: None) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Ancien écran générique sur `products`. Le maître canonique est le module Catalogue (P2.1).
- **ملاحظات معمارية**: Conservé : la surface publique et 41 cas de tests en dépendent. Consolidation = migration d’écran, pas de donnée. 12/11/2026 : libellé explicite + fin du groupe Contenu ; le bandeau de l’écran ouvre Catalogue › Produits.

### S-009 · `brands` — Marques (ancien écran)
- **مفتاح المورد**: `cms.brands` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Catalogue (order 99 · icon `Tag`)
- **surface**: None · **component**: `None` (? · ? سطر)
- **api**: `None` (kind: None) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Ancien écran générique sur `brands` ; le canonique est Catalogue › Marques.
- **ملاحظات معمارية**: 12/11/2026 : doublon visible de Catalogue › Marques — libellé explicite, rangé en fin de Contenu, bandeau vers le canonique.

### S-010 · `catalogue-products` — Produits
- **مفتاح المورد**: `catalog.product` · **module/domain**: catalog/COMMERCE · **مجموعة الملاحة**: Catalogue (order 120 · icon `ShoppingBag`)
- **surface**: custom · **component**: `CatalogueProductsPage` (client/src/admin/CataloguePages.tsx · 789 سطر)
- **api**: `/catalogue/products` (kind: module) · **أفعال**: list, view, create, edit, delete, approve
- **أعمدة**: 6 · **حقول النماذج**: 4 · **حالات**: DRAFT, ACTIVE, INACTIVE, ARCHIVED
- **تبويبات/عيّنات داخلية مُقاسة**: tabs مكتشفة عدداً: 1
- **وصف الكود**: Fiche produit canonique (P2.1) : désignation, slug, marques, catégories, variantes/SKU, médias, attributs.
- **ملاحظات معمارية**: Écran P2.1 inchangé ; le descripteur permet à la coquille de connaître les actions sans dupliquer les droits.

### S-011 · `catalogue-categories` — Catégories
- **مفتاح المورد**: `catalog.category` · **module/domain**: catalog/COMMERCE · **مجموعة الملاحة**: Catalogue (order 130 · icon `LayoutGrid`)
- **surface**: custom · **component**: `CatalogueCategoriesPage` (client/src/admin/CataloguePages.tsx · 789 سطر)
- **api**: `/catalogue/categories` (kind: module) · **أفعال**: list, view, create, edit, delete
- **أعمدة**: 3 · **حقول النماذج**: 2 · **حالات**: catalogue.status
- **تبويبات/عيّنات داخلية مُقاسة**: tabs مكتشفة عدداً: 1
- **وصف الكود**: Arborescence des catégories (anti-cycle vérifié dans le service).

### S-012 · `catalogue-brands` — Marques
- **مفتاح المورد**: `catalog.brand` · **module/domain**: catalog/COMMERCE · **مجموعة الملاحة**: Catalogue (order 140 · icon `Tag`)
- **surface**: custom · **component**: `CatalogueBrandsPage` (client/src/admin/CataloguePages.tsx · 789 سطر)
- **api**: `/catalogue/brands` (kind: module) · **أفعال**: list, view, create, edit, delete
- **أعمدة**: 4 · **حقول النماذج**: 2 · **حالات**: catalogue.status
- **تبويبات/عيّنات داخلية مُقاسة**: tabs مكتشفة عدداً: 1
- **وصف الكود**: Marques canoniques : nom et slug uniques, univers, ordre d’affichage.

### S-013 · `inventory` — Stock
- **مفتاح المورد**: `inventory.stock` · **module/domain**: inventory/COMMERCE · **مجموعة الملاحة**: Inventory (order 260 · icon `Package`)
- **surface**: custom · **component**: `InventoryStockPage` (client/src/admin/InventoryPage.tsx · 440 سطر)
- **api**: `/inventory/stock` (kind: module) · **أفعال**: list, view, create, edit, delete
- **أعمدة**: 9 · **حقول النماذج**: 6 · **حالات**: ACTIVE, LOW, OUT, ARCHIVED
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Quantités par produit, variante et emplacement — la seule table qui détient le stock, jamais `products`.
- **ملاحظات معمارية**: P2.2 — écran rendu par ResourceWorkspace depuis le descripteur ; aucune quantité stockée sur la fiche produit.

### S-014 · `inventory-movements` — Mouvements de stock
- **مفتاح المورد**: `inventory.movement` · **module/domain**: inventory/COMMERCE · **مجموعة الملاحة**: Inventory (order 261 · icon `History`)
- **surface**: custom · **component**: `InventoryMovementsPage` (client/src/admin/InventoryPage.tsx · 440 سطر)
- **api**: `/inventory/movements` (kind: module) · **أفعال**: list, view, create
- **أعمدة**: 7 · **حقول النماذج**: 6 · **حالات**: IN, OUT, ADJUST
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Journal append-only : chaque unité entrée, sortie ou ajustée, avec solde avant/après et motif.
- **ملاحظات معمارية**: Aucun verbe d’édition ni de suppression : un mouvement ne se corrige que par un mouvement.

### S-015 · `inventory-stocktakes` — Inventaires
- **مفتاح المورد**: `inventory.stocktake` · **module/domain**: inventory/COMMERCE · **مجموعة الملاحة**: Inventory (order 262 · icon `CheckCircle2`)
- **surface**: custom · **component**: `InventoryStocktakesPage` (client/src/admin/InventoryPage.tsx · 440 سطر)
- **api**: `/inventory/stocktakes` (kind: module) · **أفعال**: list, view, create, edit, approve
- **أعمدة**: 7 · **حقول النماذج**: 2 · **حالات**: DRAFT, COUNTING, SUBMITTED, APPROVED, REJECTED
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Comptage physique par emplacement, puis validation — les écarts ne touchent le stock qu’à l’approbation.
- **ملاحظات معمارية**: Compter exige inventory:update, trancher exige inventory:approve — deux droits distincts.


## G05 — Purchasing & Logistics

### S-016 · `aywebs-purchases` — Achats AYWEBs
- **مفتاح المورد**: `aywebs.purchase_queue` · **module/domain**: aywebs/COMMERCE · **مجموعة الملاحة**: Purchasing (order 215 · icon `Package`)
- **surface**: custom · **component**: `AyWebsPurchaseQueuePage` (client/src/admin/AyWebsPurchaseQueuePage.tsx · 237 سطر)
- **api**: `/aywebs/orders` (kind: module) · **أفعال**: list, view, edit, approve
- **أعمدة**: 3 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Commandes payées à acheter chez le marchand : lien du produit, informations du client, puis confirmation ou échec. Aucun achat automatique sans intégration.
- **ملاحظات معمارية**: File des achats AYWEBs : les actions passent par les routes /api/admin/aywebs/orders/:id/purchase/*.

### S-017 · `purchasing` — Fournisseurs
- **مفتاح المورد**: `purchasing.supplier` · **module/domain**: purchasing/COMMERCE · **مجموعة الملاحة**: Purchasing (order 245 · icon `Truck`)
- **surface**: custom · **component**: `PurchasingSuppliersPage` (client/src/admin/PurchasingPage.tsx · 612 سطر)
- **api**: `/purchasing/suppliers` (kind: module) · **أفعال**: list, view, create, edit, delete
- **أعمدة**: 10 · **حقول النماذج**: 11 · **حالات**: ACTIVE, INACTIVE
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Fiches fournisseurs : devise de paiement, délai, conditions. On ne supprime pas un fournisseur, on le désactive.
- **ملاحظات معمارية**: La suppression est refusée par l’API tant que des commandes sont engagées — la fiche reste lisible.

### S-018 · `purchasing-orders` — Commandes d’achat
- **مفتاح المورد**: `purchasing.purchase_order` · **module/domain**: purchasing/COMMERCE · **مجموعة الملاحة**: Purchasing (order 246 · icon `Clipboard`)
- **surface**: custom · **component**: `PurchasingOrdersPage` (client/src/admin/PurchasingPage.tsx · 612 سطر)
- **api**: `/purchasing/orders` (kind: module) · **أفعال**: list, view, create, edit, approve
- **أعمدة**: 10 · **حقول النماذج**: 5 · **حالات**: DRAFT, SUBMITTED, APPROVED, PARTIALLY_RECEIVED, RECEIVED, CANCELLED
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Commande fournisseur avec lignes, totaux calculés, soumission puis approbation ; la réception ne se décrète pas ici.
- **ملاحظات معمارية**: Les totaux sont lus sur les lignes, jamais stockés. Une commande soumise n’est plus modifiable.

### S-019 · `purchasing-receipts` — Réceptions
- **مفتاح المورد**: `purchasing.goods_receipt` · **module/domain**: purchasing/COMMERCE · **مجموعة الملاحة**: Purchasing (order 247 · icon `PackageCheck`)
- **surface**: custom · **component**: `PurchasingReceiptsPage` (client/src/admin/PurchasingPage.tsx · 612 سطر)
- **api**: `/purchasing/receipts` (kind: module) · **أفعال**: list, view, create, edit
- **أعمدة**: 8 · **حقول النماذج**: 3 · **حالات**: DRAFT, POSTED, DISCARDED
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Bons de réception partiels : l’affichage écrit les mouvements de stock, la sur-réception est refusée.
- **ملاحظات معمارية**: Un bon affiché est immuable : l’écart se corrige par un mouvement ADJUST côté stock.

### S-020 · `arrival-ingestion` — Arrivals CRM
- **مفتاح المورد**: `crm.arrival` · **module/domain**: crm/CRM · **مجموعة الملاحة**: Logistics & Shipping (order 240 · icon `Package`)
- **surface**: custom · **component**: `ArrivalIngestionPage` (client/src/admin/ArrivalIngestionPage.tsx · 882 سطر)
- **api**: `/arrival-ingestion` (kind: module) · **أفعال**: list, view, create, edit, assign
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: tabs مكتشفة عدداً: 3
- **وصف الكود**: Ingestion d’arrivages : documents, extraction IA, revue, classification, cartons, expédition vers Warehouse Core.
- **ملاحظات معمارية**: Intouchable en P2.0 : logique, tables, 45 routes et codes d’erreur restent tels quels. Seule la coquille entoure l’écran.

### S-021 · `logistics` — Logistics — اللوجستيك
- **مفتاح المورد**: `logistics.hub` · **module/domain**: logistics-hub/COMMERCE · **مجموعة الملاحة**: Logistics & Shipping (order 300 · icon `Truck`)
- **surface**: custom · **component**: `LogisticsPage` (client/src/admin/SystemsSixteen.tsx · 287 سطر)
- **api**: `/orders` (kind: none) · **أفعال**: list, view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Documents d’arrivée, préparation et suivi interne : agrège arrival-ingestion et les états de livraison existants. L’état de livraison ne prouve pas le paiement (IS07).


## G06 — CRM

### S-022 · `crm-dashboard` — Tableau de bord relationnel
- **مفتاح المورد**: `crm360.dashboard` · **module/domain**: crm360/CRM · **مجموعة الملاحة**: CRM & Customer Care (order 10 · icon `ChartLine`)
- **surface**: custom · **component**: `CrmDashboardPage` (client/src/admin/CrmPages.tsx · 831 سطر)
- **api**: `/crm/dashboard` (kind: module) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: KPI du module relationnel (E2) : clients actifs, tâches en retard, issues vivantes — calculés sur les vraies données.

### S-023 · `crm-parties` — Fiches clients & partenaires
- **مفتاح المورد**: `crm360.party` · **module/domain**: crm360/CRM · **مجموعة الملاحة**: CRM & Customer Care (order 20 · icon `User`)
- **surface**: custom · **component**: `CrmPartiesPage` (client/src/admin/CrmPages.tsx · 831 سطر)
- **api**: `/crm/parties` (kind: module) · **أفعال**: list, view, create, edit, delete
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: ACTIVE, INACTIVE, ARCHIVED
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Fiche relationnelle (Party) : une identité, un historique, des prochaines actions — refus de doublon et archivage terminal tracés.
- **ملاحظات معمارية**: Les écritures restent soumises aux grants ERP `crm360:<action>` ; l’écran lit les capacités réelles via `/crm/meta`. L’archivage (terminal, action `crm360:archive`) est exposé par l’écran sous le bouton « Archiver » ; la clé déclarative `de

### S-024 · `crm-contacts` — Contacts
- **مفتاح المورد**: `crm360.contact` · **module/domain**: crm360/CRM · **مجموعة الملاحة**: CRM & Customer Care (order 30 · icon `MessageSquare`)
- **surface**: custom · **component**: `CrmContactsPage` (client/src/admin/CrmPages.tsx · 831 سطر)
- **api**: `/crm/contacts` (kind: module) · **أفعال**: list, view, create, edit, delete
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Interlocuteurs rattachés aux fiches — l’unicité téléphone/e-mail par fiche est une règle de base.

### S-025 · `crm-activities` — Activités
- **مفتاح المورد**: `crm360.activity` · **module/domain**: crm360/CRM · **مجموعة الملاحة**: CRM & Customer Care (order 40 · icon `Calendar`)
- **surface**: custom · **component**: `CrmActivitiesPage` (client/src/admin/CrmPages.tsx · 831 سطر)
- **api**: `/crm/activities` (kind: module) · **أفعال**: list, view, create, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: OPEN, COMPLETED, CANCELLED
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Appels, rendez-vous, visites, e-mails : ce qui a réellement été fait ou reste à faire sur une fiche.

### S-026 · `crm-tasks` — Tâches & suivis
- **مفتاح المورد**: `crm360.task` · **module/domain**: crm360/CRM · **مجموعة الملاحة**: CRM & Customer Care (order 50 · icon `Clipboard`)
- **surface**: custom · **component**: `CrmTasksPage` (client/src/admin/CrmPages.tsx · 831 سطر)
- **api**: `/crm/tasks` (kind: module) · **أفعال**: list, view, create, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: OPEN, IN_PROGRESS, WAITING, COMPLETED, CANCELLED
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Les prochaines actions : propriétaire, échéance, priorité — le retard se calcule, jamais ne se devine.

### S-027 · `crm-issues` — Issues & réclamations
- **مفتاح المورد**: `crm360.issue` · **module/domain**: crm360/CRM · **مجموعة الملاحة**: CRM & Customer Care (order 60 · icon `Bell`)
- **surface**: custom · **component**: `CrmIssuesPage` (client/src/admin/CrmPages.tsx · 831 سطر)
- **api**: `/crm/issues` (kind: module) · **أفعال**: list, view, create, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: OPEN, IN_PROGRESS, WAITING, RESOLVED, CLOSED
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Dossiers support rattachés aux fiches — la résolution s’écrit, la clôture se trace.

### S-028 · `customers` — Clients
- **مفتاح المورد**: `crm.party` · **module/domain**: customers/CRM · **مجموعة الملاحة**: CRM & Customer Care (order 220 · icon `User`)
- **surface**: custom · **component**: `CustomersPage` (client/src/admin/AdminApp.tsx · 1154 سطر)
- **api**: `/customers` (kind: generic) · **أفعال**: list, view, edit, assign
- **أعمدة**: 4 · **حقول النماذج**: 1 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Fiches clients (`customers`) et comptes e-commerce (`customer_accounts`) — fusion dans `parties` prévue plus tard.
- **ملاحظات معمارية**: Deux identités coexistent (DUP-01 de la Discovery) : P2.0 ne les fusionne pas, il les expose dans une seule navigation.

### S-029 · `assistant-support` — Support IA
- **مفتاح المورد**: `support.ticket` · **module/domain**: support/CRM · **مجموعة الملاحة**: CRM & Customer Care (order 225 · icon `MessageSquare`)
- **surface**: custom · **component**: `AssistantSupportPage` (client/src/admin/AdminApp.tsx · 1154 سطر)
- **api**: `/assistant-support` (kind: generic) · **أفعال**: list, view, edit, assign
- **أعمدة**: 3 · **حقول النماذج**: 3 · **حالات**: PENDING, IN_PROGRESS, RESOLVED, CLOSED
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Tickets escaladés depuis l’assistant : statut, priorité, affectation, note interne.


## G-ZS — Z Sourcing — Independent System

### S-030 · `discovery-sources` — Sources de découverte
- **مفتاح المورد**: `discovery.sources` · **module/domain**: discovery/COMMERCE · **مجموعة الملاحة**: Discovery & Sourcing (order 150 · icon `Globe2`)
- **surface**: None · **component**: `None` (? · ? سطر)
- **api**: `None` (kind: None) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Registre des sources du web mondial : marketplaces, boutiques, marques, revendeurs — domaine, marché, capacités, fiabilité. Une nouvelle source s’enregistre ici, sans réécrire le code.

### S-031 · `discovery-markets` — Marchés
- **مفتاح المورد**: `discovery.markets` · **module/domain**: discovery/COMMERCE · **مجموعة الملاحة**: Discovery & Sourcing (order 160 · icon `MapPin`)
- **surface**: None · **component**: `None` (? · ? سطر)
- **api**: `None` (kind: None) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Couche marchés configurable : pays, langue, devise, paramètres de recherche — expansion progressive, sans architecture par région.

### S-032 · `zsourcing-console` — Z Sourcing — console
- **مفتاح المورد**: `sourcing.console` · **module/domain**: discovery/COMMERCE · **مجموعة الملاحة**: Discovery & Sourcing (order 170 · icon `ScanSearch`)
- **surface**: custom · **component**: `ZSourcingConsolePage` (client/src/admin/ZSourcingConsole.tsx · 498 سطر)
- **api**: `/api/zsourcing` (kind: none) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Console d\u2019exploitation Z Sourcing (Nexscope) : recherche par mots-clés et par image, MOQ et paliers de prix, comparaison d\u2019offres, journal de session. Le moteur reste dans src/zsourcing — rien n\u2019est recopié ici.

### S-033 · `lens-requests` — Demandes Lens
- **مفتاح المورد**: `sales.lens-requests` · **module/domain**: sales/COMMERCE · **مجموعة الملاحة**: Discovery & Sourcing (order 228 · icon `Sparkles`)
- **surface**: custom · **component**: `LensRequestsPage` (client/src/admin/AdminApp.tsx · 1154 سطر)
- **api**: `/zayrovix-reviews` (kind: generic) · **أفعال**: list, view, edit, approve
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: zayrovix.review
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Revue des analyses Lens et des devis clients.

### S-034 · `lens-lab` — Lens — banc d’essai
- **مفتاح المورد**: `ai.lens-lab` · **module/domain**: settings/ERP · **مجموعة الملاحة**: Discovery & Sourcing (order 290 · icon `Camera`)
- **surface**: custom · **component**: `LensLabPage` (client/src/admin/AiLabPages.tsx · 237 سطر)
- **api**: `/lens-lab` (kind: generic) · **أفعال**: view, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Laboratoire d’objectifs — fonction de réglages, volontairement sous `settings:write`.

### S-035 · `ai-discovery` — Découverte IA
- **مفتاح المورد**: `marketing.ai-discovery` · **module/domain**: marketing/CONTENT · **مجموعة الملاحة**: Discovery & Sourcing (order 291 · icon `ChartLine`)
- **surface**: custom · **component**: `AiDiscoveryPage` (client/src/admin/AiLabPages.tsx · 237 سطر)
- **api**: `/ai-discovery` (kind: generic) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Agrégats de découverte produit par l’IA.


## G07 — CMS & Social Commerce

### S-036 · `news` — مجلتي
- **مفتاح المورد**: `cms.news` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 20 · icon `FileText`)
- **surface**: None · **component**: `None` (? · ? سطر)
- **api**: `None` (kind: None) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Articles du magazine ; l’écran reste l’éditeur existant (brouillons IA inclus).

### S-037 · `magazine-agent` — وكيل مجلتي
- **مفتاح المورد**: `content.magazine-agent` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 21 · icon `Sparkles`)
- **surface**: custom · **component**: `MagazineAgentPage` (client/src/admin/MagazineAgentPage.tsx · 264 سطر)
- **api**: `/magazine-agent` (kind: generic) · **أفعال**: list, view, edit, approve
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Agent de rédaction du magazine : brouillons générés par l’IA, transférés vers مجلتي après relecture.

### S-038 · `social` — Social
- **مفتاح المورد**: `content.social` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 22 · icon `ChartLine`)
- **surface**: custom · **component**: `SocialAdminPage` (client/src/admin/SocialAdminPage.tsx · 171 سطر)
- **api**: `/reels` (kind: generic) · **أفعال**: list, view, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Reels et produits temporaires. Les Stories officielles ont leur propre espace.

### S-039 · `hero` — Hero
- **مفتاح المورد**: `cms.hero-slides` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 30 · icon `LayoutGrid`)
- **surface**: None · **component**: `None` (? · ? سطر)
- **api**: `None` (kind: None) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **aliases**: hero-slides
- **وصف الكود**: Hero unique et dynamique : réglages (activation, autoplay, nombre de cartes), cartes, brouillons, aperçu visiteur et publication.

### S-040 · `home-featured` — Cover d’accueil
- **مفتاح المورد**: `content.home-featured` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 31 · icon `Sparkles`)
- **surface**: custom · **component**: `HomeFeaturedPage` (client/src/admin/HomeFeaturedPage.tsx · 325 سطر)
- **api**: `/home-cover` (kind: generic) · **أفعال**: list, view, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Le nouveau bloc d’entrée de l’accueil mobile : médias, texte et bouton posés dessus.

### S-041 · `home-sections` — Sections accueil
- **مفتاح المورد**: `content.home-sections` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 32 · icon `LayoutGrid`)
- **surface**: custom · **component**: `HomeSectionsPage` (client/src/admin/HomeSectionsPage.tsx · 107 سطر)
- **api**: `/home-blocks` (kind: generic) · **أفعال**: list, view, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Blocs de la page d’accueil.

### S-042 · `stories` — Stories officielles
- **مفتاح المورد**: `cms.stories` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 33 · icon `Image`)
- **surface**: None · **component**: `None` (? · ? سطر)
- **api**: `None` (kind: None) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Conteneur éditorial entre À la une et LENS : photos, textes FR/AR, ordre et visibilité.

### S-043 · `zayrovi-news` — Zayrovi News
- **مفتاح المورد**: `content.zayrovi-news` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 33 · icon `Bell`)
- **surface**: custom · **component**: `ZayroviNewsStudio` (client/src/admin/ZayroviNewsStudio.tsx · 129 سطر)
- **api**: `/zayrovi-news` (kind: generic) · **أفعال**: list, view, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Actualités et contenus sélectionnés pour le mobile, et carte de l’offre du jour.

### S-044 · `lens-section` — LENS
- **مفتاح المورد**: `content.lens-section` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 34 · icon `LensBox`)
- **surface**: custom · **component**: `LensSectionPage` (client/src/admin/LensSectionPage.tsx · 436 سطر)
- **api**: `/lens-hero` (kind: generic) · **أفعال**: list, view, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Section Lens de la page d’accueil.

### S-045 · `public-nav` — Barre sous l’en-tête
- **مفتاح المورد**: `cms.public-nav` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 35 · icon `LayoutGrid`)
- **surface**: None · **component**: `None` (? · ? سطر)
- **api**: `None` (kind: None) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Onglets affichés sous l’en-tête du site (Arrivage, Gift & Cards, Magazine) : libellés FR/AR, ordre et visibilité. La destination est choisie dans une liste fermée — aucun lien mort possible.

### S-046 · `zayrovi-highlights` — Zayrovi Highlights
- **مفتاح المورد**: `content.zayrovi-highlights` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 35 · icon `LayoutGrid`)
- **surface**: custom · **component**: `ZayroviHighlightsStudio` (client/src/admin/ZayroviHighlightsStudio.tsx · 96 سطر)
- **api**: `/zayrovi-highlights` (kind: generic) · **أفعال**: list, view, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Sélection des quatre vidéos et de leurs produits vedettes sur l’accueil mobile.

### S-047 · `arrivals` — Arrivages
- **مفتاح المورد**: `cms.arrivals` · **module/domain**: cms/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 40 · icon `Calendar`)
- **surface**: None · **component**: `None` (? · ? سطر)
- **api**: `None` (kind: None) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Calendrier marketing des arrivages, affiché sur le site — à ne pas confondre avec les arrivages CRM.

### S-048 · `promotions` — Promotions
- **مفتاح المورد**: `marketing.promotions` · **module/domain**: marketing/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 41 · icon `Gift`)
- **surface**: None · **component**: `None` (? · ? سطر)
- **api**: `None` (kind: None) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Campagnes et codes promo. Le moteur de consommation du code reste à écrire (P2.9).

### S-049 · `interface` — واجهتي
- **مفتاح المورد**: `system.interface` · **module/domain**: settings/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 400 · icon `Eye`)
- **surface**: custom · **component**: `InterfaceStudio` (client/src/admin/InterfaceStudio.tsx · 307 سطر)
- **api**: `/settings` (kind: generic) · **أفعال**: view, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Interface du site : sections, ordres, thèmes.

### S-050 · `design` — Développement
- **مفتاح المورد**: `system.design` · **module/domain**: settings/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 410 · icon `Palette`)
- **surface**: custom · **component**: `DesignPage` (client/src/admin/AdminApp.tsx · 1154 سطر)
- **api**: `/settings` (kind: generic) · **أفعال**: view, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Préréglages de thème et tokens.


## G03 — Commerce

### S-051 · `ads-ops` — Ads Ops — عمليات الإعلانات
- **مفتاح المورد**: `adsops.board` · **module/domain**: ads-ops/CONTENT · **مجموعة الملاحة**: Content & Social Commerce (order 500 · icon `Tag`)
- **surface**: custom · **component**: `AdsOpsPage` (client/src/admin/SystemsSixteen.tsx · 287 سطر)
- **api**: `/promotions` (kind: none) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: CADRE conceptuel (IS13/D08) : comptes publicitaires, budgets, facturation et diffusion ne sont pas approuvés. Affiche les précurseurs réels (promotions) et les décisions attendues ; aucun lancement de campagne.
- **ملاحظات معمارية**: Décision D08 : frontière future — aucune dépense ni diffusion exécutable depuis cet écran.


## G08 — Platform Operations

### S-052 · `intelligence` — Intelligence — الذكاء والتوثيق
- **مفتاح المورد**: `intelligence.hub` · **module/domain**: intelligence-hub/ERP · **مجموعة الملاحة**: Analytics & Intelligence (order 60 · icon `Sparkles`)
- **surface**: custom · **component**: `IntelligencePage` (client/src/admin/SystemsSixteen.tsx · 287 سطر)
- **api**: `/assistant` (kind: none) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Parapluie des capacités AI et des données documentées (IS14) : les projections ne sont pas la vérité transactionnelle ; ZPIC/ZDRE restent documentés/planifiés (SYS21/SYS22) et le disent.

### S-053 · `assistant` — Assistant IA
- **مفتاح المورد**: `ai.knowledge` · **module/domain**: settings/ERP · **مجموعة الملاحة**: Analytics & Intelligence (order 420 · icon `MessageSquare`)
- **surface**: None · **component**: `StoriesStudioPage` (client/src/admin/StoriesStudio.tsx · 157 سطر)
- **api**: `None` (kind: None) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Base de connaissances servie à l’assistant (FAQ, réponses prédéfinies).

### S-054 · `platform-ops` — Platform Ops — تشغيل المنصّة
- **مفتاح المورد**: `platformops.hub` · **module/domain**: platform-ops/ERP · **مجموعة الملاحة**: Platform Operations (order 70 · icon `Settings`)
- **surface**: custom · **component**: `PlatformOpsPage` (client/src/admin/SystemsSixteen.tsx · 287 سطر)
- **api**: `/ops/metrics` (kind: none) · **أفعال**: view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Exploitation des services techniques partagés (IS16) : métriques opérationnelles, événements, environnement. L’accès technique n’est pas une autorité financière.

### S-055 · `erp-employees` — Employés
- **مفتاح المورد**: `core.employee` · **module/domain**: employees/ERP · **مجموعة الملاحة**: Platform Operations (order 310 · icon `User`)
- **surface**: custom · **component**: `ErpEmployeesPage` (client/src/admin/ErpCorePages.tsx · 498 سطر)
- **api**: `/core/employees` (kind: module) · **أفعال**: list, view, edit, assign
- **أعمدة**: 5 · **حقول النماذج**: 2 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Identité employée (`EMP-…`) liée 1:1 au compte de connexion, statut et rattachements.

### S-056 · `erp-organization` — Organisation
- **مفتاح المورد**: `core.organization` · **module/domain**: organization/ERP · **مجموعة الملاحة**: Platform Operations (order 320 · icon `Grid`)
- **surface**: custom · **component**: `ErpOrganizationPage` (client/src/admin/ErpCorePages.tsx · 498 سطر)
- **api**: `/core/organization` (kind: module) · **أفعال**: list, view, create
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Organisation, succursales, départements, équipes — base des portées de permission.

### S-057 · `erp-permissions` — Rôles & permissions
- **مفتاح المورد**: `core.role-permission` · **module/domain**: permissions/ERP · **مجموعة الملاحة**: Platform Operations (order 330 · icon `ShieldCheck`)
- **surface**: custom · **component**: `ErpPermissionsPage` (client/src/admin/ErpCorePages.tsx · 498 سطر)
- **api**: `/core/permissions` (kind: module) · **أفعال**: list, view, edit, assign
- **أعمدة**: 5 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Matrice `module:action:resource:scope` éditée en données (`erp_role_permissions`).

### S-058 · `erp-audit` — Audit (ERP)
- **مفتاح المورد**: `core.audit` · **module/domain**: audit/ERP · **مجموعة الملاحة**: Platform Operations (order 340 · icon `History`)
- **surface**: custom · **component**: `ErpAuditPage` (client/src/admin/ErpCorePages.tsx · 498 سطر)
- **api**: `/core/audit` (kind: module) · **أفعال**: list, view, export
- **أعمدة**: 5 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Le journal unifié : un rédacteur, diff champ à champ, lectures sensibles et refus inclus.

### S-059 · `erp-events` — Événements
- **مفتاح المورد**: `core.events` · **module/domain**: core/ERP · **مجموعة الملاحة**: Platform Operations (order 350 · icon `Bell`)
- **surface**: custom · **component**: `ErpEventsPage` (client/src/admin/ErpCorePages.tsx · 498 سطر)
- **api**: `/core/events` (kind: module) · **أفعال**: list, view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: `erp_events` : un événement durable dérivé de chaque écriture auditée.

### S-060 · `erp-environment` — Modules & environnement
- **مفتاح المورد**: `core.registry` · **module/domain**: core/ERP · **مجموعة الملاحة**: Platform Operations (order 360 · icon `Settings`)
- **surface**: custom · **component**: `ErpEnvironmentPage` (client/src/admin/ErpCorePages.tsx · 498 سطر)
- **api**: `/core/modules` (kind: module) · **أفعال**: list, view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Registre des modules, environnement, auto-test — c’est aussi la source de cette navigation.

### S-061 · `settings` — Paramètres
- **مفتاح المورد**: `system.settings` · **module/domain**: settings/ERP · **مجموعة الملاحة**: Platform Operations (order 440 · icon `Settings`)
- **surface**: custom · **component**: `SettingsPage` (client/src/admin/AdminApp.tsx · 1154 سطر)
- **api**: `/settings` (kind: generic) · **أفعال**: view, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Réglages globaux (table `settings`) — namespace unique visé en P2.8.
- **ملاحظات معمارية**: Parité conservée : l’entrée reste visible avec `content:read` comme aujourd’hui, l’écriture exige `settings:write`.

### S-062 · `users` — Utilisateurs
- **مفتاح المورد**: `system.user-account` · **module/domain**: users/ERP · **مجموعة الملاحة**: Platform Operations (order 450 · icon `ShieldCheck`)
- **surface**: custom · **component**: `UsersPage` (client/src/admin/AdminApp.tsx · 1154 سطر)
- **api**: `/users` (kind: generic) · **أفعال**: list, view, create, edit
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Comptes de connexion `admin_users` — conservés, jamais remplacés par les fiches employés.

### S-063 · `audit` — Journal d’audit
- **مفتاح المورد**: `core.audit-legacy` · **module/domain**: audit/ERP · **مجموعة الملاحة**: Platform Operations (order 460 · icon `History`)
- **surface**: custom · **component**: `AuditPage` (client/src/admin/AdminApp.tsx · 1154 سطر)
- **api**: `/audit-logs` (kind: generic) · **أفعال**: list, view
- **أعمدة**: 0 · **حقول النماذج**: 0 · **حالات**: —
- **تبويبات/عيّنات داخلية مُقاسة**: —
- **وصف الكود**: Ancien lecteur de `audit_logs` — conservé pour compatibilité ; « Audit (ERP) » y renvoie par son lien « Journal historique ».
- **ملاحظات معمارية**: Consolidation prévue (DUP-06) : l’écran disparaît de la nav une fois l’équivalence prouvée, l’API reste.


## الشاشات الداخلية أعلى المستوى (AdminApp — خارج القائمة)

| ID | view | الوصف |
|---|---|---|
| S-101 | `overview` | مركز القيادة — KPI + رسوم + طابور أفعال (تبويبا Opérations / Analyses détaillées) |
| S-102 | `board` | لوحة متابعة داخلية |
| S-103 | `invoices` | الفواتير |
| S-104 | `members` | عضويات الهيكل |
| S-105 | `tools` | أدوات التشغيل |

ظهورها لأي دور يمر عبر صلاحيات الحارس نفسها — التفصيل في 04 و07.
