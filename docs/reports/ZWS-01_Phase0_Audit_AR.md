# ZWS-01 — Phase 0 : Discovery & Audit (تقرير تدقيق شامل)

**المشروع:** ZAYROVI — ZAYROVI Workspace (Management)
**التاريخ:** 26/11/2026 · **الفرع:** `arena/e328c2d5-ayrovi-beta1`
**القاعدة الذهبية المطبّقة:** الوثائق لا تعوّض التحقق من التطبيق الفعلي — كل بند هنا مثبّت بالكود أو بالاختبار، وما لم يُتحقق يُقال عليه «غير متحقق» صراحة.

---

## 0. المنهجية والأدلة

| المصدر | المسار | ما أُخذ منه |
|---|---|---|
| أمر التصميم والتنفيذ v1.0 | `docs/architecture/ZAYROVI_Admin_Management_Design_and_Execution_Command_v1.0.html` | النطاق، §15 الممنوعات، §16 صيغة التقارير، D-01…D-12 |
| Master Plan v1.1 (منقّح) | `docs/architecture/ZAYROVI_Administration_Ecosystem_Architecture_Implementation_Master_Plan_v1.1.html` | حدود الملكية Management/Admin، IAM، خطة الانتقال |
| الجرد الشامل v1.0 | `docs/audits/ZAYROVI_Admin_Management_Comprehensive_Audit_v1.0.html` | تصنيف الموديولات: مؤكد مقابل توصيات |
| Experience Dossier v1 | `docs/refs/Experience-Dossier-v1/` (DECISIONS-DIGEST-AR.md) | D01–D12 — كلها بانتظار قرار المالك، لا شيء منها منفّذ |
| خريطة الأنظمة v0.1 | `docs/refs/ZAYROVI-Systems-Admin-Map-v0.1/registers/` (01–05) | 6 مجموعات معلنة، 16 WS مقترح، حدود SYS01–SYS24 |
| **الكود الفعلي** | `src/back-office/resources.ts` · `src/back-office/navigation.ts` · `client/src/admin/*` · `src/zsourcing/*` · `src/sbase/*` | الـ62 قسم، الnav المشتقة، محركات الأنظمة |
| الاختبارات | `tests/back-office-foundation.test.ts` (32 ✓) · `tests/zsourcing.test.ts` · `tests/sbase*.test.ts` · `tests/zayrovi.test.ts` | العقود المجمدة، RBAC |

---

## 1. الجرد الفعلي — ما هو موجود في الكود اليوم (مؤكّد)

### 1.1 البنية
- التطبيق: `/admin` — coquille `BackOfficeShell` + nav **مشتقة من السيرفر** (`GET /api/admin/back-office/navigation`) من سجل واحد `resources.ts`. العميل لا يحمل أي قائمة nav مكتوبة (مجمدة بالاختبار).
- **62 قسم في 7 مجموعات** (قبل ZWS-01): Vue générale (2) · Contenu (16) · Catalogue (5) · Commerce (18) · CRM (6) · ERP (7) · Système (8).
- 4 domains (ERP/COMMERCE/CRM/CONTENT) · ميكانيزم صلاحيات مزدوج: legacy `hasPermission` + ERP `can()` — `explicit DENY` يتغلب على ALLOW (مجمد في `tests/zayrovi.test.ts`).
- 10 surfaces «framework» (المحرك العام: جدول/حقول/أذون/audit تلقائي) + بقية custom components.

### 1.2 الأنظمة المستقلة — الحقيقة التشغيلية

| النظام | الخادم | الواجهة اليوم | الحكم |
|---|---|---|---|
| **Z Sourcing (Nexscope)** | `src/zsourcing/` كامل: `/api/zsourcing/search` + `/image` + `/item` + MCP، ترجمة zh، fx من `pricing_config`، rate-limit 30/10min، بلا مفتاح ⇒ 503 صادق | **لا وجود لها في العميل إطلاقاً** (grep صفر) | **أكبر فجوة** — محرك حي بلا يد تشغيل |
| **S BASE القديم (Apify)** | `src/sbase/`: `/api/sbase/{health,sources,search,item,image}` + budget guard + تكاليف موثقة | لا وجود لها في العميل | معطّل بأمر المالك 28/11 (`SBASE_APIFY_ENABLED` رجوع طارئ) — الاختبار المؤطر يفشل في بيئة الCI بغياب env (معروف مسبقاً، ليس ريجريسيون) |
| **Z Lens** | `src/zayrovix/` + عدادات مستقلة (detect/daily) | `lens-lab` (settings:write) · `lens-requests` · `lens-section` | حاضر؛ الفصل عن Sourcing سليم |
| **ZPIC / ZDRE** | موثّقان كـ SYS21/SYS22 **مخططان** (`erp-core/modules.ts:85` يقولها حرفياً) | `intelligence` (IS14 مظلة) | لا يُبنى بلا أمر — الواجهة تقول «مخطط» بصدق |
| **AYWEBS** | كامل (queue، capture health) | `aywebs-purchases` | حاضر |
| **CLEAN/AI Core** | assistant + معرفة + اقتراحات | `assistant` · `assistant-support` · `ai-discovery` | حاضر |
| **Commerce Core** | orders/pricing/promos/customers/finance | كامل في Commerce | حاضر |
| **Purchasing** | suppliers/orders/receipts (SYS06 — مفصول عن طلب البيع) | 3 أقسام | حاضر |

### 1.3 Z Sourcing — مطابقة النطاق المطلوب (A–E) مع الكود الفعلي

| النطاق المطلوب | في الخادم (مؤكد) | في الواجهة | القرار |
|---|---|---|---|
| A. Product Search | `POST /search`: كلمات + zhQuery صريحة (≤50، بلا AI — قرار 28/11) + pageIndex/pageSize/sortField/priceStartCny/priceEndCny/**moqStart/moqEnd**/saleCountMin | ❌ | **منفّذ في ZWS-01** (كونسول) |
| B. Supplier Discovery | `supplier` (اسم/موقع/notation) في البحث والتفصيل، `shopUrl`، `levelName`/`tradeScore` | ❌ | **منفّذ** (عمود فوراد + تفصيل + مقارنة) |
| C. Wholesale Intelligence | `quantityBegin` (MOQ)، `moq`، **`tiers[]`** (min/max/price) في التفصيل، `unit`، `consignPrice`، fx خام | ❌ | **منفّذ** (عمود MOQ + جدول paliers + ≈TND قراءة وليست تسعيراً) |
| D. Results & Selection | `total` موثّق من المزوّد، `pageInfo.hasMore` صادق، `raw` كامل | ❌ | **منفّذ** (صفحات صادقة + تصفية بالفلاتر الموثقة + مقارنة ≤6 + حفظ المصدر offerId/productUrl/shopUrl) |
| E. Sourcing Operations | `durationMs`، `endpointCalled`، أكواد ZS_*، 503 صادق، rate-limit، fx.source | ❌ | **منفّذ كسجل جلسة** — السجل المركزي الدائم يتطلب جدول جديد ⇒ **قرار مالك معلّق** (§15: لا schema بلا اعتماد منفصل) |

**قواعد الملكية — محفوظة:** لا دمج مع Purchasing (مجلدات وroutes منفصلة) · لا دمج مع Z Lens (عدادات ومسارات مستقلة) · المحرك لم ينتقل · لا إعادة بناء داخلي · **منطق البحث/MOQ لم يُمسّ** (صفر تعديل في `src/zsourcing/*`) · لا وظيفة S BASE ضائعة (كل الroutes القديمة موجودة خلف العَلَم).

---

## 2. النواقص والتكرارات والتعارضات (كما وجدتها في الكود)

### 2.1 تكرارات (لا تُحل بحذف — تُحل بأمر)
1. `products`/`brands` (Contenu، محرك عام قديم) مقابل `catalogue-products`/`catalogue-brands` (SYS02) — ازدواج شاشات المنتج، القديمة فقط للتوافق. **لا حذف** (قيد 10) — تُعلّم «legacy» وتفصل في WS04.
2. `audit` (legacy `/audit-logs`) مقابل `erp-audit` (سجل ERP) — مصدران حقيقيان مختلفان، تُوضع جنباً إلى جنب في WS12/WS15 بأسماء واضحة.
3. `reports` (Finance) و`finance` (FinanceWorkspace) — نفس العائلة، تبقى مجمعة في WS03.
4. `interface`+`design`+`settings` كلها تستهلك `/settings` بصلاحيات مختلفة — تجميع WS12 مع الحفاظ على الفصل الصلاحي.

### 2.2 نواقص مؤكدة
- **كونسول Z Sourcing** — كانت مفقودة كلياً ⇒ عولجت في ZWS-01 (شاشة + سجل جلسة).
- **Command Center**: DashboardPage موجود لكنه «بشاشة العميل»؛ مؤشرات Sourcing & Discovery (بند 6 من الأمر) **بلا مصدر خادمي** (لا يوجد سجل عمليات sourcing) — لا تُعرض أرقام وهمية؛ تتطلب جدول telemetry (قرار معلّق).
- مؤشرات Purchasing/Logistics في القيادة: مصادرها موجودة (`/purchasing/orders` حالة، `/orders` shipment) — قابلة للتنفيذ بلا schema جديد (مرحلة قادمة).
- بحث/تصفية: GlobalSearch موجود في الشل — تكفي توسعات لاحقة.

### 2.3 مخاطر
- أي إعادة تجميع nav = جماجم الاختبارات المجمدة — عولج بتحديث مسمّى (كل قسم جديد يُكتب بالاسم في الاختبار، قاعدة السجل).
- `kind: 'generic'` في descriptors يفحص أن prefix موجود في `src/admin/routes.ts` — كونسول Z Sourcing معلنة `kind: 'none'` لأنها تستهلك نظاماً مستقلاً خارج `/api/admin` (قرار معماري موثق في السجل نفسه).
- RTL: الشل يدعم OfficeLocale (fr/ar)؛ الصفحة الجديدة كتبت بالفرنسية + ملاحظات عربية على نمط الصفحات المجاورة — التوطين الكامل D12 معلّق على المالك.

---

## 3. المؤكد مقابل غير المتحقق

**مؤكّد بالاختبار/الكود:** 62 قسم + كونسول Z Sourcing (السجل 32/32 ✓) · عقود zsourcing (122/122 ✓ مجموعها مع sbase/zayrovi) · nav مشتقة بلا قوائم عميل · RBAC DENY يتغلب ALLOW · محرك Z Sourcing لم يُمسّ (git diff صفر على `src/zsourcing/`).

**غير متحقق / معلّق على المالك (سجل موحّد):**
1. **جدول telemetry لعمليات Sourcing** (سجل مركزي دائم + مؤشرات القيادة للبحث/الأخطاء) — schema جديد ⇒ اعتماد منفصل.
2. **مفتاح Nexscope في env** — الكونسول تعرض 503 صادق حتى يضبطه المالك (السلوك مجرب بالاختبارات).
3. D05 (عربون/شراء)، D07 (Merchant)، D08 (Ads)، D12 (توطين كامل) — كما هي في الDossier، لم تُفتح.
4. إعادة التجميع الكاملة إلى 12 WS (انظر Phase 1) — الجدول جاهز؛ التنفيذ الكامل للnav على مراحل بعد اعتماد الجدول (تم إنشاء مجموعتا «Découverte & Sourcing» فقط).

---

*المرحلة التالية: `ZWS-01_Phase1_Workspace_Mapping_AR.md` — جدول المطابقة الكامل 62 قسم ⇒ 12 مساحة.*
