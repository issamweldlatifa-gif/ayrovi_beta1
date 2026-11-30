# خطة تنفيذ خريطة الأنظمة ومساحات الإدارة v0.1 — بوابة الأدمِن الموحّدة

**الأساس الحاكم:** `docs/refs/ZAYROVI-Systems-Admin-Map-v0.1/` (REPORT-AR.md + registers/03 + DEC-022/023) فوق Experience-Dossier-v1 (D01–D12).
**الأمر المنفّذ:** أمر المالك 30/11 — بناء الأنظمة الـ16 في الأدمِن بواجهات ودوال حقيقية متصلة بالباكند. هذا الأمر يحوّل حالة التجميع من PROPOSED إلى «منفّذ بحدود صادقة» دون مسّ ملكية البيانات ولا العقود.

## 1. ما تقرأ من الوثيقة ويحكم التنفيذ

| القاعدة من v0.1 | التجسيد في التنفيذ |
|---|---|
| بوابة إدارة واحدة، لا تطبيقات/خوادم مستقلة (Q01، §9) | كل شيء داخل `/admin` القائمة — لا URL جديد، `?section=` كما هي |
| مساحة العمل تنظيم عرض ولا تملك بيانات (§3) | `workspaces.ts` طبقة عرض فقط؛ الصلاحيات من الخادم (`buildOfficeWorkspaces` يعرض المسموح فعلاً) |
| الشاشة العابرة تظهر رابطاً في أكثر من مساحة والكتابة تستدعي المالك (§6) | مظلة WS14 تربط reports/lens-lab/ai-discovery روابط فقط |
| WS07 تجميع بلا دمج، تبويبات ومسؤوليات مميزة | مساحة Logistics تجمع arrival-ingestion + مؤشرات التسليم، وكل شاشة تبقى بنظامها |
| WS12/WS13 مستقبلية مشروطة بقرار (D07/D08) | لوحتا حدود تُعلنان عدم الاعتماد + القرارات المطلوبة، بلا زر وهمي ولا POST |
| WS14 مظلة تنقّل، ZPIC مخطط وZDRE غير موجود | صفحة Intelligence تعلن الحالة صراحة (SYS21/SYS22) ولا تدّعي console موحّدة |
| fallback «أدوات أخرى» للغير مصنّف | محفوظ في `buildOfficeWorkspaces` (repli) |
| القسم §7: تمييز التسميات الملتبسة | Logistics ≠ CRM في الشريط؛ arrivals (محتوى) ≠ arrival-ingestion (عمليات)؛ lens-section (CMS) ≠ lens-lab (مختبر) |
| لا تغيير حالات ولا ملكية ولا schema (§10) | صفر migration، صفر تغيير حالات، كل البيانات من endpoints قائمة |

## 2. خريطة التجميع المنفّذة (registers/03 حرفياً + إضافات الأمر)

| مساحة | الأنظمة | sections (إعادة استعمال) | جديد بأمر المالك |
|---|---|---|---|
| WS01 لوحة القيادة والقيادة | SYS18 (+IS01) | dashboard | control (قراءة تنفيذية D01) |
| WS02 التجارة والطلبات والتسعير | SYS03 | orders · pricing · promos | — |
| WS03 المالية والمدفوعات | SYS04 | reports | — |
| WS04 الكتالوج | SYS02 | catalogue-products/categories/brands + products/brands (القديمة محفوظة) | — |
| WS05 المخزون | SYS05 | inventory · movements · stocktakes | — |
| WS06 المشتريات والموردون | SYS06 | purchasing · orders · receipts | — |
| WS07 الوصول والتجهيز والتسليم | SYS07+SYS08 | arrival-ingestion (+رابط orders delivery) | logistics (hub قراءة) |
| WS08 العملاء والعلاقات والدعم | SYS09 | customers · crm-* · assistant-support | — |
| WS09 الاكتشاف ومحركات البحث | SYS10..SYS14 | discovery-sources/markets · lens-lab · lens-requests · ai-discovery | — |
| WS10 عمليات AYWEBS | SYS15 | aywebs-purchases | — |
| WS11 المحتوى والمجلة والتجارة الاجتماعية | SYS16 | news · magazine-agent · social · stories · hero · lens-section · arrivals · promotions · interface · design … | — |
| WS12 التجار — مستقبلية | SYS23 | — (مقدمات فقط) | merchant-ops (لوحة حدود D07) |
| WS13 الإعلانات — مستقبلية | SYS24 | — (مقدمات promotions فقط) | ads-ops (لوحة حدود D08) |
| WS14 البيانات والذكاء — مظلة | SYS17+18+21+22 | روابط: ai-discovery · lens-lab · reports · assistant | intelligence (صفحة المظلة) |
| WS15 الهوية والمؤسسة والحوكمة | SYS01+SYS20 | users · erp-permissions/employees/organization/audit · audit · erp-environment | — |
| WS16 التشغيل وخدمات المنصّة | SYS19+SYS20 | settings · erp-events | platform-ops (hub قراءة /ops/metrics) |

الغير مصنّف → «أدوات أخرى» (مثل zayrovi-highlights إن لم يُدرج). **16 مساحة + الردم — `SYSTEM_WORKSPACE_COUNT=16` مثبّت باختبار.**

## 3. التنفيذ الطبقي (منفّذ)

1. **سجل ERP:** 6 وحدات تنظيمية جديدة `control · logistics-hub · merchant-ops · ads-ops · intelligence-hub · platform-ops` بحالة active و`basePermission` من الموجود (dashboard:read · commerce:read · settings:read · ai:read) — بلا صلاحية جديدة وبلا جدول.
2. **سجل الموارد:** 6 descriptors `surface: custom` بأقسام `control/logistics/merchant-ops/ads-ops/intelligence/platform-ops`، `api.kind='none'` (لا prefix مُخترع)، icons من EditorialIcon الموجودة، groups من ORDER_ORDER القائمة.
3. **عميل:** `workspaces.ts` = خريطة v0.1 حرفياً + `TEAM_BY_WORKSPACE` + قواميس fr/ar؛ `OfficeIcon` رموز المساحات؛ `SystemsSixteen.tsx` = 6 صفحات قراءة/حدود تستهلك endpoints قائمة (`/orders?status=…&pageSize=1` · `/assistant-support` · `/arrival-ingestion/arrivals` · `/ops/metrics`) وتُعلن الحدود (D01/D07/D08) وتفتح شاشات المالكين بالتنقّل؛ ربط في `AdminApp.renderSection` و`BackOfficeShell`.
4. **اختبارات:** عدّاد التنقّل المجمد 56→62 بوعي + إعادة كتابة `admin-unified-workspaces.test.ts` على عقد v0.1 (16 مساحة، الردم، الفرق المتصلة، التسميات) + `admin-sixteen-systems.test.ts` (الوحدات، الdescriptors، الصلاحيات، و sincerité: لا POST/PUT/form في صفحات الحدود، الذكر الصريح لD07/D08/IS01/IS07/IS14/IS16).

## 4. ما لا يفعله هذا التنفيذ (حدود صادقة)

- لا بنك/ledger ولا تسوية مالية جديدة؛ إجراءات المال تبقى في شاشات مالكيها (WS03 قراءة + روابط).
- لا merchant tenancy/KYB/عمولات ولا Ads حسابات/ميزانيات — WS12/WS13 إعلان حدود وقرارات مفتوحة فقط.
- لا ZPIC/ZDRE — موثّق/مخطط وغير موجود، معلنان كما هما.
- لا clean URLs ولا rename تقني ولا migration ولا outbox — كلها قرارات مستقلة لاحقة (Q04/Q05).
- الوحدات الست الجديدة وحدات تنظيم عرض/تنقّل (registry) وليست خدمات؛ مالك الحقيقة يبقى كما هو.

## 5. بوابة القبول

- `vitest`: admin-unified-workspaces · admin-sixteen-systems · back-office-foundation (لجميع الأدوار) — خضراء.
- typecheck الجذر + client — نظيف.
- 0 ملف schema/هجرة متغيّر؛ فرق `git diff --stat` يقتصر على السجلات/العميل/الاختبارات/الخطة.
