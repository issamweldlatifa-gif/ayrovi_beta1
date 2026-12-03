# 02 — خريطة الوظائف والإجراءات لكل سطح

لكل سطح: الأفعال المصرح بها + صلاحية كل فعل + أعمدة العرض + حقول النماذج بأنواعها + مفردات الحالات + التدقيق + نداءات البيانات الفعلية في المكون. أزرار UI تُشتق من هذه الإعلانات (محرك الكونسول + المكونات المخصصة).

## G01 — Leadership & Workspace Structure

### S-001 `dashboard` — Tableau de bord

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `core:read` |
- **التدقيق**: `DASHBOARD` / `dashboard`
- **الوظيفة (وصف الكود)**: Vue d’ensemble : commandes, revenus, arrivages, tâches en attente.

### S-002 `control` — Control — القيادة

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `dashboard:read` |
- **التدقيق**: `CONTROL` / `control_view`
- **الوظيفة (وصف الكود)**: Lecture exécutive agrégée : files du jour + accès aux seize systèmes. Ne marque jamais un paiement, ne bouge aucun stock, ne modifie pas l’identité (IS01/D01).


## G03 — Commerce

### S-003 `orders` — Commandes

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `sales:read` |
| view | GET | `sales:read` |
| edit | PUT/PATCH | `sales:write` |
| approve | POST/PUT | `sales:write` |
| export | GET | `reports:read` |
- **أعمدة العرض**: `order_number` · `status` · `payment_status` · `deposit_status` · `governorate` · `total_tnd` · `created_at`
- **حقول النموذج**: `status`(select/مطلوب) · `tracking_no`(text)
- **مفردات الحالة**: `sales.order`
- **التدقيق**: `ORDERS` / `order`
- **الوظيفة (وصف الكود)**: OMS : statuts, acomptes, livraison, factures liées. Machine à états encore déclarée dans le handler (→ P2.3).

### S-004 `pricing` — Prix & taux

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `catalog:read` |
| edit | PUT/PATCH | `catalog:write` |
- **التدقيق**: `PRICING` / `pricing_config`
- **الوظيفة (وصف الكود)**: Taux de conversion, douane par catégorie, frais — source de vérité des recalculs produits.

### S-005 `promos` — Promotions & offres

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `catalog:read` |
| edit | PUT/PATCH | `catalog:write` |
- **التدقيق**: `PRICING` / `promo_rules`
- **الوظيفة (وصف الكود)**: Moteur de promotions : grille jour de la semaine + règles catégorie/produit, plafonnées par le plancher de commission.

### S-006 `merchant-ops` — Merchant Ops — عمليات التجار

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `settings:read` |
- **التدقيق**: `MERCHANT_OPS` / `merchant_board`
- **الوظيفة (وصف الكود)**: CADRE conceptuel (IS12/D07) : le modèle marchand — onboarding, KYB, commissions, payouts — n’est ni approuvé ni implémenté. Affiche les précurseurs réels et les décisions attendues ; aucun bouton factice.


## G02 — ERP & Finance

### S-007 `reports` — Rapports

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `reports:read` |
| export | GET | `reports:read` |
- **التدقيق**: `REPORTS` / `financial_report`
- **الوظيفة (وصف الكود)**: Rapports financiers et export CSV (la lecture de l’export est auditée depuis P0).


## G04 — Catalogue & Inventory

### S-008 `products` — Produits (ancien écran)
- **التدقيق**: `None` / `None`
- **الوظيفة (وصف الكود)**: Ancien écran générique sur `products`. Le maître canonique est le module Catalogue (P2.1).

### S-009 `brands` — Marques (ancien écran)
- **التدقيق**: `None` / `None`
- **الوظيفة (وصف الكود)**: Ancien écran générique sur `brands` ; le canonique est Catalogue › Marques.

### S-010 `catalogue-products` — Produits

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `catalog:read` |
| view | GET | `catalog:read` |
| create | POST | `catalog:create` |
| edit | PUT/PATCH | `catalog:update` |
| delete | DELETE | `catalog:delete` |
| approve | POST/PUT | `catalog:approve` |
- **أعمدة العرض**: `name` · `code` · `slug` · `brand_id` · `status` · `updated_at`
- **حقول النموذج**: `name`(text/مطلوب) · `slug`(text) · `description`(textarea) · `final_price`(number)
- **قيم الحالات**: DRAFT → ACTIVE → INACTIVE → ARCHIVED
- **مفردات الحالة**: `catalogue.product`
- **التدقيق**: `CATALOGUE_PRODUCTS` / `product`
- **الوظيفة (وصف الكود)**: Fiche produit canonique (P2.1) : désignation, slug, marques, catégories, variantes/SKU, médias, attributs.

### S-011 `catalogue-categories` — Catégories

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `catalog:read` |
| view | GET | `catalog:read` |
| create | POST | `catalog:create` |
| edit | PUT/PATCH | `catalog:update` |
| delete | DELETE | `catalog:delete` |
- **أعمدة العرض**: `name` · `slug` · `status`
- **حقول النموذج**: `name`(text/مطلوب) · `parent_id`(select)
- **مفردات الحالة**: `catalogue.status`
- **التدقيق**: `CATALOGUE_CATEGORIES` / `category`
- **الوظيفة (وصف الكود)**: Arborescence des catégories (anti-cycle vérifié dans le service).

### S-012 `catalogue-brands` — Marques

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `catalog:read` |
| view | GET | `catalog:read` |
| create | POST | `catalog:create` |
| edit | PUT/PATCH | `catalog:update` |
| delete | DELETE | `catalog:delete` |
- **أعمدة العرض**: `name` · `slug` · `category` · `status`
- **حقول النموذج**: `name`(text/مطلوب) · `category`(select)
- **مفردات الحالة**: `catalogue.status`
- **التدقيق**: `CATALOGUE_BRANDS` / `brand`
- **الوظيفة (وصف الكود)**: Marques canoniques : nom et slug uniques, univers, ordre d’affichage.

### S-013 `inventory` — Stock

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `inventory:read` |
| view | GET | `inventory:read` |
| create | POST | `inventory:create` |
| edit | PUT/PATCH | `inventory:update` |
| delete | DELETE | `inventory:update` |
- **أعمدة العرض**: `product_name` · `product_code` · `sku` · `location` · `quantity` · `reorder_point` · `stock_state` · `last_movement_at` · `updated_at`
- **حقول النموذج**: `product_id`(text) · `variant_id`(text) · `location`(text/مطلوب) · `quantity`(number) · `reorder_point`(number) · `status`(select)
- **قيم الحالات**: ACTIVE → LOW → OUT → ARCHIVED
- **التدقيق**: `INVENTORY` / `stock_item`
- **الوظيفة (وصف الكود)**: Quantités par produit, variante et emplacement — la seule table qui détient le stock, jamais `products`.

### S-014 `inventory-movements` — Mouvements de stock

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `inventory:read` |
| view | GET | `inventory:read` |
| create | POST | `inventory:write` |
- **أعمدة العرض**: `created_at` · `product_name` · `direction` · `quantity` · `location` · `balance_after` · `reason`
- **حقول النموذج**: `product_code`(text) · `location`(text/مطلوب) · `direction`(select/مطلوب) · `quantity`(number/مطلوب) · `reason`(select/مطلوب) · `note`(textarea)
- **قيم الحالات**: IN → OUT → ADJUST
- **مفردات الحالة**: `inventory.movement`
- **التدقيق**: `INVENTORY` / `stock_movement`
- **الوظيفة (وصف الكود)**: Journal append-only : chaque unité entrée, sortie ou ajustée, avec solde avant/après et motif.

### S-015 `inventory-stocktakes` — Inventaires

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `inventory:read` |
| view | GET | `inventory:read` |
| create | POST | `inventory:create` |
| edit | PUT/PATCH | `inventory:update` |
| approve | POST/PUT | `inventory:approve` |
- **أعمدة العرض**: `code` · `location` · `status` · `lines_count` · `counted_count` · `variance_count` · `created_at`
- **حقول النموذج**: `location`(text/مطلوب) · `note`(textarea)
- **قيم الحالات**: DRAFT → COUNTING → SUBMITTED → APPROVED → REJECTED
- **مفردات الحالة**: `inventory.stocktake`
- **التدقيق**: `INVENTORY` / `stocktake`
- **الوظيفة (وصف الكود)**: Comptage physique par emplacement, puis validation — les écarts ne touchent le stock qu’à l’approbation.


## G05 — Purchasing & Logistics

### S-016 `aywebs-purchases` — Achats AYWEBs

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `sales:read` |
| view | GET | `sales:read` |
| edit | PUT/PATCH | `sales:write` |
| approve | POST/PUT | `sales:write` |
- **أعمدة العرض**: `order_number` · `status` · `purchase_due_at`
- **التدقيق**: `AYWEBS` / `order`
- **الوظيفة (وصف الكود)**: Commandes payées à acheter chez le marchand : lien du produit, informations du client, puis confirmation ou échec. Aucun achat automatique sans intégration.

### S-017 `purchasing` — Fournisseurs

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `purchasing:read` |
| view | GET | `purchasing:read` |
| create | POST | `purchasing:create` |
| edit | PUT/PATCH | `purchasing:update` |
| delete | DELETE | `purchasing:update` |
- **أعمدة العرض**: `code` · `name` · `contact_name` · `phone` · `email` · `currency` · `lead_time_days` · `orders_count` · `orders_open` · `status`
- **حقول النموذج**: `name`(text/مطلوب) · `code`(text) · `contact_name`(text) · `phone`(text) · `email`(text) · `address`(textarea) · `currency`(select) · `payment_terms`(text) · `lead_time_days`(number) · `status`(select) (+1)
- **قيم الحالات**: ACTIVE → INACTIVE
- **التدقيق**: `PURCHASING` / `supplier`
- **الوظيفة (وصف الكود)**: Fiches fournisseurs : devise de paiement, délai, conditions. On ne supprime pas un fournisseur, on le désactive.

### S-018 `purchasing-orders` — Commandes d’achat

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `purchasing:read` |
| view | GET | `purchasing:read` |
| create | POST | `purchasing:create` |
| edit | PUT/PATCH | `purchasing:update` |
| approve | POST/PUT | `purchasing:approve` |
- **أعمدة العرض**: `po_number` · `supplier_name` · `status` · `currency` · `subtotal` · `total_tnd` · `lines_count` · `ordered_units` · `received_units` · `updated_at`
- **حقول النموذج**: `supplier_id`(text/مطلوب) · `currency`(select) · `exchange_rate`(number) · `arrival_id`(text) · `note`(textarea)
- **قيم الحالات**: DRAFT → SUBMITTED → APPROVED → PARTIALLY_RECEIVED → RECEIVED → CANCELLED
- **مفردات الحالة**: `purchasing.order`
- **التدقيق**: `PURCHASING` / `purchase_order`
- **الوظيفة (وصف الكود)**: Commande fournisseur avec lignes, totaux calculés, soumission puis approbation ; la réception ne se décrète pas ici.

### S-019 `purchasing-receipts` — Réceptions

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `purchasing:read` |
| view | GET | `purchasing:read` |
| create | POST | `purchasing:write` |
| edit | PUT/PATCH | `purchasing:write` |
- **أعمدة العرض**: `receipt_number` · `po_number` · `supplier_name` · `status` · `location` · `units` · `cost` · `created_at`
- **حقول النموذج**: `purchase_order_id`(text/مطلوب) · `location`(text/مطلوب) · `note`(textarea)
- **قيم الحالات**: DRAFT → POSTED → DISCARDED
- **مفردات الحالة**: `purchasing.receipt`
- **التدقيق**: `PURCHASING` / `goods_receipt`
- **الوظيفة (وصف الكود)**: Bons de réception partiels : l’affichage écrit les mouvements de stock, la sur-réception est refusée.

### S-020 `arrival-ingestion` — Arrivals CRM

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `commerce:read` |
| view | GET | `commerce:read` |
| create | POST | `commerce:read` |
| edit | PUT/PATCH | `commerce:read` |
| assign | PUT | `commerce:read` |
- **التدقيق**: `ARRIVAL_INGESTION` / `crm_arrival`
- **الوظيفة (وصف الكود)**: Ingestion d’arrivages : documents, extraction IA, revue, classification, cartons, expédition vers Warehouse Core.

### S-021 `logistics` — Logistics — اللوجستيك

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `sales:read` |
| view | GET | `sales:read` |
- **التدقيق**: `LOGISTICS` / `delivery`
- **الوظيفة (وصف الكود)**: Documents d’arrivée, préparation et suivi interne : agrège arrival-ingestion et les états de livraison existants. L’état de livraison ne prouve pas le paiement (IS07).


## G06 — CRM

### S-022 `crm-dashboard` — Tableau de bord relationnel

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `commerce:read` |
- **التدقيق**: `CRM` / `dashboard`
- **الوظيفة (وصف الكود)**: KPI du module relationnel (E2) : clients actifs, tâches en retard, issues vivantes — calculés sur les vraies données.

### S-023 `crm-parties` — Fiches clients & partenaires

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `commerce:read` |
| view | GET | `commerce:read` |
| create | POST | `orders:write` |
| edit | PUT/PATCH | `orders:write` |
| delete | DELETE | `orders:write` |
- **قيم الحالات**: ACTIVE → INACTIVE → ARCHIVED
- **مفردات الحالة**: `crm.party`
- **التدقيق**: `CRM` / `party`
- **الوظيفة (وصف الكود)**: Fiche relationnelle (Party) : une identité, un historique, des prochaines actions — refus de doublon et archivage terminal tracés.

### S-024 `crm-contacts` — Contacts

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `commerce:read` |
| view | GET | `commerce:read` |
| create | POST | `orders:write` |
| edit | PUT/PATCH | `orders:write` |
| delete | DELETE | `orders:write` |
- **التدقيق**: `CRM` / `contact`
- **الوظيفة (وصف الكود)**: Interlocuteurs rattachés aux fiches — l’unicité téléphone/e-mail par fiche est une règle de base.

### S-025 `crm-activities` — Activités

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `commerce:read` |
| view | GET | `commerce:read` |
| create | POST | `orders:write` |
| edit | PUT/PATCH | `orders:write` |
- **قيم الحالات**: OPEN → COMPLETED → CANCELLED
- **مفردات الحالة**: `crm.activity`
- **التدقيق**: `CRM` / `activity`
- **الوظيفة (وصف الكود)**: Appels, rendez-vous, visites, e-mails : ce qui a réellement été fait ou reste à faire sur une fiche.

### S-026 `crm-tasks` — Tâches & suivis

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `commerce:read` |
| view | GET | `commerce:read` |
| create | POST | `orders:write` |
| edit | PUT/PATCH | `orders:write` |
- **قيم الحالات**: OPEN → IN_PROGRESS → WAITING → COMPLETED → CANCELLED
- **مفردات الحالة**: `crm.task`
- **التدقيق**: `CRM` / `task`
- **الوظيفة (وصف الكود)**: Les prochaines actions : propriétaire, échéance, priorité — le retard se calcule, jamais ne se devine.

### S-027 `crm-issues` — Issues & réclamations

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `commerce:read` |
| view | GET | `commerce:read` |
| create | POST | `orders:write` |
| edit | PUT/PATCH | `orders:write` |
- **قيم الحالات**: OPEN → IN_PROGRESS → WAITING → RESOLVED → CLOSED
- **مفردات الحالة**: `crm.issue`
- **التدقيق**: `CRM` / `issue`
- **الوظيفة (وصف الكود)**: Dossiers support rattachés aux fiches — la résolution s’écrit, la clôture se trace.

### S-028 `customers` — Clients

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `commerce:read` |
| view | GET | `commerce:read` |
| edit | PUT/PATCH | `commerce:read` |
| assign | PUT | `commerce:read` |
- **أعمدة العرض**: `name` · `phone` · `governorate` · `status`
- **حقول النموذج**: `status`(select)
- **التدقيق**: `CUSTOMERS` / `customer`
- **الوظيفة (وصف الكود)**: Fiches clients (`customers`) et comptes e-commerce (`customer_accounts`) — fusion dans `parties` prévue plus tard.

### S-029 `assistant-support` — Support IA

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `commerce:read` |
| view | GET | `commerce:read` |
| edit | PUT/PATCH | `commerce:read` |
| assign | PUT | `commerce:read` |
- **أعمدة العرض**: `subject` · `status` · `priority`
- **حقول النموذج**: `status`(select) · `priority`(select) · `admin_note`(textarea)
- **قيم الحالات**: PENDING → IN_PROGRESS → RESOLVED → CLOSED
- **التدقيق**: `ASSISTANT_SUPPORT` / `assistant_support_ticket`
- **الوظيفة (وصف الكود)**: Tickets escaladés depuis l’assistant : statut, priorité, affectation, note interne.


## G-ZS — Z Sourcing — Independent System

### S-030 `discovery-sources` — Sources de découverte
- **التدقيق**: `None` / `None`
- **الوظيفة (وصف الكود)**: Registre des sources du web mondial : marketplaces, boutiques, marques, revendeurs — domaine, marché, capacités, fiabilité. Une nouvelle source s’enregistre ici, sans réécrire le code.

### S-031 `discovery-markets` — Marchés
- **التدقيق**: `None` / `None`
- **الوظيفة (وصف الكود)**: Couche marchés configurable : pays, langue, devise, paramètres de recherche — expansion progressive, sans architecture par région.

### S-032 `zsourcing-console` — Z Sourcing — console

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `commerce:read` |
- **التدقيق**: `ZSOURCING_CONSOLE` / `zsourcing_run`
- **الوظيفة (وصف الكود)**: Console d\u2019exploitation Z Sourcing (Nexscope) : recherche par mots-clés et par image, MOQ et paliers de prix, comparaison d\u2019offres, journal de session. Le moteur reste dans src/zsourcing — rien n\u2019est recopié ici.

### S-033 `lens-requests` — Demandes Lens

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `sales:read` |
| view | GET | `sales:read` |
| edit | PUT/PATCH | `sales:write` |
| approve | POST/PUT | `sales:write` |
- **مفردات الحالة**: `zayrovix.review`
- **التدقيق**: `ZAYROVIX` / `zayrovix_review`
- **الوظيفة (وصف الكود)**: Revue des analyses Lens et des devis clients.

### S-034 `lens-lab` — Lens — banc d’essai

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `settings:write` |
| edit | PUT/PATCH | `settings:write` |
- **التدقيق**: `LENS_LAB` / `lens_lab_run`
- **الوظيفة (وصف الكود)**: Laboratoire d’objectifs — fonction de réglages, volontairement sous `settings:write`.

### S-035 `ai-discovery` — Découverte IA

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `reports:read` |
- **التدقيق**: `AI_DISCOVERY` / `discovery`
- **الوظيفة (وصف الكود)**: Agrégats de découverte produit par l’IA.


## G07 — CMS & Social Commerce

### S-036 `news` — مجلتي
- **التدقيق**: `None` / `None`
- **الوظيفة (وصف الكود)**: Articles du magazine ; l’écran reste l’éditeur existant (brouillons IA inclus).

### S-037 `magazine-agent` — وكيل مجلتي

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `cms:read` |
| view | GET | `cms:read` |
| edit | PUT/PATCH | `cms:write` |
| approve | POST/PUT | `cms:write` |
- **التدقيق**: `MAGAZINE_AGENT` / `magazine_draft`
- **الوظيفة (وصف الكود)**: Agent de rédaction du magazine : brouillons générés par l’IA, transférés vers مجلتي après relecture.

### S-038 `social` — Social

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `cms:read` |
| view | GET | `cms:read` |
| edit | PUT/PATCH | `cms:write` |
- **التدقيق**: `SOCIAL` / `reel`
- **الوظيفة (وصف الكود)**: Reels et produits temporaires. Les Stories officielles ont leur propre espace.

### S-039 `hero` — Hero
- **التدقيق**: `None` / `None`
- **الوظيفة (وصف الكود)**: Hero unique et dynamique : réglages (activation, autoplay, nombre de cartes), cartes, brouillons, aperçu visiteur et publication.

### S-040 `home-featured` — Cover d’accueil

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `cms:read` |
| view | GET | `cms:read` |
| edit | PUT/PATCH | `cms:write` |
- **التدقيق**: `HOME_COVER` / `home_cover`
- **الوظيفة (وصف الكود)**: Le nouveau bloc d’entrée de l’accueil mobile : médias, texte et bouton posés dessus.

### S-041 `home-sections` — Sections accueil

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `cms:read` |
| view | GET | `cms:read` |
| edit | PUT/PATCH | `cms:write` |
- **التدقيق**: `HOME_SECTIONS` / `home_block`
- **الوظيفة (وصف الكود)**: Blocs de la page d’accueil.

### S-042 `stories` — Stories officielles
- **التدقيق**: `None` / `None`
- **الوظيفة (وصف الكود)**: Conteneur éditorial entre À la une et LENS : photos, textes FR/AR, ordre et visibilité.

### S-043 `zayrovi-news` — Zayrovi News

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `cms:read` |
| view | GET | `cms:read` |
| edit | PUT/PATCH | `cms:write` |
- **التدقيق**: `ZAYROVI_NEWS` / `settings`
- **الوظيفة (وصف الكود)**: Actualités et contenus sélectionnés pour le mobile, et carte de l’offre du jour.

### S-044 `lens-section` — LENS

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `cms:read` |
| view | GET | `cms:read` |
| edit | PUT/PATCH | `cms:write` |
- **التدقيق**: `LENS_SECTION` / `lens_hero_settings`
- **الوظيفة (وصف الكود)**: Section Lens de la page d’accueil.

### S-045 `public-nav` — Barre sous l’en-tête
- **التدقيق**: `None` / `None`
- **الوظيفة (وصف الكود)**: Onglets affichés sous l’en-tête du site (Arrivage, Gift & Cards, Magazine) : libellés FR/AR, ordre et visibilité. La destination est choisie dans une liste fermée — aucun lien mort possible.

### S-046 `zayrovi-highlights` — Zayrovi Highlights

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `cms:read` |
| view | GET | `cms:read` |
| edit | PUT/PATCH | `cms:write` |
- **التدقيق**: `ZAYROVI_HIGHLIGHTS` / `settings`
- **الوظيفة (وصف الكود)**: Sélection des quatre vidéos et de leurs produits vedettes sur l’accueil mobile.

### S-047 `arrivals` — Arrivages
- **التدقيق**: `None` / `None`
- **الوظيفة (وصف الكود)**: Calendrier marketing des arrivages, affiché sur le site — à ne pas confondre avec les arrivages CRM.

### S-048 `promotions` — Promotions
- **التدقيق**: `None` / `None`
- **الوظيفة (وصف الكود)**: Campagnes et codes promo. Le moteur de consommation du code reste à écrire (P2.9).

### S-049 `interface` — واجهتي

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `settings:write` |
| edit | PUT/PATCH | `settings:write` |
- **التدقيق**: `INTERFACE` / `interface_config`
- **الوظيفة (وصف الكود)**: Interface du site : sections, ordres, thèmes.

### S-050 `design` — Développement

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `settings:write` |
| edit | PUT/PATCH | `settings:write` |
- **التدقيق**: `SETTINGS` / `theme_preset`
- **الوظيفة (وصف الكود)**: Préréglages de thème et tokens.


## G03 — Commerce

### S-051 `ads-ops` — Ads Ops — عمليات الإعلانات

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `settings:read` |
- **التدقيق**: `ADS_OPS` / `ads_board`
- **الوظيفة (وصف الكود)**: CADRE conceptuel (IS13/D08) : comptes publicitaires, budgets, facturation et diffusion ne sont pas approuvés. Affiche les précurseurs réels (promotions) et les décisions attendues ; aucun lancement de campagne.


## G08 — Platform Operations

### S-052 `intelligence` — Intelligence — الذكاء والتوثيق

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `ai:read` |
- **التدقيق**: `INTELLIGENCE` / `intelligence_board`
- **الوظيفة (وصف الكود)**: Parapluie des capacités AI et des données documentées (IS14) : les projections ne sont pas la vérité transactionnelle ; ZPIC/ZDRE restent documentés/planifiés (SYS21/SYS22) et le disent.

### S-053 `assistant` — Assistant IA
- **التدقيق**: `None` / `None`
- **الوظيفة (وصف الكود)**: Base de connaissances servie à l’assistant (FAQ, réponses prédéfinies).

### S-054 `platform-ops` — Platform Ops — تشغيل المنصّة

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `settings:read` |
- **التدقيق**: `PLATFORM_OPS` / `platform_board`
- **الوظيفة (وصف الكود)**: Exploitation des services techniques partagés (IS16) : métriques opérationnelles, événements, environnement. L’accès technique n’est pas une autorité financière.

### S-055 `erp-employees` — Employés

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `employees:read` |
| view | GET | `employees:read` |
| edit | PUT/PATCH | `employees:write` |
| assign | PUT | `employees:write` |
- **أعمدة العرض**: `employee_code` · `first_name` · `last_name` · `job_title` · `status`
- **حقول النموذج**: `job_title`(text) · `status`(select)
- **التدقيق**: `EMPLOYEES` / `employee`
- **الوظيفة (وصف الكود)**: Identité employée (`EMP-…`) liée 1:1 au compte de connexion, statut et rattachements.

### S-056 `erp-organization` — Organisation

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `organization:read` |
| view | GET | `organization:read` |
| create | POST | `organization:write` |
- **التدقيق**: `ORGANIZATION` / `organization`
- **الوظيفة (وصف الكود)**: Organisation, succursales, départements, équipes — base des portées de permission.

### S-057 `erp-permissions` — Rôles & permissions

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `permissions:read` |
| view | GET | `permissions:read` |
| edit | PUT/PATCH | `permissions:manage` |
| assign | PUT | `permissions:manage` |
- **أعمدة العرض**: `module` · `action` · `resourceType` · `scope` · `granted`
- **التدقيق**: `PERMISSIONS` / `role_permission`
- **الوظيفة (وصف الكود)**: Matrice `module:action:resource:scope` éditée en données (`erp_role_permissions`).

### S-058 `erp-audit` — Audit (ERP)

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `audit:read` |
| view | GET | `audit:read` |
| export | GET | `audit:read` |
- **أعمدة العرض**: `created_at` · `actor_name` · `action` · `module` · `entity_id`
- **التدقيق**: `AUDIT` / `audit_event`
- **الوظيفة (وصف الكود)**: Le journal unifié : un rédacteur, diff champ à champ, lectures sensibles et refus inclus.

### S-059 `erp-events` — Événements

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `core:read` |
| view | GET | `core:read` |
- **التدقيق**: `EVENTS` / `erp_event`
- **الوظيفة (وصف الكود)**: `erp_events` : un événement durable dérivé de chaque écriture auditée.

### S-060 `erp-environment` — Modules & environnement

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `core:read` |
| view | GET | `core:read` |
- **التدقيق**: `ENVIRONMENT` / `erp_module`
- **الوظيفة (وصف الكود)**: Registre des modules, environnement, auto-test — c’est aussi la source de cette navigation.

### S-061 `settings` — Paramètres

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| view | GET | `content:read` |
| edit | PUT/PATCH | `settings:write` |
- **التدقيق**: `SETTINGS` / `setting`
- **الوظيفة (وصف الكود)**: Réglages globaux (table `settings`) — namespace unique visé en P2.8.

### S-062 `users` — Utilisateurs

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `users:read` |
| view | GET | `users:read` |
| create | POST | `users:write` |
| edit | PUT/PATCH | `users:write` |
- **التدقيق**: `USERS` / `admin_user`
- **الوظيفة (وصف الكود)**: Comptes de connexion `admin_users` — conservés, jamais remplacés par les fiches employés.

### S-063 `audit` — Journal d’audit

| فعل | طريقة | صلاحية الحارس |
|---|---|---|
| list | GET | `audit:read` |
| view | GET | `audit:read` |
- **التدقيق**: `AUDIT` / `audit_event`
- **الوظيفة (وصف الكود)**: Ancien lecteur de `audit_logs` — conservé pour compatibilité ; « Audit (ERP) » y renvoie par son lien « Journal historique ».
