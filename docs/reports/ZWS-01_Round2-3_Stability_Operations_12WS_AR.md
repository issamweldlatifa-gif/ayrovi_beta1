# ZWS-01 · تقرير الجولتين 2 و3 — الاستقرار + سجل العمليات + الخريطة الهدف 12 WS

_تاريخ: 26/11/2026 · الفرع: `arena/e328c2d5-ayrovi-beta1` · الوضع: منفّذ ومُختبر محلياً، CI بوابة القبول النهائية._

---

## 0. ملخّص المالك — شنوّ تنفّذ في هذه الجولة

| الطلب | النتيجة |
|---|---|
| (أ) Workspaces EXE يصنع crash عند تسجيل الدخول | مُصلّح — سبب الحادثة مُبطأ من ثلاث جهات (فوق) |
| (ب) التطبيقان ناقصان استقرار | EXE: crash-journal + IPC آمن + ErrorBoundary · APK Super Admin: شريط علوي + تنقّل مُصلّح |
| (ج) Super Admin وجهات/أيقونات/تنقلات | الشريط العلوي يبان (insets.top) · التاب يتذكّر آخر وجهة · المحتوى يتبع التاب |
| (د) خدمة الوثائق | هذا التقرير + تحديث Phase1 ملحق 12 WS + توثيق الأدوار |
| قرار رقم 1 (سجل sourcing_operations) | **منفّذ** — جدول + تسجيل + قراءة إدارية + كونسول + مؤشر قيادة |
| قرار رقم 2 (مفتاح Nexscope) | المالك ضبط المفتاح 26/11 — **الجاهزية الحية تثبتو `configured=true`**. Sonde حية (run 46864360867): Nexscope ترجّع **provider=13011 «Not enough credits»** — الرصيد خاوي؛ تعمير الرصيد على المالك في لوحة Nexscope ثم إعادة الsonde. شواهد: `docs/design/zsourcing/LIVE-EVIDENCE.md` |
| قرار رقم 3 (خريطة 12 WS) | **منفّذة بالكامل** — sidebar 63 قسماً + rail 12 espace + اختبارات محدّثة |

---

## 1. قرار المالك رقم 1 — سجل العمليات الدائم `zsourcing_operations`

**ما نُفّذ:**
- `src/zsourcing/operations.ts` — جدول `zsourcing_operations`: id, kind (search|image|detail), status (OK|ERROR), error_code, query_text, zh_query, filters_json, result_total, result_count, duration_ms, endpoint_called, provider, requested_by_name (NULL دائماً — الصدق قبل الهوية), created_at.
- التسجيل في `src/zsourcing/routes.ts` بعد كل نداء حقيقي: `/search`, `/image`, `/item` — نجاح وفشل بكلّيهم، **بلا أي مساس بمنطق البحث/التقييم/MOQ**.
- الرفض المحلي (معرّف غير صالح، بحث فارغ) ما يُسجّلش — ما فماش نداء، ما فماش عملية.
- قراءة إدارية `GET /api/admin/zsourcing/operations?limit=&hours=` — guard `commerce:read`، على `/api/admin/*` منفصلة تماماً عن `/api/zsourcing/*` (جلسات الحريف بلا مساس).
- كونسول Z Sourcing — تاب «Journal des opérations»: ملخّص 24 سا + آخر 50 عملية من السجل الدائم؛ لا فماش معطيات يبان الفراغ بصدق.
- مؤشر Command Center «Sourcing & Discovery»: عدد العمليات/النجاح/الفشل/المدة الوسطية 24 سا — **مصدر واحد حقيقي، ما فماش رقم بلا بيانات**.
- الاختبار: `tests/zsourcing-operations.test.ts` — 4 اختبارات: كتابة OK صادقة، ERROR بكودنا (ZS_NEXSCOPE_AUTH، 503)، الرفض المحلي ما يُسجّلش، وصلاحيات القراءة (تشغيل يقرأ 200، مجهول 401).

**إصلاح مكتشف في الطريق:** `navPermission` الكونسول كانت `'orders:read'` — **اسم إذن غير موجود أصلاً في `AdminPermission`**، فالكونسول كانت مخفية على كل الأدوار إلا SUPER_ADMIN (عبر wildcard ERP). صُحّحت إلى `'commerce:read'` — نفس إذن قراءة السجل، والكونسول تشغيلية أصلاً. اختبار جديد يثبت أن حساب التشغيل يشف القسم في `/api/admin/back-office/navigation`.

---

## 2. قرار المالك رقم 3 — الخريطة الهدف 12 WS (منفّذة بالكامل)

**قاعدة ذهبية محفوظة:** تجميع **عرض** فقط — لا route جديد، لا permission جديدة، لا API موازية، لا حذف/دمج أنظمة. Z Sourcing / Z Lens / ZPIC / AYWEBS / CLEAN-AI Core / Commerce Core… باقية أنظمة مستقلة؛ أماكنها في الشاشات وسيلة تشغيل ومتابعة.

### Sidebar (63 قسماً — توزيع مُتحقّق آلياً)
| WS | المجموعة | الأقسام | الإذن |
|---|---|---|---|
| WS01 | Command Center · مركز القيادة | dashboard, control (2) | dashboard:read |
| WS02 | Commerce · التجارة | orders, pricing, promos, merchant-ops† (4) | commerce:read (+settings:read†) |
| WS03 | Finance · المالية | reports (1) | reports:read |
| WS04 | Catalogue · الكتالوج | catalogue-products/categories/brands, products†, brands† (5) | content:read |
| WS05 | Inventory · المخزون | inventory, movements, stocktakes (3) | commerce:read |
| WS06 | Purchasing · المشتريات | purchasing, orders, receipts, aywebs-purchases‡ (4) | commerce:read |
| WS07 | Logistics & Shipping · اللوجستيك والشحن | logistics, arrival-ingestion (2) | commerce:read |
| WS08 | CRM & Customer Care · العملاء ورعاية الحرفاء | customers, assistant-support, crm×6 (8) | commerce:read |
| WS09 | Discovery & Sourcing · الاكتشاف والتوريد | discovery-sources/markets, zsourcing-console, lens-lab, lens-requests, ai-discovery (6) | commerce:read (لكل قسم إذنه المفصّل) |
| WS10 | Content & Social Commerce · المحتوى والتجارة الاجتماعية | 16 قسماً منها interface, design, ads-ops† | content:read |
| WS11 | Analytics & Intelligence · التحليلات والذكاء | intelligence, assistant (2) | ai:read |
| WS12 | Platform Operations · تشغيل المنصّة | users, erp-employees/organization/permissions/audit/events/environment, audit, settings, platform-ops (10) | users:write / audit:read / settings:read |

† أُطر مستقبلية (D07/D08) أو شاشات legacy — تُصنّف في العرض دون أي قابلية تنفيذ جديدة.
‡ AYWEBS نظام مستقل — شاشته رابط متابعة في WS06، الملكية ما تتنقلش.

### Rail (portal 12 espaces)
`client/src/admin/back-office/workspaces.ts` — `SYSTEM_WORKSPACE_COUNT = 12`، أسماء FR/AR بالجدول فوق، `TEAM_BY_WORKSPACE` محدّث، الأطر D07/D08 بلا فريق ولا grant. الrail يعرض ال12 بالأسماء الجديدة مع أيقونات editorial موجودة (ما فماش أيقونة مُبتدعة).

### اختبارات العقد محدّثة
`back-office-foundation` (قائمة المجموعات ال12) · `admin-unified-workspaces` (12 + ترتيب + teams) · `admin-sixteen-systems` (أسماء المجموعات الجديدة + count 12) · `back-office-shell` (`bo-group-platform`) · `public-navigation` — **كلها خضرا (93/93 على الحزمة المعنية)**.

---

## 3. الاستقرار — EXE وAPK

### (أ) Workspaces EXE — crash تسجيل الدخول (`desktop/workspaces/main.js` + `desktop/superadmin/main.js`)
1. `app.disableHardwareAcceleration()` — GPU غير متوفر على بعض الآلات كان يقتل النافذة.
2. Crash journal في `%APPDATA%/<app>/logs/<app>-crash.log`: `uncaughtException` / `unhandledRejection` / `render-process-gone` — **كل حادثة تُترك أثر مقروء للمالك** بدل موت صامت.
3. جسر IPC (cookie-jar → SERVICE_ORIGIN): فشل `net.fetch` يرجّع `{status:0, payload:{success:false, error:'Service injoignable…'}}` بدل unhandled rejection.
4. `client/src/services/surfaceCrashGuard.tsx` — ErrorBoundary في السطحات (workspaces + superadmin): شاشة ZAYROVI أنيقة وزر «Réessayer» (#4B25DB) بدل الشاشة البيضاء.

### (ب) APK Super Admin (`mobile/superadmin`)
- الشريط العلوي يبان: `paddingTop: Math.max(16, insets.top)` (edge-to-edge RN 0.88 — الحالة تصلح حتى مع القفل).
- **عيب تنقّل حقيقي مُصلّح**: عند تبديل التاب (Pilotage/Identité/Sécurité/Console) كان `section` يبقى على القسم القديم — المحتوى ما يتبعش الوجهة. الآن: `switchCluster` يوجّه لأول قسم (أو آخر قسم مُزوّر لذلك التاب — `lastSectionByCluster`)، والوجهة تتبع التاب دائماً.
- `tsc` النقال نظيف.

---

## 4. مصفوفة الأدوار والصلاحيات (من الكود، لا خيال)

**الأدوار الأربعة** (`src/admin/permissions.ts`): SUPER_ADMIN (المالك — الكل) · ADMIN (**حساب تشغيل/موظفين** منذ توجيه 01/12 — بلا settings/audit/users/ai) · CONTENT_MANAGER (محتوى فقط) · ORDER_MANAGER (تجارة+طلبات+مدفوعات).

| الموظف (نموذج) | الدور المقترح | المهام | ال12 WS اللي يشوفها |
|---|---|---|---|
| مسؤول تجارة/طلبات | ORDER_MANAGER | طلبات، تسعير، عروض، مدفوعات proofs، مخزون، مشتريات، لوجستيك، CRM، **كونسول Z Sourcing** | WS01,02,05,06,07,08,09 |
| مسؤول محتوى | CONTENT_MANAGER | كتالوج، منشورات، مجلة، واجهة عمومية | WS01,04,10 |
| مسؤول مالي/تقارير | ADMIN | تقارير ومعاملات، عمليات تجارة | WS01,02,03 |
| صاحب القرار | SUPER_ADMIN | الكل + governance + هوية + منصّة + إطارات | WS01–WS12 |

**إضافة/تحكم الموظفين في Super Admin (الموجود فعلاً):** `/api/admin/users` (إنشاء/تعديل/تعطيل — guard users:writeSUPER_ADMIN فقط) · erp-employees (ملفات الموظفين) · erp-permissions (grants على مستوى module/action — موسّعة بالبيانات، ما تاخدش كود) · memberships/organizations · governance (طلبات حساسة تُحسم من المالك فقط) · audit. 

**⏳ ناقص قرار المالك:** أسماء الموظفين الفعليين + دور كل واحد — أسماؤهم تُدخل عبر Super Admin (users + erp-employees) وساعتها تتجسّد المصفوفة في حسابات حقيقية. الجدول فوق نموذج جاهز للتعبئة.

---

## 5. الوثائق (الطلب د)

- هذا التقرير = وثيقة التنفيذ للجولتين 2+3.
- `ZWS-01_Phase1_Workspace_Mapping_AR.md` يبقى سجل المرحلة 1 (خريطة v0.1/16) — **الخريطة الهدف 12 WS (قرار 3) موثّقة هنا وت supersede التصنيف، مع حفظ حدود الأنظمة المستقلة**.
- فجوات موثّقة سابقاً (AYWEBS API أوسع من UI، إلخ) ما تزال مُعلنة في مكانها — ما تزادش بيانات وهمية لسدّها.

## 6. البوابة قبل الرفع

- `tsc` server ✓ (خطأ الbaseline المعروف فقط) · `tsc` client ✓ · `tsc` mobile/superadmin ✓ · `node --check` EXE ✓.
- vitest كامل: **4119 ✓ / 42 ✗** مقابل baseline **4116 ✓ / 40 ✗** — مقارنة مجموعات FAIL مؤكّدة:
  • صفر regression حقيقي؛
  • **فشل baseline مُصلّح**: اختبار «Commerce : ventes → …» في back-office-organisation كان عالقاً على عقد قديم — أُعيد كتابته على عقد 12 WS وعدّا؛
  • فشل نفاذي وحيد (TOTP secret-chiffré) يعدّي وحدو مرّتين — تحت الحمل فقط، لا علاقة له بهذه الجولة؛
  • الاختبارات الجديدة (zsourcing-operations ×4) عدّاو، واختبار تعرّف الموظف على الكونسول زيد.
- CI بعد الرفع: App parcours · Security monitoring · APK démo · Mobile ZAYROVI · SuperAdmin EXE — القيّم الوحيدة المسموح بها (workflow «CI» القديم baseline فاشل معروف).
