# 04 — خريطة الصلاحيات والسياسات والمسارات (Permissions · Policies · Routes)

المصدر: `src/admin/permissions.ts` (كتالوغ RBAC) + `navPermission` و`permissions` في resources.ts + حراس requireAdmin في routes.ts. **صفر تعديل** — هذا توثيق للحالة الراهنة الحاكمة لأي إعادة تصميم.

## 1) كتالوغ الصلاحيات المسمّاة: 17 صلاحية

`dashboard:read` · `content:read` · `content:write` · `commerce:read` · `orders:write` · `pricing:write` · `catalog:read` · `payments:write` · `settings:write` · `settings:read` · `users:write` · `users:read` · `ai:read` · `ai:write` · `audit:read` · `reports:read` · `reports:write`

ملاحظة القياس: الحراس الفعليون في الكود يستعملون **15 منهن** (ai:read وcontent:read خارج حراس requireAdmin المباشرين لكنها في كتالوغ الأدوار).

## 2) الأدوار الأربعة ومنحها الدقيقة (rolePermissions)

| الدور | المنح | ملاحظة حاكمة من الكود |
|---|---|---|
| SUPER_ADMIN | كل ال17 | يحتفظ بكل شيء |
| ADMIN | 10: dashboard, content r/w, commerce, orders, pricing, catalog, payments, reports r/w | **توجيه 01/12 «Zayrovi Workspaces»**: ADMIN = حساب تشغيل — سُحبت منه settings:*, audit:read, ai:* وإزالتها من ملاحته |
| CONTENT_MANAGER | 3: dashboard:read, content:read/write | محتوى فقط |
| ORDER_MANAGER | 4: dashboard:read, commerce:read, orders:write, payments:write | تجارة فقط |

## 3) صلاحية الملاحة (navPermission) لكل سطح

| سطح | navPermission | | سطح | navPermission |
|---|---|---|---|---|
| S-001 `dashboard` | `dashboard:read` | | S-033 `lens-requests` | `commerce:read` |
| S-002 `control` | `dashboard:read` | | S-034 `lens-lab` | `settings:write` |
| S-003 `orders` | `commerce:read` | | S-035 `ai-discovery` | `reports:read` |
| S-004 `pricing` | `commerce:read` | | S-036 `news` | `—` |
| S-005 `promos` | `commerce:read` | | S-037 `magazine-agent` | `content:read` |
| S-006 `merchant-ops` | `settings:read` | | S-038 `social` | `content:read` |
| S-007 `reports` | `reports:read` | | S-039 `hero` | `—` |
| S-008 `products` | `None` | | S-040 `home-featured` | `content:read` |
| S-009 `brands` | `None` | | S-041 `home-sections` | `content:read` |
| S-010 `catalogue-products` | `content:read` | | S-042 `stories` | `—` |
| S-011 `catalogue-categories` | `content:read` | | S-043 `zayrovi-news` | `content:read` |
| S-012 `catalogue-brands` | `content:read` | | S-044 `lens-section` | `content:read` |
| S-013 `inventory` | `commerce:read` | | S-045 `public-nav` | `—` |
| S-014 `inventory-movements` | `commerce:read` | | S-046 `zayrovi-highlights` | `content:read` |
| S-015 `inventory-stocktakes` | `commerce:read` | | S-047 `arrivals` | `—` |
| S-016 `aywebs-purchases` | `commerce:read` | | S-048 `promotions` | `—` |
| S-017 `purchasing` | `commerce:read` | | S-049 `interface` | `settings:write` |
| S-018 `purchasing-orders` | `commerce:read` | | S-050 `design` | `settings:write` |
| S-019 `purchasing-receipts` | `commerce:read` | | S-051 `ads-ops` | `settings:read` |
| S-020 `arrival-ingestion` | `commerce:read` | | S-052 `intelligence` | `ai:read` |
| S-021 `logistics` | `commerce:read` | | S-053 `assistant` | `—` |
| S-022 `crm-dashboard` | `commerce:read` | | S-054 `platform-ops` | `settings:read` |
| S-023 `crm-parties` | `commerce:read` | | S-055 `erp-employees` | `users:write` |
| S-024 `crm-contacts` | `commerce:read` | | S-056 `erp-organization` | `users:write` |
| S-025 `crm-activities` | `commerce:read` | | S-057 `erp-permissions` | `users:write` |
| S-026 `crm-tasks` | `commerce:read` | | S-058 `erp-audit` | `audit:read` |
| S-027 `crm-issues` | `commerce:read` | | S-059 `erp-events` | `dashboard:read` |
| S-028 `customers` | `commerce:read` | | S-060 `erp-environment` | `dashboard:read` |
| S-029 `assistant-support` | `commerce:read` | | S-061 `settings` | `content:read` |
| S-030 `discovery-sources` | `None` | | S-062 `users` | `users:write` |
| S-031 `discovery-markets` | `None` | | S-063 `audit` | `audit:read` |
| S-032 | | | | |

## 4) الصلاحيات المستعملة فعلياً في الحراس (routes.ts + routers)

`ai:write` · `audit:read` · `commerce:read` · `content:read` · `content:write` · `dashboard:read` · `orders:write` · `payments:write` · `pricing:write` · `reports:read` · `reports:write` · `settings:read` · `settings:write` · `users:read` · `users:write`

## 5) خريطة صلاحيات الأفعال حسب المورد (مقتطف حاكم — الكامل في 02)

| فعل | صلاحية | عدد المورود بهذا الربط |
|---|---|---|
| approve | `catalog:approve` | 1 |
| approve | `cms:write` | 1 |
| approve | `inventory:approve` | 1 |
| approve | `purchasing:approve` | 1 |
| approve | `sales:write` | 3 |
| assign | `employees:write` | 1 |
| assign | `legacy` | 3 |
| assign | `permissions:manage` | 1 |
| create | `catalog:create` | 3 |
| create | `inventory:create` | 2 |
| create | `inventory:write` | 1 |
| create | `legacy` | 1 |
| create | `orders:write` | 5 |
| create | `organization:write` | 1 |
| create | `purchasing:create` | 2 |
| create | `purchasing:write` | 1 |
| create | `users:write` | 1 |
| delete | `catalog:delete` | 3 |
| delete | `inventory:update` | 1 |
| delete | `orders:write` | 2 |
| delete | `purchasing:update` | 1 |
| edit | `catalog:update` | 3 |
| edit | `catalog:write` | 2 |
| edit | `cms:write` | 7 |
| edit | `employees:write` | 1 |
| edit | `inventory:update` | 2 |
| edit | `legacy` | 3 |
| edit | `orders:write` | 5 |
| edit | `permissions:manage` | 1 |
| edit | `purchasing:update` | 2 |
| edit | `purchasing:write` | 1 |
| edit | `sales:write` | 3 |
| edit | `settings:write` | 4 |
| edit | `users:write` | 1 |
| export | `audit:read` | 1 |
| export | `reports:read` | 2 |
| list | `audit:read` | 2 |
| list | `catalog:read` | 3 |
| list | `cms:read` | 7 |
| list | `commerce:read` | 5 |
| list | `core:read` | 2 |
| list | `employees:read` | 1 |
| list | `inventory:read` | 3 |
| list | `legacy` | 3 |
| list | `organization:read` | 1 |
| list | `permissions:read` | 1 |
| list | `purchasing:read` | 3 |
| list | `sales:read` | 4 |
| list | `users:read` | 1 |
| view | `ai:read` | 1 |
| view | `audit:read` | 1 |
| view | `catalog:read` | 5 |
| view | `commerce:read` | 7 |
| view | `core:read` | 1 |
| view | `dashboard:read` | 1 |
| view | `employees:read` | 1 |
| view | `inventory:read` | 3 |
| view | `legacy` | 15 |
| view | `organization:read` | 1 |
| view | `purchasing:read` | 3 |
| view | `reports:read` | 2 |
| view | `sales:read` | 4 |
| view | `settings:read` | 3 |
| view | `settings:write` | 3 |
| view | `users:read` | 1 |

## 6) السياسات التشغيلية الموثقة في وصف الكود (Business Rules)

- **آلة حالات الطلبيات** لا تزال معلنة في الhandler (→ P2.3) — وصف sales.order.
- **AYWEBS**: «أي شراء تلقائي بلا تكامل ممنوع» — تأكيد/فشل يدوي (وصف aywebs.purchase_queue).
- **Z Sourcing**: «المحرك في src/zsourcing — لا شيء يُنسخ للكونسول» — استهلاك قراءة فقط (وصف sourcing.console).
- **العملاء**: هويتان متعايشتان (customers + customer_accounts) — الدمج مؤجل عمداً (DUP-01).
- **Lens Lab**: قصدياً تحت settings:write.
- **المنتجات (شاشة قديمة)**: السيد الكانوني = Catalogue — الشاشة محفوظة لاعتماد 41 اختباراً (canonicalOf).

## 7) التدقيق (Audit) — كل مورد يحمل module/resourceType

الوحدات: ? · ADS_OPS · AI_DISCOVERY · ARRIVAL_INGESTION · ASSISTANT_SUPPORT · AUDIT · AYWEBS · CATALOGUE_BRANDS · CATALOGUE_CATEGORIES · CATALOGUE_PRODUCTS · CONTROL · CRM · CUSTOMERS · DASHBOARD · EMPLOYEES · ENVIRONMENT · EVENTS · HOME_COVER · HOME_SECTIONS · INTELLIGENCE · INTERFACE · INVENTORY · LENS_LAB · LENS_SECTION · LOGISTICS · MAGAZINE_AGENT · MERCHANT_OPS · ORDERS · ORGANIZATION · PERMISSIONS · PLATFORM_OPS · PRICING · PURCHASING · REPORTS · SETTINGS · SOCIAL · USERS · ZAYROVIX · ZAYROVI_HIGHLIGHTS · ZAYROVI_NEWS · ZSOURCING_CONSOLE

## 8) المسارات المحمية — قواعد الحرس (src/admin/routes.ts L508+)

- كل /api/admin تحت جلسة admin (cookie HttpOnly SameSite=Strict, Path=/api/admin).
- login: throttle + Sec-Fetch-Site + surface declaration (superadmin → SUPER_ADMIN، workspaces → أول ADMIN نشط).
- CSRF rotation من /auth/me. 2FA TOTP اختيارية للحساب.