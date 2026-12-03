# 06 — خريطة معمارية المجموعات G01–G08 + G-ZS

قرار المالك المعتمد: ads-ops → G03 وظيفياً (دون نقل كود). Z Sourcing مجموعة مستقلة G-ZS.

## G01 — Leadership & Workspace Structure (2 سطح)

- S-001 `dashboard` — Tableau de bord · custom
- S-002 `control` — Control — القيادة · custom

## G02 — ERP & Finance (1 سطح)

- S-007 `reports` — Rapports · custom

## G03 — Commerce (5 سطح)

- S-003 `orders` — Commandes · custom
- S-004 `pricing` — Prix & taux · custom
- S-005 `promos` — Promotions & offres · custom
- S-006 `merchant-ops` — Merchant Ops — عمليات التجار · custom
- S-051 `ads-ops` — Ads Ops — عمليات الإعلانات · custom

## G04 — Catalogue & Inventory (8 سطح)

- S-008 `products` — Produits (ancien écran) · framework (legacy engine)
- S-009 `brands` — Marques (ancien écran) · framework (legacy engine)
- S-010 `catalogue-products` — Produits · custom
- S-011 `catalogue-categories` — Catégories · custom
- S-012 `catalogue-brands` — Marques · custom
- S-013 `inventory` — Stock · custom
- S-014 `inventory-movements` — Mouvements de stock · custom
- S-015 `inventory-stocktakes` — Inventaires · custom

## G05 — Purchasing & Logistics (6 سطح)

- S-016 `aywebs-purchases` — Achats AYWEBs · custom
- S-017 `purchasing` — Fournisseurs · custom
- S-018 `purchasing-orders` — Commandes d’achat · custom
- S-019 `purchasing-receipts` — Réceptions · custom
- S-020 `arrival-ingestion` — Arrivals CRM · custom
- S-021 `logistics` — Logistics — اللوجستيك · custom

## G06 — CRM (8 سطح)

- S-022 `crm-dashboard` — Tableau de bord relationnel · custom
- S-023 `crm-parties` — Fiches clients & partenaires · custom
- S-024 `crm-contacts` — Contacts · custom
- S-025 `crm-activities` — Activités · custom
- S-026 `crm-tasks` — Tâches & suivis · custom
- S-027 `crm-issues` — Issues & réclamations · custom
- S-028 `customers` — Clients · custom
- S-029 `assistant-support` — Support IA · custom

## G07 — CMS & Social Commerce (15 سطح)

- S-036 `news` — مجلتي · framework (legacy engine)
- S-037 `magazine-agent` — وكيل مجلتي · custom
- S-038 `social` — Social · custom
- S-039 `hero` — Hero · framework (legacy engine)
- S-040 `home-featured` — Cover d’accueil · custom
- S-041 `home-sections` — Sections accueil · custom
- S-042 `stories` — Stories officielles · framework (legacy engine)
- S-043 `zayrovi-news` — Zayrovi News · custom
- S-044 `lens-section` — LENS · custom
- S-045 `public-nav` — Barre sous l’en-tête · framework (legacy engine)
- S-046 `zayrovi-highlights` — Zayrovi Highlights · custom
- S-047 `arrivals` — Arrivages · framework (legacy engine)
- S-048 `promotions` — Promotions · framework (legacy engine)
- S-049 `interface` — واجهتي · custom
- S-050 `design` — Développement · custom

## G08 — Platform Operations (12 سطح)

- S-052 `intelligence` — Intelligence — الذكاء والتوثيق · custom
- S-053 `assistant` — Assistant IA · framework (legacy engine)
- S-054 `platform-ops` — Platform Ops — تشغيل المنصّة · custom
- S-055 `erp-employees` — Employés · custom
- S-056 `erp-organization` — Organisation · custom
- S-057 `erp-permissions` — Rôles & permissions · custom
- S-058 `erp-audit` — Audit (ERP) · custom
- S-059 `erp-events` — Événements · custom
- S-060 `erp-environment` — Modules & environnement · custom
- S-061 `settings` — Paramètres · custom
- S-062 `users` — Utilisateurs · custom
- S-063 `audit` — Journal d’audit · custom

## G-ZS — Z Sourcing — Independent System (6 سطح)

- S-030 `discovery-sources` — Sources de découverte · framework (legacy engine)
- S-031 `discovery-markets` — Marchés · framework (legacy engine)
- S-032 `zsourcing-console` — Z Sourcing — console · custom
- S-033 `lens-requests` — Demandes Lens · custom
- S-034 `lens-lab` — Lens — banc d’essai · custom
- S-035 `ai-discovery` — Découverte IA · custom


## الاعتماديات بين المجموعات (من modules/domains + API)

| من | إلى | طبيعة الارتباط (من الكود) |
|---|---|---|
| G03 Commerce | G04 Catalogue | الطلبيات تستهلك المنتجات — canonical: catalog.product |
| G03 Commerce | G05 Purchasing | arrival-ingestion يربط وصول الشراء بالبيع |
| G03 Commerce | G02 ERP & Finance | الفواتير والأرصدة تُشتق من الطلبيات (acomptes/factures) |
| G06 CRM | G03 Commerce | سلوك العميل داخل الفيش (أوامر العميل) |
| G07 CMS | G04 Catalogue | hero/sections تعرض منتجات الكتالوغ |
| G07 CMS | G-ZS | ai-discovery يغذي المحتوى المرشح |
| G08 Platform Ops | الكل | audit ×2 + erp-events تسجل كل الأنظمة |
| G-ZS | — | **مستقل**: /api/zsourcing خاص — لا دمج منطق، استهلاك قراءة فقط |

## نقاط تكامل Z Sourcing الموثقة (تبقى حرفياً)
1. `sourcing.console` يستهلك `/api/zsourcing` كما هو — بلا منطق بحث/scoring/MOQ في الكونسول (تعليق الكود صريح).
2. `zsourcing/operations` يغذي نبض WS09 في سطح EXE (قراءة فقط).
3. Lens (`/api/zayrovix`) يربط التحليل بـ lens-requests — واجهة فقط، لا منطق مشترك.

## التداخل الموثق (canonical) — منع ازدواج الأسطح
- `products` (شاشة قديمة) canonicalOf `catalog.product` — كلاهما يبقى، الأول معلن «Ancien écran» مع فتح Catalogue›Produits.
- هويتا العميل (customers / customer_accounts) متعايشتان عمداً (DUP-01).
- audit وerp-audit: تدقيقان — أحدهما legacy والثاني ERP؛ واجهة واحدة مستهدفة بعد الاعتماد.
