# 05 — تفكيك التبويبات والنوافذ والخطوات الداخلية (Internal Tabs · Modals · Wizards)

القياس آلي على ملفات المكونات المخصصة (نمَط `setView(` للتبويبات الداخلية، أنماط Modal/Drawer/Dialog للنوافذ، أنماط step/wizard/mode للخطوات). ما لا يمكن حسمه آلياً موثق TBF.

**الحصيلة المقاسة**: نوافذ/أدراج ≥ 286 · مجموعات تبويب ≥ 6 — عبر 40 مكوناً نشطاً.

| سطح | component | أسطر | تبويبات داخلية (views) | نوافذ ≥ | خطوات/wizard ≥ |
|---|---|---|---|---|---|
| S-001 `dashboard` | `DashboardPage` | 1154 | — | 16 | 10 |
| S-003 `orders` | `OrdersPage` | 1154 | — | 16 | 10 |
| S-007 `reports` | `ReportsPage` | 1154 | — | 16 | 10 |
| S-028 `customers` | `CustomersPage` | 1154 | — | 16 | 10 |
| S-029 `assistant-support` | `AssistantSupportPage` | 1154 | — | 16 | 10 |
| S-033 `lens-requests` | `LensRequestsPage` | 1154 | — | 16 | 10 |
| S-050 `design` | `DesignPage` | 1154 | — | 16 | 10 |
| S-061 `settings` | `SettingsPage` | 1154 | — | 16 | 10 |
| S-062 `users` | `UsersPage` | 1154 | — | 16 | 10 |
| S-063 `audit` | `AuditPage` | 1154 | — | 16 | 10 |
| S-010 `catalogue-products` | `CatalogueProductsPage` | 789 | 1 | 6 | 14 |
| S-011 `catalogue-categories` | `CatalogueCategoriesPage` | 789 | 1 | 6 | 14 |
| S-012 `catalogue-brands` | `CatalogueBrandsPage` | 789 | 1 | 6 | 14 |
| S-020 `arrival-ingestion` | `ArrivalIngestionPage` | 882 | 3 | 11 | 2 |
| S-049 `interface` | `InterfaceStudio` | 307 | — | 0 | 9 |
| S-022 `crm-dashboard` | `CrmDashboardPage` | 831 | — | 8 | — |
| S-023 `crm-parties` | `CrmPartiesPage` | 831 | — | 8 | — |
| S-024 `crm-contacts` | `CrmContactsPage` | 831 | — | 8 | — |
| S-025 `crm-activities` | `CrmActivitiesPage` | 831 | — | 8 | — |
| S-026 `crm-tasks` | `CrmTasksPage` | 831 | — | 8 | — |
| S-027 `crm-issues` | `CrmIssuesPage` | 831 | — | 8 | — |
| S-017 `purchasing` | `PurchasingSuppliersPage` | 612 | — | 5 | 2 |
| S-018 `purchasing-orders` | `PurchasingOrdersPage` | 612 | — | 5 | 2 |
| S-019 `purchasing-receipts` | `PurchasingReceiptsPage` | 612 | — | 5 | 2 |
| S-004 `pricing` | `PricingPage` | 200 | — | 0 | 6 |
| S-013 `inventory` | `InventoryStockPage` | 440 | — | 4 | — |
| S-014 `inventory-movements` | `InventoryMovementsPage` | 440 | — | 4 | — |
| S-015 `inventory-stocktakes` | `InventoryStocktakesPage` | 440 | — | 4 | — |
| S-044 `lens-section` | `LensSectionPage` | 436 | — | 0 | 4 |
| S-053 `assistant` | `StoriesStudioPage` | 157 | — | 1 | 2 |
| S-055 `erp-employees` | `ErpEmployeesPage` | 498 | — | 3 | — |
| S-056 `erp-organization` | `ErpOrganizationPage` | 498 | — | 3 | — |
| S-057 `erp-permissions` | `ErpPermissionsPage` | 498 | — | 3 | — |
| S-058 `erp-audit` | `ErpAuditPage` | 498 | — | 3 | — |
| S-059 `erp-events` | `ErpEventsPage` | 498 | — | 3 | — |
| S-060 `erp-environment` | `ErpEnvironmentPage` | 498 | — | 3 | — |
| S-005 `promos` | `PromosPage` | 209 | — | 0 | 2 |
| S-037 `magazine-agent` | `MagazineAgentPage` | 264 | — | 2 | — |
| S-038 `social` | `SocialAdminPage` | 171 | — | 1 | — |
| S-040 `home-featured` | `HomeFeaturedPage` | 325 | — | 0 | 1 |

## التدفقات المعروفة التي تحتاج تفكيكاً يدوياً في Phase 2 design (TBF صريح)

- **ArrivalIngestionPage**: ويزارد استقبال متعدد الخطوات (sources → تحليل → مراجعة) — يُفكك عند تصميمه.
- **MagazineAgentPage**: توليد بمحتوى مراحل (generate → مراجعة → نشر).
- **LensLabPage**: بنك اختبار بعدسات متعددة (تبويبات أدوات).
- **InterfaceStudio / DesignPage / ZayroviNewsStudio / ZayroviHighlightsStudio / HomeSectionsPage**: استوديوهات تحرير بأقسام شاشة داخلية.
- **OrdersPage**: KPI صف C + جدول + تفصيل أدراج + إجراءات صف (approve...).

## ملاحظة قياس حاكمة (صدق البيانات)

عدة مكونات معرّفة في نفس الملف المضيف — القياس إذن **على مستوى الملف المضيف** ويشترك بين مكوناته:
`AdminApp.tsx` (10 مكونات) · `ErpCorePages.tsx` (6) · `CrmPages.tsx` (6) · `SystemsSixteen.tsx` (6) · وغيرها.
الأرقام صادقة كحجم مضيف، لكن **تفكيك الأسطر لكل مكون على حدة** يقع عند تصميم كل شاشة في Phase 2 (يستحضر الكود مباشرة).
