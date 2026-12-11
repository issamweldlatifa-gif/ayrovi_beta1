# ZAYROVI Unified Commerce–WHS
## Architecture & Integration Master Document v0.3.3

**التاريخ المرجعي:** 11 ديسمبر 2026 (UTC)  
**الحالة:** نسخة تصحيحية v0.3.3 للمراجعة فقط؛ ليست اعتمادًا نهائيًا ولا إذن تنفيذ.  
**نوع العمل:** تصميم وتوثيق فقط — لا تغييرات برمجية أو قواعد بيانات أو إعدادات أو APIs.  
**المشروعان:** ZAYROVI (Commerce/CRM) وZAYROVI WHS (العمليات الفيزيائية)، مشروعان مستقلان ضمن منظومة واحدة.  
**فرع فحص ZAYROVI:** `arena/3b341f2e-ayrovi-beta1`, HEAD `cef7b24bbb63c652ef307f6530512074c193f0b0`.  

> **حدود الأدلة لهذه النسخة:** حقائق ZAYROVI مستندة إلى الشجرة الحالية وWP00-A/مراجعة ZAYROVI v0.2. تمت مراجعة تقرير `WP01_FINAL_CROSS_ARCHITECTURE_REVIEW_v0.3_WHS_AR.md` من Google Drive؛ وهو يحدد مستودع WHS `/home/user/Core-wh`، الفرع `arena/bbd4d267-core-wh` والالتزام `8e21adb3d8f3b2d163bd190a5deff07b10b69894`. أُضيفت مراجع WHS الصريحة التي أوردها التقرير، مع إبقاء نتائج تشغيل Production وبياناته الفعلية غير محسومة. لم يُعثر في مساحة العمل/Google Drive على ملف WP00-B الأصلي أو WP01 WHS proposal منفصل؛ لذا لا تُنسب إليهما تفاصيل غير موجودة. لا يوجد في هذه المراجعة اتصال ببيئة WHS أو قاعدة إنتاج.

---

## 1. الهدف والنطاق

توحيد معمارية التكامل بين Commerce Core في ZAYROVI وWHS، مع إبقاء مصدر الحقيقة واحدًا لكل مجال، وعدم إزالة المسارات أو البيانات الحالية. يحدد هذا المستند:

- **Current State:** ما تثبته شجرة ZAYROVI محليًا، وما ورد كتقرير خارجي دون إعادة تحقق.
- **Target Architecture:** تصميم مقترح، لا يعني أنه منفذ أو متفق عليه مع الطرف الآخر.
- **Decision Register:** القرارات التجارية/التشغيلية التي لا يحسمها هذا التصميم دون تفويض.
- **Change Log:** ما عُدّل مقارنة بـUnified Master v0.2.

**خارج النطاق:** تعديل كود/DB، إنشاء APIs أو migrations، تفعيل/تعطيل/حذف مسار، إطلاق اتصال WHS، أو اختيار قرار تجاري معلّق. لا يجري هذا المستند مراجعة قانونية لملكية البضائع.

## 2. التصنيف وقاعدة قبول الدليل

- **FACT:** حقيقة محددة في مصدر محلي أو تقرير مسمى. يذكر كل ادعاء المشروع والملف/السطور أو مرجع التقرير.
- **ERROR:** عبارة تخالف الدليل المتاح أو تخلط بين حالات مختلفة.
- **RISK:** احتمال ضرر/تعارض يحتاج تخفيفًا واختبارًا؛ ليس بالضرورة عيبًا مثبتًا.
- **RECOMMENDATION:** تصميم/إجراء مقترح غير معتمد ما لم يُذكر صراحة قرار مالك.
- **DECISION REQUIRED:** اختيار لا يملكه هذا المستند.

حالة التكامل تُسجل لكل جانب على حدة:

- **PRESENT BUT NOT VERIFIED:** يوجد caller أو receiver في مصدر واحد، لكن وجود الطرف المقابل أو توافقه/تشغيله غير مثبت.
- **PRESENT ON BOTH CODEBASES / STAGING NOT VERIFIED:** يوجد caller وreceiver في مستودعي الطرفين عند المراجعة، لكن اختبار staging المشترك غير موثق.
- **MISSING IN WHS SOURCE:** لم يوجد receiver/endpoint في مستودع WHS عند الالتزام المحدد في مراجعة WHS؛ لا يستنتج منه وحده وضع أي نشر آخر.
- **PROPOSED:** تصميم مستقبلي غير منفذ وغير معتمد.

يُسجل caller في ZAYROVI وreceiver في WHS في عمودين منفصلين. لا تستخدم هذه النسخة **نشط ومتحقق** لأي تكامل. وجود caller/receiver أو اختبار محلي لا يثبت تشغيل Production؛ يلزم دليل Staging مشترك ومؤرخ لكل طرف.

## 3. قواعد الحوكمة المعمارية

1. ZAYROVI وWHS مستودعان/مشروعان مستقلان. استقلال التطوير لا يسمح بتكرار مجالات الملكية.
2. CRM/ZAYROVI هو الوسيط الوحيد بين Customer App وWHS. لا اتصال مباشر من تطبيق الحريف إلى WHS ولا secret في تطبيق الحريف.
3. ZAYROVI يملك الحقيقة التجارية: Customer/Account حسب نموذج الهوية المعتمد، Catalogue/Product/Variant/SKU التجاري، Cart، Order/Order Items، الأسعار والخصومات والعملة، العربون والدفع والrefund، الموردين والشراء من المورد، وأهلية التنفيذ التجارية.
4. WHS يملك الحقيقة التشغيلية الفيزيائية: on-hand المادي، التخصيص الفيزيائي، مواقع التخزين، القطع/lots/serials، الاستلام والتخزين والانتقاء والتغليف والإرسال والنقل بين المستودعات.
5. **Custody ليست Ownership:** موقع البضاعة عند WHS لا ينقل ملكيتها. وامتلاك ZAYROVI للكتالوج لا يثبت أن كل قطعة في WHS ملك ZAYROVI.
6. ZAYROVI لا يبني physical inventory أو pick/pack/warehouse engine موازيًا. يمكنه تخزين مراجع التكامل، event journal، وحالات projection للعرض/التدقيق فقط.
7. لا يُحذف أو يستبدل مسار قديم لمجرد تشابه الاسم. أي تقاعد لاحق يحتاج استخدامًا مثبتًا، بديلًا، خطة ترحيل/تراجع، واعتمادًا مستقلًا.
8. هذا المستند لا يعتمد API أو flow دون اعتماد مشترك صريح واختبارات قبول.

## 4. Current State — جهة ZAYROVI

### 4.1 Commerce Core والطلبات

**FACT —** مسار checkout القياسي يكتب الطلب في `orders` والعناصر في `order_items`، ويُنشئ payment/delivery؛ عند الإنشاء تكون الحالة `AWAITING_DEPOSIT` والدفع `PENDING`. `orders.source` يأخذ `MIXED` عند تعدد المتاجر، ولذلك فهو provenance للقناة لا execution class. المرجع: `src/db/database.ts:3783-3835`، خاصة `3783-3787` و`3800-3826`.

**FACT —** عند إدخال proof للتحويل ينتقل الدفع إلى `PENDING_VERIFICATION` والطلب إلى `AWAITING_PAYMENT_VERIFICATION`، ولا يصبح مدفوعًا إلا بعد الاعتماد. المرجع: `src/db/database.ts:4194-4206,4223-4235`.

**FACT — AYWEBS الحالي مستقل جزئيًا:** يوجد `ayweb_orders`, `ayweb_order_items`, `ayweb_payments` في `src/aywebs/schema.ts:232-313`، وإنشاء order مباشرة في `src/aywebs/orders.ts:165-195`. يوجد bridge ينقل أسطر سلة AYWEBS إلى سلة ZAYROVI (`src/aywebs/zayroviBridge.ts:11-27,65-132`)، لكنه لا يثبت أن كل checkout الحالي يمر به. وظائف warehouse/shipping في AYWEBS ترجع `NOT_IMPLEMENTED` في `src/aywebs/routes.ts:1407-1424`، والأعلام `warehouseEnabled` و`shippingEnabled` افتراضيًا false في `src/aywebs/context.ts:59-67`.

**ERROR —** القول إن «كل القنوات حاليًا تستخدم Order/Payment واحدًا» غير صحيح وصفًا للحالة الحالية. توحيد Commerce Core قاعدة مستهدفة؛ كتابات AYWEBS المستقلة لا تُزال في v0.3 ولا تُعتبر migrated.

### 4.2 مخزون ZAYROVI المحلي

**FACT —** `inspectCatalogueSale` يقرأ `inventory_stock_items`; `reserveCatalogueSale` يخصم كمية محلية داخل transaction إنشاء order؛ و`releaseCatalogueReservations` يضيفها عند إلغاء الطلب. المرجع: `src/catalogue/localSale.ts:12-77,80-126,128-153`، واستدعاء الحجز `src/db/database.ts:3814-3816`.

**FACT —** قواعد انتقال order تسمح حاليًا بالإلغاء من `SHIPPED`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`، وعند `CANCELLED` يستدعى تحرير الحجوزات المحلية: `src/admin/routes.ts:2058-2082`.

**RISK —** هذا الحجز المحلي يسبق تأكيد العربون، وتحريره بعد مرحلة مادية متقدمة قد يعيد إظهار كمية محلية للبيع إذا كانت القطعة قد خرجت فعلًا. يلزم تقييم دورة الحجز/البيع والإلغاء القائمة قبل توجيه أي SKU إلى WHS. هذه ملاحظة مخاطرة لا تعديل لسلوك قائم في هذه الوثيقة.

**حدود الملكية:** `inventory_stock_items` دفتر ZAYROVI محلي، لا مرآة لـWHS ولا مصدر on-hand في WHS. لا تُجمع كمياته مع availability WHS.

### 4.3 Catalogue وSKU

**FACT —** يوجد `catalogue_variants.id` و`sku` وفهرس SKU فريد محليًا لا يراعي حالة الأحرف: `src/catalogue/bootstrap.ts:47-62`. وجود الفهرس لا يثبت مزامنة SKU إلى WHS أو تفرده عالميًا بين مالكين مختلفين.

**FACT —** بطاقة Commerce Cycle تُنشأ من order، وتختار كل `order_items`، وتكتب `sku_id` فارغًا لكل purchase-card line: `src/commerce-cycle/cards.ts:54-95`. كما يوجد unique index على بطاقة واحدة لكل `order_id`: `src/commerce-cycle/bootstrap.ts:73-75`.

**ERROR —** Commerce Cycle لا يطبق حاليًا line-level execution classification ولا يفلتر أسطر المخزون عن التوريد. لذلك لا يصح عرض sender الحالي كمسار Hybrid جاهز أو كأمر Fulfillment لمنتجات المخزون.

### 4.4 التكاملات الموجودة في ZAYROVI

**FACT — Purchase Card caller:** `src/commerce-cycle/whsDispatch.ts:20,34-90,92-169` يبني payload ويستدعي `{whs}/api/v1/integrations/purchase-cards` بمفتاح API و`Idempotency-Key=card_<id>`؛ يسجل محاولة/HTTP status، timeout 10s، ويضع `SENT` عند `response.ok`. هذا دليل caller فقط. `SENT` تعني نجاح HTTP من وجهة نظر هذا الكود، لا إكمال استقبال/انتقاء في WHS.

**FACT — Arrival callers:** `src/arrival-ingestion/warehouseDispatchService.ts:21,79-82,173-180+` يستدعي `/api/v1/integrations/arrivals/customer-cards`؛ و`src/arrival-ingestion/shipmentDispatchService.ts:21,118-160` يستدعي `/api/v1/integrations/arrivals/shipments`. تركيبهما الإداري في `src/admin/routes.ts:586`، وعمليات الإرسال في `src/arrival-ingestion/routes.ts:216-240,275-290`. ملفات الاختبار تستخدم خادمًا محاكى: `tests/arrival-warehouse-dispatch.test.ts`, `tests/shipment-dispatch.test.ts`.

**FACT — inbound receiver محلي في ZAYROVI:** يركب `src/server.ts:640-641` `POST /api/v1/integrations/whs/events`. التحقق من HMAC على الجسم الخام ودليل event dedupe في `src/commerce-cycle/inbound.ts:41-55,71-119`; قائمة الأنواع الحالية في `src/commerce-cycle/types.ts:80-89`. تختبر `tests/commerce-cycle.test.ts:216-275` التوقيع/replay والاستقبال الجزئي، لا الاتصال بخدمة WHS إنتاجية.

**RISK —** inbound الحالي يبحث عن الطرد برقم tracking فقط ولا يضم carrier في query (`src/commerce-cycle/inbound.ts:123-127`). الحدث duplicate يعيد 409 (`112-119`)، والفشل يسجل `FAILED` ويرجع 500 (`191-195`). لا يثبت المستودع وجود worker لإعادة معالجة FAILED أو ترتيب حسب `occurred_at`/sequence. كما يخزن payload بحد أقصى 20,000 حرف في مواضع الإدخال `src/commerce-cycle/inbound.ts:87-90,112-116`; يجب أن يطابق عقد payload هذا الحد أو يضمن تخزينًا durable كاملًا.

### 4.5 حقائق WHS من المراجعة المشتركة — مع حدّها الزمني

**FACT — مصدر المراجعة:** `WP01_FINAL_CROSS_ARCHITECTURE_REVIEW_v0.3_WHS_AR.md`، المراجعة READ ONLY بتاريخ 2026-12-11، تحدد WHS repo/branch/commit: `/home/user/Core-wh`, `arena/bbd4d267-core-wh`, `8e21adb3d8f3b2d163bd190a5deff07b10b69894`. كل ما يلي هو حقيقة عن مصدر WHS عند هذا الالتزام وفق المراجعة، وليس إثبات نشر/بيانات Production.

- **Shipment Card → ExpectedArrival projection:** وفق نتيجة المراجعة §1 (finding 1)، receiver الـShipment Card يستطيع، إذا لم يجد Arrival مطابقًا، إنشاء `ExpectedArrival` projection بمعرّف `shipment:<shipmentId>`. هذا projection تشغيلي لاستقبال متوقع؛ لا يعيد Customer Arrival Card القديم ولا ينشئ Purchase Card أو Order تجاريًا. المراجعة لا تثبت وحدها أن shipment والبضاعة وصلا فعليًا إلى Production.
- **PhysicalItem وArticleUnit FACT في WHS source:** `PhysicalItem` موجود في `backend/prisma/schema.prisma:957-984`، و`ArticleUnit` موجود في `backend/prisma/schema.prisma:1334-1393`، واستخدام `ArticleUnit` موضح في `fulfillment.controller.ts:77-89` (حسب مسار الملف في تقرير WHS). النموذجان منفصلان ولا توجد بينهما FK مباشرة في schema المراجع. وجود النموذجين في الكود لا يثبت سجلاتهما أو علاقة بيانات فعلية في Production؛ consumer/writer history والربط المستقبلي ما زالا غير محسومين. لا دمج أو حذف في v0.3.3.
- **Catalog mapping في WHS source:** نموذج `Product` فريد بحسب `(store, externalProductCode)` في `backend/prisma/schema.prisma:870-890`؛ لا يوجد Variant model في هذا schema عند المراجعة. `ExpectedArrivalItem.productId` مرجع نصي اختياري وSKU nullable في `:1139-1195`. لذلك لا يوجد دليل على تطابق تلقائي مع `catalogue_variants.id/sku` في ZAYROVI.
- **Inventory ledger claim:** مراجعة WHS §1 (finding 4) تذكر أن receiving/damage/reporting لا يثبت وحده أن القطعة أصبحت Sellable، وأن المصدر المراجع لا يحتوي inventory balance/reservation/transfer ledger مكتملًا. لذلك يملك WHS المجال الفيزيائي معماريًا، لكن لا نصف Availability أو balance تشغيليًا كاملًا كقدرة منفذة مثبتة.
- **Purchase Cards receiver:** نتيجة تقرير WHS لهذه المراجعة تقول إن receiver لمسار `/api/v1/integrations/purchase-cards` غير موجود في WHS source عند commit أعلاه. التصنيف: **MISSING IN WHS SOURCE**. يظل caller في ZAYROVI موجودًا كما في §4.4؛ هذا تعارض عقدي، وليس تكاملًا فعالًا.
- **Warehouse scoping:** `Location.warehouseId` إلزامي في `backend/prisma/schema.prisma:763-803`؛ `Station.warehouseId` و`zoneId` اختياريان في `:2368-2377`؛ و`WarehouseOrder.warehouseId` اختياري في `:893-908`. هذه خصائص schema لا تثبت تطبيق عزل موحدًا في كل APIs/Services.

**حدود WP00:** WP00-A ZAYROVI السابق يبقى مرجعًا للجزء المحلي. ملف WP00-B الأصلي وWP01 WHS proposal لم يُعثَر عليهما كملفين مستقلين في مساحة العمل الحالية/Google Drive عند إعداد v0.3.1. أستخدم مراجعة WHS أعلاه حيث توفر تقريرًا مباشرًا ومراجع code، ولا أرفع ادعاءً لا يسنده ذلك المصدر إلى FACT.

## 5. API / Integration Matrix — فصل Caller عن Receiver

| التكامل/القدرة | ZAYROVI caller أو receiver (الدليل) | WHS receiver أو caller | حالة الاتصال المشتركة |
|---|---|---|---|
| Purchase Cards إلى `/api/v1/integrations/purchase-cards` | Caller موجود في ZAYROVI: `src/commerce-cycle/whsDispatch.ts:20,92-169`; route إدارية في `src/commerce-cycle/routes.ts:176-185`. | receiver غير موجود في WHS source عند commit `8e21adb3d8f3b2d163bd190a5deff07b10b69894` وفق `WP01_FINAL_CROSS_ARCHITECTURE_REVIEW_v0.3_WHS_AR.md`. | الحالة الرسمية: **MISSING IN WHS SOURCE**. توضيح receiver: **RECEIVER PENDING**. لا يوجد دليل على تكامل فعال أو قبول Production؛ لا تحذف caller القديم. |
| Arrival Customer Arrival Cards إلى `/api/v1/integrations/arrivals/customer-cards` | Caller موجود في ZAYROVI: `src/arrival-ingestion/warehouseDispatchService.ts:21,173-180+`; route في `src/arrival-ingestion/routes.ts:216-240`. | receiver غير موجود في WHS source وفق نتيجة cross-review عند commit WHS المذكور في §4.5؛ الإحالة: `WP01_FINAL_CROSS_ARCHITECTURE_REVIEW_v0.3_WHS_AR.md`. | **MISSING IN WHS SOURCE** للـreceiver؛ caller ZAYROVI محفوظ ولا يحذف أو يفعّل لمسارات جديدة. |
| Arrival Shipment Cards إلى `/api/v1/integrations/arrivals/shipments` | Caller موجود: `src/arrival-ingestion/shipmentDispatchService.ts:21,118-160`; route في `src/arrival-ingestion/routes.ts:275-290`. | receiver موجود في WHS source حسب cross-review؛ عند عدم وجود Arrival مطابق ينشئ ExpectedArrival projection keyed `shipment:<shipmentId>` (WHS review §1 finding 1). | **PRESENT ON BOTH CODEBASES / STAGING NOT VERIFIED**. لا يثبت اتصال Production أو منع تكرار البضاعة عبر مسارات أخرى. |
| WHS Events إلى `POST /api/v1/integrations/whs/events` | Receiver موجود في ZAYROVI: `src/server.ts:640-641`; HMAC/dedupe في `src/commerce-cycle/inbound.ts`. | وجود publisher/caller مطابق في WHS يجب التحقق منه في مصفوفة الـcross-review؛ لا يثبت تقرير code وحده staging. | **PRESENT BUT NOT VERIFIED** ما لم توثق المراجعة المشتركة caller وreceiver المتطابقين؛ لا إعلان تشغيل. |
| Availability | لا يوجد WHS availability integration مثبت في ZAYROVI source. | غير متحقق في WHS artifacts المتاحة. | **PROPOSED**؛ لا يوجد availability integration مثبت في أي من المصدرين المتاحين. |
| Physical Reservation | يوجد حجز محلي مختلف في ZAYROVI (`src/catalogue/localSale.ts:80-153`)؛ لا WHS reservation caller. | WHS physical reservation capability غير مثبتة هنا. | **PROPOSED** كعقد مشترك؛ لا تخلط بالحجز المحلي. |
| Stock Fulfillment commands/events | Commerce Cycle الحالي purchase-card path، وليس تصنيف/stock fulfillment (`src/commerce-cycle/cards.ts:54-95`). | WHS receiver/events غير مثبتة هنا. | **PROPOSED** كعقد stock fulfillment. |
| AYWEBS warehouse/shipping | routes ترجع `NOT_IMPLEMENTED` (`src/aywebs/routes.ts:1411-1424`)، flags default off (`src/aywebs/context.ts:59-67`). | لا direct client→WHS ولا receiver لهذه routes مثبت. | **NOT IMPLEMENTED / DISABLED** في ZAYROVI؛ هذه مسارات محلية غير منفذة/معطلة وليست تكاملًا قائمًا مع WHS، ولا تُفعّل كمسار موازٍ. |

**قاعدة idempotency عبر ingress:** مفاتيح/قيود كل endpoint تحمي التكرار ضمن نطاق هويته فقط؛ لا توجد في المراجعة دلالة dedupe موحدة عبر Customer Arrival Card وShipment Card وPurchase Card وExpectedArrival. إعادة تمثيل البضاعة نفسها بمعرفات خارجية مختلفة (مثل `arrivalClientId` و`shipmentId`) قد تنتج projections/expected receipts مكررة حتى لو كان كل endpoint idempotent محليًا. يلزم business-level reconciliation على مستوى البضاعة/المالك/order قبل الادعاء بمنع التكرار؛ لا يخترع CRM هوية مشتركة دون اتفاق.

**مطلوب قبل اعتماد مصفوفة الإنتاج:** إضافة مرجع WHS مستقل لكل endpoint: repo/commit/path+line، route registration، auth/validation/response، caller test، receiver test، staging evidence/date، وأي خطأ/mismatch. «API مذكور في تقرير» ليس وحده دليل تشغيل.

## 6. Target Architecture — المقترح غير المنفذ

```
Customer App
     │ customer/session API
     ▼
ZAYROVI CRM + Commerce Core ── Purchasing / Payments / Catalogue
     │  (classification, policy, integration gateway, durable outbox)
     │  commands: SKU mapping / availability / reservation / fulfillment
     ▼
ZAYROVI WHS Core (France / Tunisia warehouses under the approved single-Core model)
     │  authoritative physical inventory and operations
     └── durable outbox events ──► ZAYROVI CRM inbox/projections
                                      │
                                      └── customer-facing status/notifications
```

**RECOMMENDATION:** `CRM Gateway` اسم مكوّن منطقي داخل ZAYROVI CRM، لا مشروع أو Commerce Core جديدًا. WHS يرسل إلى backend CRM فقط؛ CRM هو من يقرر إن كان الحدث يغير projection تجاريًا وكيف يبلغ الحريف. عبارات «Core واحد» و«France/Tunisia داخله» تبقى target constraints إلى أن تثبت في تقرير WHS وعقد deployment.

## 7. نموذج السطر والملكية وCustody وStock Scope

### 7.1 تصنيف متعدد المحاور

**RECOMMENDATION — يشتق/يعتمده ZAYROVI على مستوى Order Item:**

| الحقل المفاهيمي | قيم أولية مقترحة | من يملكه؟ | أثره |
|---|---|---|---|
| `line_origin` | `CATALOGUE`, `Z_LENS`, `AYWEBS_BRIDGE`, `ZSOURCING`, `ARRIVAL_LEGACY`, `MANUAL`, … | ZAYROVI | provenance؛ لا يحدد تنفيذًا وحده |
| `execution_class` | `WHS_STOCK`, `LOCAL_STOCK`, `PROCUREMENT`, `SERVICE`, `UNRESOLVED` | قرار ZAYROVI التجاري مع validation عملي من WHS لمسار WHS | يحدد المسار التجاري المطلوب |
| `stock_scope` | `LOCAL`, `WHS`, `EXTERNAL_PROCUREMENT`, `NONE`, `UNKNOWN` | سجل كتالوج/توجيه ZAYROVI مع agreement من WHS | يحدد أي مصدر availability يُسأل؛ لا يعني وجود رصيد |
| `legal_stock_owner_ref` | opaque owner key / `UNKNOWN` | المالك التجاري المتعاقد؛ WHS يسجل custody | يحدد لمن تعود البضاعة قانونيًا حسب الاتفاق |
| `custody_warehouse_ref` | warehouse external ref أو null | WHS | موقع الحيازة الفيزيائية؛ لا ينقل الملكية |
| `classification_version/reason` | نسخة قواعد وسبب مشتق | ZAYROVI | إعادة إنتاج قرار السطر ومراجعته |

لا تُشتق `WHS_STOCK` من متجر المصدر أو الاسم أو الصورة أو SKU نصي فقط. يتطلب الأمر product/variant mapping رسميًا، owner/scope معروفين، وأهلية بيع. أي تضارب ينتج `UNRESOLVED` ويمنع أمر التنفيذ الآلي.

### 7.2 Ownership Matrix

| المعلومة | مصدر الحقيقة | دور النظام الآخر |
|---|---|---|
| Customer/Account، Order/Items، channel، السعر/العربون/الدفع/refund | ZAYROVI CRM/Commerce Core | WHS يستقبل opaque refs الضرورية فقط؛ لا ينشئ order/payment بديلًا |
| Catalogue/Product/Variant/canonical SKU | ZAYROVI Catalogue | WHS mapping مرجعي/versioned؛ لا يغير السعر أو الهوية التجارية |
| Supplier/شراء المورد والتكلفة التجارية | ZAYROVI Purchasing/Commerce Cycle | WHS يستقبل expected-receipt/مرجع شراء عند اتفاق العقد، ويبلغ بوقائع الاستلام |
| on-hand/reserved/available الفيزيائي والقطعة/lot/location | WHS | ZAYROVI projection مؤرخ للقراءة فقط |
| ownership القانوني للبضاعة | العقد/مالك البضاعة المعتمد | WHS يسجل custodial location/condition، ولا يقرر الملكية التجارية منفردًا |
| receiving/picking/packing/transfer/carrier facts | WHS | CRM event journal وtimeline مراجعان فقط |
| execution intent واختيار مجموعة التنفيذ والوجهة التجارية | ZAYROVI CRM | WHS يقبل/يرفض وينفذ ضمن صلاحياته |
| customer communication/status/payment rules | ZAYROVI CRM | WHS لا يتواصل مباشرة مع تطبيق الحريف ولا يقرر استحقاق العربون |

### 7.3 حالات ملكية البضاعة

**RECOMMENDATION:** يفصل العقد بين `legal_stock_owner_ref`, `custodian_warehouse_ref`, و`availability_eligibility`. فئات مثل بضاعة ZAYROVI للبيع، بضاعة عميل بالأمانة، وبضاعة مورد قبل انتقال الملكية تبقى غير قابلة للدمج في Sellable ATP حتى يحدد المالك والشرط التجاري ووقت انتقال الملكية. كون الوحدة داخل WHS لا يجعلها تلقائيًا sellable أو مملوكة لـZAYROVI.

## 8. Product / Variant / SKU Identity Mapping

**FACT ZAYROVI:** `catalogue_variants.sku` فريد محليًا دون حساسية لحالة الأحرف (`src/catalogue/bootstrap.ts:47-62`). **لا يثبت** وصول mapping إلى WHS؛ و`purchase_card_lines.sku_id` فارغ حاليًا (`src/commerce-cycle/cards.ts:85-95`).

**FACT WHS source at reviewed commit:** `Product` unique على `(store, externalProductCode)` (`backend/prisma/schema.prisma:870-890`)، ولا يوجد Variant model في هذا schema. `ExpectedArrivalItem.productId` اختياري وSKU nullable (`:1139-1195`)، وفق `WP01_FINAL_CROSS_ARCHITECTURE_REVIEW_v0.3_WHS_AR.md` §3 finding 3. لذلك يتطلب الربط المقترح namespace + Product/Variant/SKU mapping صريحًا؛ لا يوجد تطابق IDs أو variant مفترض.

**RECOMMENDATION:** الربط القانوني ليس SKU وحده؛ يتضمن namespace/source، `zayrovi_product_id`, `zayrovi_variant_id`, SKU verbatim، revision/effective date، stock_scope، owner، وربط WHS الخارجي. SKU التجاري لا يساوي WHS article/physical unit ID. إذا تكرر SKU بين مالكين أو namespaces، يجب أن يميزه scope/owner دون ربط على الاسم أو صورة المنتج.

```
ZAYROVI Product ID ─┐
ZAYROVI Variant ID ─┼── versioned external mapping ── WHS article/catalog reference
Canonical SKU ──────┘                                   │
                                                       WHS-owned units/lots/locations
```

لا يخترع CRM `PhysicalItem` أو `ArticleUnit` IDs. ويعود أي unit/lot ref من WHS إلى CRM كمرجع تشغيل/تتبع فقط إذا دعت الحاجة.

## 9. PhysicalItem وArticleUnit — إبقاء منفصلين

**FACT — WHS source at reviewed commit:** `PhysicalItem` موجود في `backend/prisma/schema.prisma:957-984`، و`ArticleUnit` في `backend/prisma/schema.prisma:1334-1393`؛ استعمال `ArticleUnit` ظاهر في `fulfillment.controller.ts:77-89` وفق مراجع WHS. النموذجان منفصلان ولا توجد FK مباشرة بينهما في schema. المرجع: `WP01_FINAL_CROSS_ARCHITECTURE_REVIEW_v0.3_WHS_AR.md`، repo `Core-wh`, commit `8e21adb3d8f3b2d163bd190a5deff07b10b69894`.

**حدود FACT:** وجود schema/code لا يثبت وجود أو cardinality أو صحة ربط سجلات Production، ولا يثبت lifecycle/consumer history كاملة.

**RECOMMENDATION:** لا دمج ولا حذف ولا إعادة تسمية لأي منهما في v0.3.3. يلزم قبل أي ADR جرد creators/readers/writers، FK/unique constraints، lifecycle/status transitions، بيانات تاريخية، consumers/API payloads، والتحقق من سجلات Production. يبقى كل ID تاريخي صالحًا؛ أي تغيير مستقبلًا يحتاج ADR وخطة migration/rollback واختبارات عدم فقد. قرار الربط المستقبلي ما زال غير محسوم.

## 10. تدفق Order من CRM إلى WHS

### 10.1 القاعدة التجارية

1. تطبيق الحريف يتعامل مع ZAYROVI/CRM فقط. لكل channel، الهدف النهائي order تجاري واحد في Commerce Core.
2. CRM ينشئ order/items والأسعار/العملة/العربون والدفع التجاري. لا يرسل payment credentials أو proof أو amount إلى WHS.
3. CRM يثبت `line_origin`, `execution_class`, product/variant/SKU mapping، owner/scope، وline quantity؛ يحتفظ بلقطة القرار/المصدر.
4. سياسة الدفع تحدد eligibility. WHS لا يقرر إذا دُفع العربون؛ لا تبدأ عملية فيزيائية لمجرد وجود order أو proof غير معتمد.

### 10.2 Availability ثم Reservation

5. عند عرض stock، يستعلم CRM WHS أو يقرأ mirror حديثة ومؤرخة. Availability informative وليست promise؛ stale/unknown تعني لا ضمان.
6. بعد تحقق eligibility التجارية، يرسل CRM reservation لأسطر `WHS_STOCK` فقط وبحسب warehouse/owner. WHS وحده يجري التحقق والقفل الفيزيائي الذري.
7. success يعيد reservation ref/qty/expiry/revision. رفض/نقص لا يتحول بصمت إلى Procurement؛ CRM يعرض خيارات تجارية معتمدة للحريف.

### 10.3 Fulfillment والطرود

8. بعد الحجز، ينشئ CRM fulfillment intent مرجعيًا لكل مجموعة متجانسة (طلب/مستودع/مالك ونوع تنفيذ). WHS ينشئ العمليات الفيزيائية ويدير allocation/picking/packing.
9. WHS يرسل events facts إلى CRM. `SHIPMENT_CREATED` يربط fulfillment/order-item refs بparcel/carrier/tracking. CRM يسجل projection في سجل الطرود التجاري الذي يعتمد للعرض بعد التحقق من source الحالي والقيود القائمة.
10. يحتفظ CRM order status التجاري منفصلًا عن حالات fulfillment/parcel؛ لا يساوي status order بحالة قطعة أو طرد واحد.

## 11. Hybrid Orders

يبقى الطلب **Order تجاري واحدًا** بسلة/تسعير/عربون/دفع تجاري موحد. ينقسم التنفيذ إلى groups دون نسخ order أو إعادة تسعيرها.

- `WHS_STOCK`: reservation وfulfillment عبر WHS للمستودع/المالك المحدد.
- `LOCAL_STOCK`: يبقى في دفتر وممر ZAYROVI المحلي، ولا يرسل إلى WHS ولا يضاف إلى رصيد WHS.
- `PROCUREMENT`: يستمر في دورة الشراء/المورد. دخوله WHS يكون expected-receipt/receiving وفق عقد مستقل، ولا يتحول تلقائيًا إلى طلب انتقاء من مخزون sellable.
- `SERVICE`: طلب خدمة محروس بسياسة وقرار سعر مستقل؛ لا ينشئ stock movement.
- `UNRESOLVED`: لا reservation/fulfillment حتى حل الهوية والمالك والنطاق.

إذا شُطر سطر quantity إلى أكثر من group، تسجل تخصيصات مجموعها لا يتجاوز order-item quantity، مع حفظ line/order التجاريين الأصليين. اختلاف delivery promises أو أي رسم أو موافقة حريف يحتاج قرارًا تجاريًا منفصلًا. Consolidation لا يفترض ولا يخلط ملكيات؛ WHS يؤكد قابلية الدمج وCRM يعتمد العرض التجاري. عند فشل حجز سطر واحد، سياسة partial-order (توقف الكل/السماح بجزئي/إلغاء سطر بعد consent) **DECISION REQUIRED**.

## 12. عقود API المقترحة — لا شيء منها منفذ هنا

أسماء المسارات التالية أمثلة عمل للعقد، لا واجهات معتمدة ولا دليل receiver. أسماء/نسخ نهائية تتحدد مع WP00-B/WHS WP01 وقرار WP02.

### 12.1 SKU mapping upsert — CRM → WHS

`POST /api/v1/integrations/catalogue/mappings:upsert`

الحقول المقترحة: `schema_version`, `message_id`, `idempotency_key`, ZAYROVI product/variant IDs، canonical SKU، namespace/revision، owner/scope، attributes اللازمة لاختيار variant، active/retired state. لا أسعار بيع ولا هوامش ولا دفع. يجيب WHS بـmapping ref/version ونتيجة validation؛ mapping مجهول/متعارض مرفوض ولا يربط بالاسم.

### 12.2 Availability query — CRM → WHS

`POST /api/v1/integrations/availability:query`

الطلب يحدد `warehouse_ref`, `owner_ref`, `sku+variant mapping`, requested quantity أو batch. الاستجابة لكل line تحتوي `as_of`, `snapshot/revision`, `on_hand`, `reserved`, `available_to_promise`, `sellable`, `staleness/valid_until`. WHS يحسب الرصيد؛ CRM يخزن mirror display فقط. Query لا ينشئ hold أو ضمان.

### 12.3 Reservation — CRM → WHS

`POST /api/v1/integrations/reservations`

الطلب: stable ZAYROVI reservation ref، order/order-item refs، owner/warehouse refs، SKU mapping، quantity، idempotency key، correlation ID، commercial eligible marker دون تفاصيل الدفع. WHS يجري transaction atomic ويجيب confirmed أو rejected مع reason, quantity, WHS ref, expires_at, revision. Release/expire endpoint/action يبقي audit لدى WHS؛ لا حذف مادي. اختيار PhysicalItem/ArticleUnit يظل WHS.

### 12.4 Fulfillment command — CRM → WHS

`POST /api/v1/integrations/fulfillment-orders`; قراءة ومصالحة بالـexternal ref، وإلغاء idempotent قبل الحد التشغيلي الذي يقرره WHS. يرسل فقط lines المملوكة لمسار WHS، مع reservation refs والكميات والـSKU/variant IDs ومعلومات الوجهة الدنيا المعتمدة. لا يرسل السعر أو الدفع أو عربون الحريف. يستقبل ZAYROVI حالة قبول/رفض ومراجع WHS فقط؛ WHS يملك المهام الفعلية والـstock ledger.

### 12.5 بيانات النقل

`warehouse_ref` يكون external code/ref ثابت متفقًا عليه (مثل code مع namespace)، لا database primary key من قاعدة الطرف الآخر ما لم ينص العقد على ثباته عالميًا.

### 12.6 بيانات محظورة افتراضيًا

Payment method/credentials/proof، مبلغ/نسبة العربون، سعر البيع/الخصم/رصيد الحساب، كامل سجل الحريف، وnotes غير اللازمة. customer/destination data فقط minimum necessary وبمرجع opaque أو DTO محدود، مع retention/access agreement.

## 13. Availability وReservation وBalance

### الفصل بين أربعة مفاهيم

| المفهوم | الحالة/المالك | ما الذي لا يعنيه؟ |
|---|---|---|
| ZAYROVI local stock reservation | **FACT ZAYROVI:** خصم/حركة محلية في `inventory_stock_items` عند إنشاء order، مع release عند الإلغاء (`src/catalogue/localSale.ts:80-153`). | لا يحجز قطعة في WHS ولا يغير WHS on-hand. |
| WHS physical stock | **FACT معماري:** WHS يملك الحقيقة الفيزيائية. **FACT عن المصدر المراجع:** cross-review يقول إن WHS source لا يثبت inventory balance/reservation/transfer ledger مكتملًا؛ وجود PhysicalItem/ArticleUnit وحده ليس balance أو sellable ATP (`WP01_FINAL_CROSS_ARCHITECTURE_REVIEW_v0.3_WHS_AR.md`, §1 finding 4). | لا يجوز وصفه كAvailability API أو رصيد Sellable مكتمل حاليًا دون دليل إضافي. |
| WHS Putaway claim/operation | إثبات/ادعاء تشغيلي بموضع أو إجراء putaway بحسب workflow WHS؛ يُسجل كحقيقة تشغيلية على قدر ما يثبته سجل WHS. | لا يساوي وحده استلامًا نهائيًا لكل كمية، inventory balance موثوقًا، sellable eligibility، أو حجزًا لحريف. |
| Commercial Reservation | **PROPOSED:** طلب CRM مستقبلي مرتبط بـOrder/Order Item؛ WHS فقط ينفذ atomic physical reservation بعد قبول العقد/الأهلية. | لا يساوي ZAYROVI local reservation ولا Putaway claim ولا مجرد قراءة availability. |

### Availability

معماريًا WHS هو مالك الحقيقة الفيزيائية، لكن **الحالة الحالية في مصدر WHS المراجع لا تثبت ledger/Availability/ATP مكتملًا**؛ لا تخلط ownership بالموجود برمجيًا. Availability المقترحة تخمينية زمنيًا حتى يتأكد الحجز؛ تعرض `as_of` وrevision وحد تقادم. لا يكتب CRM WHS snapshots إلى `inventory_stock_items`, ولا يقرر Sellable لمجرد وجود القطعة أو Putaway claim. definitions لـon-hand, damaged, quarantined, missing, in-transit, reserved وsellable يقرها WHS في عقده واختبار رصيده.

### Reservation

مفتاح مقترح: `reservation:v1:<order_id>:<order_item_id>:<attempt>:<warehouse_ref>:<owner_ref>`. إعادة نفس المفتاح والجسم تعيد النتيجة نفسها؛ body مختلف مع المفتاح نفسه conflict. attempt جديد قرار CRM مسجل، لا retry عشوائي. كل release/expiry بمرجع/سبب/حدث واضح. حد الحجز وتوقيت تأكيده ومدة الصلاحية وإعادة المحاولة **DECISIONS REQUIRED**.

### Balance وtransfer

كل دفتر مادي وعمليات تسوية/حركة belongs في WHS. transfer لا يعني تغيير الملكية ولا يغير physical unit identity تلقائيًا؛ WHS يثبت source departure, in-transit custody, destination receipt, reconciliation, variance. تفاصيل transfer lifecycle لا تصنف current fact دون ملف WP00-B/WHS source.

## 14. أحداث WHS إلى CRM

**الموجود محليًا في ZAYROVI:** allowlist من ثمانية أحداث واردة تخص parcel/receiving/damage/exception (`src/commerce-cycle/types.ts:80-89`). **المطلوب المستقبلي** يفصل بين incoming purchase receiving وoutbound customer fulfillment.

Envelope مقترح: `schema_version`, `event_id`, `source_system`, `warehouse_ref`, `aggregate_type/ref`, `aggregate_version` أو sequence، `event_type`, `occurred_at` UTC، `sent_at`, `correlation_id`, `causation_id`, `payload`, `payload_hash`.

| عائلة الحدث المقترحة | بيانات/أثر CRM |
|---|---|
| `RESERVATION_CONFIRMED/REJECTED/EXPIRED/RELEASED` | WHS ref، line/owner/warehouse، qty، expiry/reason/revision؛ تحديث مرآة الحجز لا قفل محلي |
| `AVAILABILITY_CHANGED` أو versioned snapshot | SKU/owner/warehouse/revision/as_of؛ تحديث عرض فقط |
| `FULFILLMENT_ACCEPTED/REJECTED/EXCEPTION` | command ref، lines، code/reason؛ projection/audit |
| `ALLOCATED`, `PICKING_STARTED`, `PICKING_COMPLETED`, `PACKED` | fulfillment/line refs، quantities، sequence؛ unit/lot ref اختياري للعرض فقط |
| `SHIPMENT_CREATED`, `DISPATCHED`, `DELIVERY_CONFIRMED`, `RETURNED` | parcel/shipment ref، line qty، carrier/tracking ووقت الحدث؛ تحديث parcel projection |
| `TRANSFER_DISPATCHED/ARRIVED` | transfer ref، source/destination refs، quantities/variance؛ سجل تشغيل/تتبع فقط |
| `ITEM_DAMAGED`, `ITEM_MISSING`, `ITEM_EXTRA`, `PARCEL_EXCEPTION` | refs، qty، coded reason؛ exception queue، لا تعديل تجاري تلقائي |

لا يرسل WHS تحديثًا مباشرًا إلى تطبيق الحريف. CRM يترجم facts إلى حالات/رسائل العميل وفق سياسة تجارية. لا ينتج event اسمًا/حالة قبل اتفاق الطرفين وtest fixtures.

## 15. Security / Inbox / Outbox / Retry — gate قبل Reservation

### 15.1 Security

**FACT ZAYROVI الحالي:** inbound HMAC-SHA256 على raw body ومفتاح مستودع من `warehouses.key_ref` وconstant-time compare في `src/commerce-cycle/inbound.ts:41-55`; route يقرأ `x-whs-signature` و`x-whs-warehouse` في `src/commerce-cycle/routes.ts:258-283`. outbound Purchase Card يستخدم `x-api-key` (`src/commerce-cycle/whsDispatch.ts:142-151`). هذه آليات محلية موجودة لا اعتماد أمني مشترك مكتمل.

**RECOMMENDATION:** HTTPS فقط، credentials scoped per system/warehouse/operation، rotation/key ID، توقيع request raw + timestamp/replay window، schema/size limits، rate limit، auth failure audit بدون أسرار، PII minimization، وعدم جعل تغيّر/اختراق secret يربك جلسة admin. توافق التوقيع النهائي وkey rotation يتقرر مع WHS.

### 15.2 Outbox في ZAYROVI

قبل أول mutation command، اكتب intent والـpayload snapshot/hash ومفتاح idempotency في durable outbox ضمن transaction domain المناسبة. عامل sender يستخدم claim/lease، `PENDING → SENDING → ACKNOWLEDGED` أو `RETRY_WAIT/DEAD_LETTER`, attempts، next_retry_at، code/status، payload version، correlation/audit. لا تعتمد على HTTP داخل transaction order ولا تعتبر إرسال الشبكة عملية warehouse مكتملة.

### 15.3 Inbox في ZAYROVI

تحقق من المصدر/التوقيع والحجم/النسخة، احفظ الحدث كاملًا durable مع unique key، hash، refs/status قبل ACK. عالج event داخل transaction، طبق transition guard وaudit، ثم `PROCESSED`. unmatched وfailed يبقيان قابلين للمراجعة/replay دون تبديل event ID. ترتيب aggregate sequence يمنع تطبيق حدث قديم فوق حالة أحدث.

### 15.4 Delivery semantics وRetry

- الشبكة **at-least-once**؛ لا وعد exactly-once بين النظامين. idempotency دائمة لدى الطرفين تمنع تكرار الأثر.
- duplicate event بنفس ID ونفس hash: ACK idempotent `200/202 duplicate:true` هو التفضيل المقترح. الحالي في ZAYROVI يرجع `409 DUPLICATE_EVENT` (`src/commerce-cycle/inbound.ts:112-119`)، لذا يلزم قرار توافق: sender يعامل هذا code كـack فقط في duplicate المؤكد، أو إصدار تعاقدي متوافق لاحقًا. نفس ID مع body مختلف: conflict/security alert.
- 408/429/5xx/network timeout: backoff+jitter واحترام `Retry-After`; 4xx validation/auth لا يعاد بلا تصحيح؛ 409 يفسر حسب code. حد attempts ثم dead-letter وتنبيه ومصالحة.
- ACK نجاح بعد التخزين durable، لا بعد أثر خارجي غير مؤكد. receiver الذي لا يستطيع حفظ الحدث durable يرجع 5xx.
- Event ID الحالية فريدة على كل `whs_inbound_events` (`src/commerce-cycle/bootstrap.ts:209-224`) لا على warehouse scope؛ يجب تقرير إن كانت IDs عالمية أو تحديد uniqueness `(source, event_id)` في عقد مستقبلي.
- **WHS ingress idempotency path-specific:** حسب cross-review WHS §1 finding 3، حماية التكرار تختلف حسب endpoint/معرفه ولا تمثل dedupe/business identity مشتركة بين المسارات. نفس البضاعة إذا وصلت كـArrival أو Shipment أو بمراجع خارجية مختلفة لا تُمنع تلقائيًا من إنشاء أكثر من expected receipt/projection؛ يجب التحقق من نفس business identity وowner/quantity عبر reconciliation.
- تُضبط حدود payload/retention؛ القص الصامت إلى 20KB لا يقبل للـevent الذي يلزم replay.

### 15.5 Gate

لا Reservation pilot ولا Fulfillment pilot قبل إثبات المصادقة، idempotency/replay/collision، durable Inbox/Outbox، retry/dead-letter، ordering/gap reconciliation، payload retention، audit، وfailure recovery باختبارات مشتركة في staging.

## 16. تعارض Arrival وCommerce Cycle وAYWEBS

### Arrival وPurchase Cards

- **FACT ZAYROVI:** Arrival Customer Arrival sender وShipment sender مساران متميزان؛ Commerce Cycle sender يرسل Purchase Card مرتبطة بـorder. ليست الأسماء أو المعرّفات دليلًا على أنها نوع كيان واحد.
- **FACT WHS source عند الالتزام المراجع:** receiver Shipment Card موجود؛ إذا لم يجد Arrival مطابقًا ينشئ ExpectedArrival projection بمعرف `shipment:<shipmentId>` (WHS cross-review §1 finding 1). هذا projection expected receipt لا Purchase ولا Order ولا physical receiving confirmation.
- **FACT WHS source عند الالتزام المراجع:** receiver Customer Arrival Cards القديمة غير موجود في WHS source حسب cross-review؛ ZAYROVI caller لا يزال موجودًا في `src/arrival-ingestion/warehouseDispatchService.ts:21,173-180+`. صنّف mismatch على مستوى الطرفين ولا تحذف caller.
- **FACT:** Purchase Cards caller موجود في ZAYROVI لكن receiver غير موجود في WHS source عند الالتزام المراجع؛ **MISSING IN WHS SOURCE**، وليس تكاملًا فعالًا.
- **RISK:** ExpectedArrival التي أنشأها Shipment Card قد تمثل نفس البضاعة التي دخلت بمسار Arrival/legacy آخر. معرف `shipment:<shipmentId>` يمنع تكرارًا بهوية Shipment ذاتها فقط بحسب سلوك receiver؛ لا يضمن منع duplicate goods إذا اختلف external identifier أو endpoint.
- **RECOMMENDATION:** لا حذف/إيقاف تلقائي ولا اعتماد إرسال جديد. حددوا purpose لكل رسالة (`expected_receipt`, `supplier_shipment`, `order_fulfillment`)، `origin_system`, `origin_record_id`, order/item refs إن وجدت، correlation، والمالك. يلزم reconciliation/key على business identity للبضاعة لمنع استقبال متكرر، دون افتراض أن المشروعين يملكان تلك الهوية اليوم. لا تجعل Arrival بلا order تنشئ order أو fulfillment تلقائيًا.

### AYWEBS

- **FACT:** AYWEBS له order/payment schema وإنشاء مستقل، إضافة إلى bridge إلى سلة ZAYROVI. Warehousing/shipping stubs disabled عمليًا في source الحالي.
- **RECOMMENDATION:** Target للقنوات الجديدة هو CRM/Commerce Core واحد؛ لا direct AYWEBS→WHS. تبقى records/routes التاريخية موجودة للقراءة/العمليات حتى cutover مفوض. لا ترسل orders من `ayweb_orders` إلى WHS ما لم يكن لها ربط موثق بOrder تجاري canonical، ولا تنشئ order ثانية عند replay.
- **DECISION REQUIRED:** cutover date، بيانات orders/payments/refunds التاريخية، owner واجهة الطلبات، reconciliation/rollback، مدة التوافق وdual-read إن لزم.

## 17. Warehouse isolation / France–Tunisia

**FACT WHS schema at reviewed commit:** `Location.warehouseId` مطلوب (`backend/prisma/schema.prisma:763-803`)، لكن `Station.warehouseId`/`zoneId` اختياريان (`:2368-2377`) و`WarehouseOrder.warehouseId` اختياري (`:893-908`)، وفق cross-review WHS §3 finding 2.

**RISK:** schema متعددة المستودعات أو مفاتيح warehouse الاختيارية لا تثبت عزلًا فعليًا. لا يوجد في التقرير ما يثبت تطبيق scope على كل controllers/services/API clients.

**RECOMMENDATION / إثبات WHS مطلوب:** كل API client/event/command يحدد warehouse ref والـscope؛ كل authorization/query يتحقق server-side من user/client scope ولا يكتفي بإخفاء UI. اختبارات WHS يجب أن تمنع تغيير warehouse ref للوصول إلى مخزون آخر عبر **جميع APIs وServices**، بما فيها مسارات station وorders والقراءة/التقارير والمهام الخلفية. نقل France↔Tunisia في WHS نفسه target design، لا يثبت هذا المستودع أنه منفذ في خدمة WHS أو أن المستودعين يعملان داخل deployment واحد.

ZAYROVI يختار الوجهة التجارية ويحتفظ بالمرجع؛ WHS يملك route physical transfer وinventory location. لا يتغير legal owner بمجرد النقل. Required WHS evidence: route/service/auth tests، migration/schema refs للwarehouse IDs، transfer state machine، وend-to-end staging proof.

## 18. FACT / ERROR / RISK / RECOMMENDATION / DECISION register

| ID | النوع | الخلاصة | الدليل/المرجع | الإجراء |
|---|---|---|---|---|
| F-01 | FACT | ZAYROVI checkout ينشئ orders/items/payments موحدة للمسار القياسي؛ `MIXED` يعني تعدد stores. | ZAYROVI `src/db/database.ts:3783-3835` | إبقاء channel provenance منفصلًا عن execution class. |
| F-02 | FACT | AYWEBS ينشئ orders/payments منفصلة ويوجد bridge، ولا تثبت الشجرة أن كل checkout تستخدم bridge. | ZAYROVI `src/aywebs/schema.ts:232-313`; `orders.ts:165-195`; `zayroviBridge.ts:65-132` | تسجيل الوضع كـcoexistence/transition، لا complete convergence. |
| F-03 | FACT | ZAYROVI لديه حجز محلي عند إنشاء الطلب وتحرير عند الإلغاء. | `src/catalogue/localSale.ts:80-153`; `src/db/database.ts:3814-3816`; `src/admin/routes.ts:2082` | لا تعتبره WHS reservation. |
| F-04 | FACT | Commerce Cycle card تنسخ كل order lines وSKU id فارغ؛ فهرس بطاقة لكل order. | `src/commerce-cycle/cards.ts:54-95`; `bootstrap.ts:73-75` | تصميم line filtering/hybrid قبل أي ادعاء جاهزية. |
| F-05 | FACT | ZAYROVI outbound Purchase Card وArrival senders موجودة؛ نجاحها الخارجي غير مثبت. | ملفات sender في §4.4 | تحقق caller/receiver منفصلًا. |
| F-06 | FACT | ZAYROVI inbound HMAC events موجود مع 8 أنواع؛ الاختبارات المحلية لا تثبت WHS production sender. | `server.ts:640-641`; `types.ts:80-89`; test §4.4 | توسعة versioned بعد reliability gate. |
| E-01 | ERROR | وصف Commerce Core الواحد كأنه واقع كامل حاليًا لا يفسر AYWEBS standalone writes. | §4.1 | فصل Current عن Target وإضافة cutover. |
| E-02 | ERROR | اعتبار `SENT` اكتمال WHS أو اعتبار Purchase Card الحالية مفلترة حسب execution class غير صحيح. | `whsDispatch.ts:157-162`; `cards.ts:66-95` | تعريف ACK بقبول تقني فقط، لا completion. |
| E-03 | ERROR | القول إن Caller/Receiver مشتركًا موجود أو محذوف استنادًا لطرف واحد فقط يخلط evidential states. | ZAYROVI sender paths مقابل WP00-B المنقول غير المتاح | عمودان منفصلان ودليل لكل طرف. |
| R-01 | RISK | local reservation قبل deposit، وrelease مع cancellation بعد حالات شحن متقدمة. | `src/db/database.ts:3800-3816`; `src/admin/routes.ts:2058-2082` | تحليل المخاطر التجارية/المادية قبل rollout؛ لا تغيير ضمن هذا المستند. |
| R-02 | RISK | event dedupe عالمي بالـevent_id، tracking match لا يضم carrier، failed replay/sequence غير مثبت. | `bootstrap.ts:209-224`; `inbound.ts:112-127,191-195` | قرارات idempotency scope/order/repair. |
| R-03 | RISK | Arrival endpoint reported removed مقابل caller قائم على ZAYROVI. | ZAYROVI `warehouseDispatchService.ts:21`; claim من user v0.2 §20 | تحقق مشترك من WHS receiver قبل تغيير caller. |
| R-04 | RISK | لا توجد ملكية قانونية/stock scope ثابتة يمكن استنتاجها من SKU أو warehouse وحده. | بيانات/عقود WHS الأصلية غير مرفقة؛ SKU محلي `catalogue/bootstrap.ts:47-62` | owner/custody/authorization model. |
| REC-01 | RECOMMENDATION | Durable Inbox/Outbox وsecurity/retry قبل أول reservation. | ZAYROVI `whs_outbound_dispatches` مخصصة للبطاقات، inbound الحالي في §4.4 | P0 reliability gate. |
| REC-02 | RECOMMENDATION | لا دمج PhysicalItem/ArticleUnit في v0.3؛ ADR بعد جرد WHS. | user v0.2 §8 (primary report/source pending) | preserve historical IDs; no migration here. |
| D-01 | DECISION REQUIRED | متى يصبح الطلب مؤهلًا للحجز: بعد proof، deposit approved، أم كامل الدفع؟ | local payment transitions `src/db/database.ts:4194-4235` | مالك Commerce يعتمد policy. |
| D-02 | DECISION REQUIRED | هل الطلب الجزئي مسموح؟ وكيف consent/refund/price/delivery؟ | لا يوجد policy موحد مثبت | قرار تجاري قبل hybrid pilot. |
| D-03 | DECISION REQUIRED | owner/stock scope/ownership transfer وسلطة Sellable. | لم يثبت بعقد WHS متاح | قرار مالك وتعاقد. |
| D-04 | DECISION REQUIRED | event ID namespace، duplicate ACK، retry limits، event ordering. | current `event_id UNIQUE`, 409 duplicate | اتفاق interface مشترك. |
| D-05 | DECISION REQUIRED | مصير Arrival caller عند ثبوت receiver removal. | WHS cross-review يثبت غياب receiver بالـsource، وcaller ZAYROVI قائم | لا حذف/تفعيل قبل verification/order مستقل. |
| F-07 | FACT — WHS | Shipment Card receiver يستطيع إنشاء ExpectedArrival projection بمفتاح `shipment:<shipmentId>` إذا غاب Arrival المطابق. | `WP01_FINAL_CROSS_ARCHITECTURE_REVIEW_v0.3_WHS_AR.md`, §1 finding 1 | سجله expected receipt لا physical receiving/stock. |
| F-08 | FACT — WHS | `PhysicalItem` و`ArticleUnit` موجودان منفصلين بلا FK مباشرة في schema. | `backend/prisma/schema.prisma:957-984,1334-1393`; `fulfillment.controller.ts:77-89` | لا دمج؛ Production relationship pending. |
| F-09 | FACT — WHS | `Station.warehouseId` و`WarehouseOrder.warehouseId` nullable/optional في schema المراجع. | `backend/prisma/schema.prisma:2368-2377,893-908` | لا استنتاج عزل من schema فقط؛ اختبارات جميع APIs/Services. |
| E-04 | ERROR | receiver Purchase Cards وصفه على أنه موجود في WHS غير صحيح عند commit المراجع. | WHS cross-review؛ `Core-wh` commit `8e21adb3d8f3b2d163bd190a5deff07b10b69894` | الحالة `MISSING IN WHS SOURCE`; caller Z يبقى. |
| R-05 | RISK | Shipment→ExpectedArrival idempotency بمفتاح shipment لا تمنع نفس البضاعة ذات external ID/path مختلف. | WHS cross-review §1 findings 1,3 | business-level reconciliation؛ لا افتراض dedupe عالمي. |
| R-06 | RISK | Putaway claim أو وجود physical unit لا يثبت sellable balance أو commercial reservation. | WHS cross-review §1 finding 4; ZAYROVI local ledger paths §4.2 | إبقاء المفاهيم الأربعة منفصلة. |

## 19. قرارات لا تعتمدها v0.3

لا تعتمد هذه الوثيقة: timing للحجز أو مدة expiry؛ partial-order semantics؛ رسوم consolidation/shipping؛ حقول عنوان/هاتف؛ امتلاك المنتج أو تاريخ نقل ملكيته؛ naming/final endpoint routes؛ الدمج بين `PhysicalItem` و`ArticleUnit`؛ migration لAYWEBS؛ إيقاف Arrival caller؛ أو حالة الإنتاج لأي endpoint. كل بند يحتاج صاحب قرار وتوثيقًا في Decision Register منفصلًا.

## 20. مراحل التقدم وبوابات القبول (اقتراح، لا أمر تنفيذ)

### WP02 — دليل مشترك وعقد وقرارات

تسليم WP00-B/WHS WP01 ومراجعة WHS مع مسارات/أسطر/commit/tests؛ تثبيت owner/scope، endpoint matrix، schema version، payment trigger، Arrival/Purchase Card semantics، وأكواد/ACK. **لا كود.**

### WP03 — الهوية والـMapping

اختبار inventory لمنتجات/Variants/SKU والـowner/stock scopes، collisions/retired SKUs، وربط `PhysicalItem`/`ArticleUnit` دون دمج. تصميم فقط حتى موافقة منفصلة.

### WP04 — أمن وموثوقية الرسائل

اتفاق HMAC/credentials/rotation، Inbox/Outbox، idempotency، event sequencing، retry/dead-letter/replay، payload retention، audit/privacy. لا reservation mutation قبل اجتياز هذا gate.

### WP05 — Availability pilot

استعلام read-only بمخزن/owner/SKU محدد، تحقق من freshness والـscope والتطابق مع WHS؛ لا وعد بيع ولا كتابة محلية إلى ledger الفيزيائي.

### WP06 — Reservation pilot

بعد قرارات الدفع والجزئية، اختبار reserve/reject/partial/expire/release/replay تحت owner isolation. staging فقط، ولا بيانات حريف حقيقية دون تصريح.

### WP07 — Fulfillment + Events

أوامر مقسمة حسب execution group، قبول/رفض، allocation/picking/packing/shipment events، تعدد parcels، ربطها بـorder/item دون تحويل WHS physical engine إلى CRM.

### WP08 — Legacy coexistence وHybrid

اختبار عدم التكرار عبر Arrival/Commerce Cycle، AYWEBS history/cutover، local stock + WHS stock + Procurement، reconciliation وrollback.

### معايير قبول مشتركة

1. order تجاري canonical واحد لكل checkout المعتمد، دون حذف أو فقد بيانات legacy.
2. كل Order Item له execution class وstock owner/scope موثق أو يمنع التنفيذ إذا مجهول.
3. لا تذهب أسطر LOCAL_STOCK/PROCUREMENT/UNRESOLVED إلى WHS stock fulfillment.
4. عزل warehouse مختبر في الطرفين على مستوى جميع APIs وServices؛ nullable schema refs لا تعد دليل عزل. Availability غير ملزمة حتى حجز ذري ناجح.
5. retries/replay لا تكرر الأثر داخل نفس external identity؛ اختبروا duplicate البضاعة عبر Arrival/Shipment/Purchase ومسارات legacy بمعرفات مختلفة.
6. event مخزن durable قبل ACK، وFAILED/UNMATCHED قابل للاسترجاع، ولا يتراجع aggregate sequence.
7. Hybrid allocations مجموعها لا يتجاوز كمية السطر، والسعر/الدفع لا يتكرر ولا يتغير دون consent.
8. Shipment/parcel/ExpectedArrival refs صحيحة؛ tracking لا يختلط مع Arrival shipments أو delivery المحلي، وExpectedArrival لا يعامل كاستلام فعلي.
9. metrics: acceptance/rejection/duplicate/retry/dead-letter/age of availability/event lag، reconciliation report، وrollback rehearsal.
10. يوقع أصحاب ZAYROVI وWHS على نتائج staging قبل أي rollout. وجود ملف اختبار وحده غير كافٍ.
11. Purchase Card flow لا يُعلن جاهزًا ما دام receiver غائبًا عن WHS source المراجع؛ caller ZAYROVI محفوظ للتوافق.
12. Putaway/PhysicalItem/ArticleUnit لا تتحول إلى sellable balance أو commercial reservation دون عقد/ledger وحالة قبول موثقة.

## 21. سجل التعديلات مقارنة بـv0.2 وv0.3

1. فصلت Current State عن Target Architecture بدل عرض بعض قواعد الهدف بصيغة وضع حالي.
2. أضفت حدود الأدلة: ملفا WP00-B ومراجعة WHS لم يكونا متاحين كأصول أصلية في مساحة العمل؛ claims الخاصة بهما بقيت منقولة/غير متحقق منها بدل اختراع مراجع.
3. فصلت ZAYROVI caller عن WHS receiver في جدول API؛ أزلت استنتاج أن endpoint يعمل في الإنتاج من مجرد وجود sender أو mock test.
4. صححت تعارض Arrival/Purchase Cards: Arrival callers ما زالت موجودة في ZAYROVI؛ claim إزالة receiver على WHS يسجل كـcontract drift reported/pending verification؛ لا حذف ولا تعميم.
5. وضحت أن AYWEBS يكتب Orders/Payments مستقلة حاليًا رغم وجود bridge، وأن توحيد كل القنوات هدف يحتاج cutover.
6. وثقت أن Commerce Cycle لا يصنف أسطر التنفيذ حاليًا، وأن card builder ينسخ كل order items وSKU id فارغ مع قيد card واحدة/order.
7. أضفت نموذجًا منفصلًا لـlegal ownership وcustody وstock scope وsellable authorization.
8. وسعت SKU/Variant mapping ليشمل product/variant IDs وnamespace/revision والمالك؛ وأكدت أن SKU ليس physical-unit identity.
9. قدمت security وdurable Inbox/Outbox وretry/idempotency لتصبح شرطًا سابقًا لأول Reservation pilot.
10. أبقيت `PhysicalItem` و`ArticleUnit` منفصلين، مع اشتراط ADR وجرد WHS قبل قرار لاحق.
11. أضفت أدلة ZAYROVI بملفات وأسطر؛ claims WHS لها مسار واضح لاستكمال المرجع بدل تصنيفها حقائق مشتركة.
12. فصلت FACT وERROR وRISK وRECOMMENDATION وDECISION REQUIRED، وأضفت register مرقمًا.
13. أضفت مخاطر الحجز المحلي قبل العربون والتحرير بعد حالات الشحن، وقيود event ID عالميًا وtracking-only matching.
14. أعادت الخطة ترتيب reliability/security قبل availability mutation/reservation، وحددت gates قابلة للاختبار.

### تصحيحات v0.3.1 مقارنة بـv0.3

1. أضيف Shipment Card → ExpectedArrival projection غير المعروف ومفتاح `shipment:<shipmentId>`، مع فصل projected expected receipt عن Arrival القديم وPurchase وphysical receiving.
2. رُقّيت `PhysicalItem` و`ArticleUnit` إلى WHS FACT موثقة بمراجع schema/controller؛ بقيت بيانات Production وعلاقة الربط المستقبلية غير محسومتين، ولم يحدث دمج.
3. وُصف اختلاف ingress idempotency بحسب endpoint/معرفه، وحدوده عند تعدد external IDs أو تمثيل نفس البضاعة عبر أكثر من مسار.
4. ثُبت receiver الخاص بـ`/api/v1/integrations/purchase-cards` كـ`MISSING IN WHS SOURCE` عند commit WHS المراجع؛ caller ZAYROVI لم يُحذف ولم يُعرض كتكامل فعال.
5. فُصل ZAYROVI local stock reservation عن WHS physical stock وعن WHS Putaway claim وعن Commercial Reservation المقترح.
6. أضيفت قابلية warehouse scoping في schema WHS (nullable `Station.warehouseId` و`WarehouseOrder.warehouseId`) مع عدم اعتبارها إثباتًا للعزل؛ بوابة القبول تشمل كل APIs وServices.
7. وُحدت ألفاظ حالة التكامل، وحُظر وصف نشط ومتحقق دون دليل مشترك واختبار Staging موثق.

## 22. حالة الاعتماد

هذه النسخة **v0.3.3 مسودة تصحيحية للمراجعة فقط، وليست اعتمادًا نهائيًا**. استندت الإضافات الخاصة بـWHS إلى تقرير `WP01_FINAL_CROSS_ARCHITECTURE_REVIEW_v0.3_WHS_AR.md` عند commit `8e21adb3d8f3b2d163bd190a5deff07b10b69894` وإلى مراجع schema/controller المبينة. لم يُعثر على WP00-B الأصلي أو WHS WP01 proposal منفصل في مساحة العمل/Google Drive؛ لذلك تبقى الادعاءات التي لا يغطيها تقرير المراجعة أو المرجع المذكور معلّمة كـREPORTED/UNRESOLVED، لا حقائق مضافة. لا يثبت هذا المستند Production data أو staging. لا يبدأ WP02 أو أي تنفيذ.

**لا تعديل كود، لا تعديل قاعدة بيانات، لا إنشاء API أو migration، لا تفعيل/حذف مسار، ولا بدء تنفيذ برمجي في إطار هذا المستند.**

## 23. Correction Summary

- استُكملت نتائج WHS المباشرة المتاحة من تقرير المراجعة مع repo/branch/commit محدد.
- ثبت receiver Shipment Card وسلوكه في إنشاء ExpectedArrival projection بمعرف `shipment:<shipmentId>` عند غياب Arrival، مع خطر duplicate business goods عند اختلاف المسارات أو external IDs.
- أصبحت PhysicalItem وArticleUnit حقائق schema منفصلة مع مراجع دقيقة؛ لم يُحسم الربط الفعلي في Production أو تصميم العلاقة المستقبلية.
- صنّف receiver Purchase Cards بأنه `MISSING IN WHS SOURCE` عند commit المراجع، مع إبقاء caller ZAYROVI دون حذف أو تفعيل.
- أضيف شرح منفصل لمخزون ZAYROVI المحلي، والحقيقة الفيزيائية/ledger في WHS، وPutaway claim، والحجز التجاري المقترح.
- أضيفت مراجع nullable warehouse fields وحدود دلالتها، وشُددت اختبارات العزل على APIs وServices كلها.
- ثُبتت مفردات الحالة المطلوبة وأزيل وصف نشط ومتحقق من حالات التكامل.

## 24. قائمة المواضع المعدلة في v0.3.1–v0.3.3

| الموضع | التعديل |
|---|---|
| الغلاف وحدود الأدلة | رقم الإصدار وتحديد WHS cross-review commit ومحدودية ملفات WP00-B/WHS WP01. |
| §2 | توحيد حالات PRESENT BUT NOT VERIFIED، PRESENT ON BOTH CODEBASES / STAGING NOT VERIFIED، MISSING IN WHS SOURCE، PROPOSED؛ إزالة نشط ومتحقق. |
| §4.5 | إضافة WHS facts: Shipment→ExpectedArrival، PhysicalItem/ArticleUnit، Product mapping، ledger gap، Purchase Cards receiver missing، وwarehouse scoping. |
| §5 | فصل caller/receiver؛ تصحيح Arrival Customer Cards وShipment Cards وPurchase Cards؛ إضافة expected arrival/idempotency risk. |
| §8 | إضافة WHS Product uniqueness/no Variant model وExpectedArrivalItem optional refs. |
| §9 | ترقية PhysicalItem/ArticleUnit إلى FACT مع production relation pending وعدم الدمج. |
| §13 | فصل local reserve، WHS physical stock، Putaway claim، وCommercial Reservation المقترح. |
| §15 | توضيح idempotency path-specific ومخاطر تعدد المعرفات. |
| §16 | تصحيح تعارض Arrival/Shipment/Purchase Card وتسجيل duplicate-goods risk. |
| §17 | إضافة مراجع الحقول الاختيارية وشروط اختبار isolation في كل APIs وServices. |
| §18 | إضافة سجل F-07..F-09 وE-04 وR-05..R-06؛ تحديث الأدلة/الحالة. |
| §20 | توسيع acceptance gates لduplicate goods وExpectedArrival وisolation وغياب Purchase Cards receiver. |
| §21 | الإبقاء على سجل v0.3 مقابل v0.2 وإضافة سجل التصحيحات السبعة لـv0.3.1. |
| §§22–30 | تحديث حالة الاعتماد؛ إضافة Correction Summary وChange Map والمسائل غير المحسومة؛ توثيق Correction Log v0.3.2 في §26 وتأكيد الحفاظ على المحتوى في §27؛ إضافة Correction Log v0.3.3 في §28، وتقرير تحقق Markdown للجداول وcode fences في §29، وتأكيد الحفاظ على محتوى v0.3.2 في §30. |

## 25. نقاط بقيت غير محسومة (DECISION REQUIRED / EVIDENCE PENDING)

1. WP00-B الأصلي وWHS WP01 proposal منفصل غير متاحين كملفات في مساحة العمل؛ يلزم إرفاقهما لتثبيت أي نتائج أخرى غير المذكورة في cross-review.
2. العلاقة الفعلية بين PhysicalItem وArticleUnit في بيانات Production، creators/readers/writers، وحاجة الربط مستقبلًا.
3. business identity موحدة للبضاعة عبر Arrival Customer Card وShipment Card وPurchase/receiving؛ `shipment:<shipmentId>` لا يحسم dedupe متعدد المسارات.
4. عتبة eligibility التجارية للحجز، مدة الحجز وexpiry/release، والـpartial order/refund semantics.
5. إن كان WHS Putaway ينشئ سجلًا موحدًا أو يحقق inventory balance/sellable state، وما دليله التشغيلي على مستوى production.
6. تكامل Purchase Cards البديل: لا receiver في WHS source المراجع؛ التصميم/المسار المستقبلي غير معتمد.
7. مدى enforcement لـwarehouse isolation على كل APIs/Services، ووجود records/deployments فعلية لفرنسا وتونس.
8. staging end-to-end لكل caller/receiver، auth/ack/retry/reconciliation وبيانات الإنتاج؛ لم تُثبت في هذه الوثيقة.
9. معاني/أكواد idempotency المحددة لكل ingress route، والاحتفاظ بالرسائل وإعادة معالجة الفشل عبر الأنظمة.

لا يحسم هذا الإصدار أي نقطة أعلاه، ولا يطلق WP02 أو تغييرات تنفيذية.


## 26. Correction Log — v0.3.2

1. **§5 — AYWEBS:** استُبدل وصف `PRESENT BUT NOT VERIFIED` بوصف مستقل `NOT IMPLEMENTED / DISABLED`، مع التصريح بأن المسارات المحلية المعطلة ليست تكاملًا قائمًا مع WHS.
2. **§4.5 و§5 — Purchase Cards status wording:** ثُبت `MISSING IN WHS SOURCE` بوصفه الحالة الرسمية، وجُعل `RECEIVER PENDING` توضيحًا تابعًا لا جزءًا من اسم الحالة. لم يتغير الاستنتاج بغياب receiver في مصدر WHS المراجع.
3. **§6 و§8 — Markdown fences:** وُحّدت delimiters لمخططات النص إلى أسوار Markdown قياسية متوازنة من ثلاثة backticks، دون تغيير محتوى المخططات.
4. **كل الجداول — Markdown validity:** فُحصت صفوف الجداول وعناوينها وفواصلها لتتوافق أعداد الأعمدة؛ لم يتغير محتوى الخلايا أو القرارات.
5. **§4.4 — Inbound terminology:** صُحح الوصف من `inbound caller/receiver` إلى `inbound receiver`، لأنه المسار الوارد إلى ZAYROVI.

## 27. تأكيد الحفاظ على محتوى v0.3.1

لم يُحذف أي قسم أو حقيقة أو مرجع أو قرار مفتوح من v0.3.1. اقتصر التغيير على تعديلات الصياغة المحددة في Correction Log، تحديث رقم النسخة حيث يشير إلى النسخة الحالية، وتوحيد delimiters في مخططي §6 و§8؛ وأُضيف هذا السجل دون استبدال أو اختصار للمحتوى السابق. جميع مسائل Decision Register والمسائل غير المحسومة بقيت كما هي.

**نطاق العمل: توثيقي فقط — لم تُعدّل شيفرة أو قاعدة بيانات أو API أو إعدادات، ولم يُحذف أو يُفعّل أي مسار، ولم يبدأ WP02.**


## 28. Correction Log — v0.3.3

1. **§5 — Purchase Cards status:** فُصلت الحالة الرسمية `MISSING IN WHS SOURCE` عن التوضيح `RECEIVER PENDING`؛ بقيت حالات التكامل الأخرى دون تغيير.
2. **§6 و§8 — Code fences:** فُحص ملف Markdown الأصلي مباشرة؛ كانت الأسوار بالفعل من ثلاثة backticks ASCII ومتوازنة، فتم تأكيد صحتها دون تغيير محتوى المخططات أو استبدال الرموز.
3. **ملف Markdown الأصلي — الجداول:** فُحصت الجداول السبعة في ملف `.md` مباشرة للتأكد من تطابق عدد الأعمدة وصحة صفوف العناوين والفواصل؛ لم يُحذف أو يُختصر محتوى خلاياها.
4. **§24 — خريطة التعديلات:** أُبقيت جميع صفوف الخريطة السابقة وأُحدث نطاق الصف الأخير من §§22–25 إلى §§22–27 ليشمل §26 و§27.
5. **الغلاف و§22:** رُفع رقم النسخة الحالية إلى v0.3.3 مع إبقاء حالة المراجعة فقط وعدم الاعتماد.

## 29. تقرير تحقق Markdown من الملف الأصلي

تم التحقق من الملف `docs/design/zayrovi-unified-commerce-whs-master-v0.3.3.md` مباشرة، لا من مظهر Google Docs: 

- **Code fences:** أربعة delimiters في الملف، متوازنة ككتلتين؛ كل delimiter هو بالضبط ثلاثة رموز ASCII backtick (U+0060). كتلة §6 عند السطرين 125 و138، وكتلة §8 عند السطرين 184 و189. لا توجد fences إضافية أو بدائل Unicode.
- **الجداول:** سبعة جداول، بإجمالي 87 صفًا شاملًا صفوف العناوين والفواصل. أعداد الأعمدة بالتتابع: 4، 4، 3، 3، 2، 5، 2. لكل جدول عنوان وصف فاصل Markdown صالح، وكل صفوفه لها العدد نفسه من الخلايا.
- **الخلاصة:** اجتازت الجداول وcode fences تحقق البنية في ملف Markdown الأصلي؛ لم يعتمد هذا الفحص على عرض Google Docs.

## 30. تأكيد الحفاظ على محتوى v0.3.2

لم يُحذف أو يُختصر أي قسم أو حقيقة أو مرجع أو قرار مفتوح من v0.3.2. اقتصر الفرق على فصل توضيح حالة Purchase Cards في §5، تحديث رقم النسخة الحالية، تعديل عنوان §24 وآخر صف في خريطته كما طُلب، وإضافة هذا السجل وتقرير التحقق. لا تغييرات على Decision Register أو أي قرار معماري/تجاري.

**نطاق العمل: توثيقي فقط — لا تعديل للكود أو قاعدة البيانات أو APIs أو الإعدادات، ولا تفعيل أو حذف مسار، ولا بدء WP02.**
