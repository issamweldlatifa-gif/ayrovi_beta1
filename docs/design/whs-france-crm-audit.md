# تقرير تقني — مراجعة CRM وتجهيز تكامل WHS France

**أمر المالك 09/12/2026** (نُفِّذ من طرف مطوّر ZAYROVI): «نريد البدء في تطوير دورة الشراء والاستقبال والتتبع بين ZAYROVI CRM وWHS France — قبل أي تعديل، مراجعة تقنية معمّقة للوضع الحالي».

**حدود هذا التقرير (الخطوط الحمراء محترمة حرفياً)**: صفر تعديل كود · صفر حذف/استبدال نظام · صفر هجرة قاعدة بيانات · صفر تطوير API جديد. كل ما يلي مستخرج من فحص فعلي للكود والمخططات والمسارات في `95ec443` — لا افتراضات.

---

## 1. الوضع الحالي الفعلي — خريطة الأنظمة

الاسم «CRM» في المشروع يحمل **ثلاث طبقات متجاورة لا ثلاثة أسماء لنظام واحد**، فوق نواة تجارة رابعة:

| الطبقة | الموقع | دورها الفعلي | حالتها |
|---|---|---|---|
| **CRM 360 علائقي** | `src/crm/` (15 ملف) → `/api/admin/crm` | parties (CUSTOMER/PARTNER/SUPPLIER/PROSPECT) · contacts · relationships · activities · tasks · notes · issues · timeline · dashboard — بصلاحيات `erp_role_permissions` وaudit موحّد | يعمل |
| **Arrival CRM تشغيلي** | `src/arrival-ingestion/` (20 ملف) → `/api/admin/arrival-ingestion` (46 مساراً) | crm_arrivals → crm_arrival_clients (عميل حقيقي من `customers`) → sources (SHA-256) → استخراج AI → crm_extracted_products → تصنيف ضد crm_categories → CONFIRMED، ثم **إرسال بطاقات للمستودع** | يعمل (+تكامل صادر) |
| **Purchasing ERP (P2.3)** | `src/purchasing/` (9 ملفات) → `/api/admin/purchasing` | suppliers → purchase_orders → goods_receipts → حركات Stock — ترقيم من erp_sequences، صلاحيات ERP، audit موحّد | يعمل |
| **نواة التجارة** | `src/db/database.ts` · `src/api/routes.ts` · `src/admin/routes.ts` · `src/customer/routes.ts` | customers/orders/order_items/payments/delivers + zsourcing_orders | يعمل |

**نقطة مركزية**: يوجد **تكامل مستودع قائم فعلاً** (`crm_warehouse_dispatches` + `crm_shipment_dispatches`): إرسال server-to-server إلى `{WAREHOUSE_API_URL}/api/v1/integrations/arrivals/customer-cards` و`/arrivals/shipments` مع Idempotency-Key وحالات READY_TO_SEND→SENDING→SENT/SEND_FAILED وattempts وhttp_status وwarehouse_arrival_id/warehouse_shipment_id. مفاتيح `WAREHOUSE_API_URL`/`WAREHOUSE_API_KEY` معرّفة في `.env.example` (فارغة حالياً). **هذا هو حُزّام التكامل الجاهز الذي يُبنى عليه WHS France — لا من الصفر.**

---

## 2. بطاقة الشراء — ثلاث بطاقات فعلية (وهذا جزء من المشكلة)

### أ. أمر الشراء الداخلي `purchase_orders` (الأقرب لـ«بطاقة الشراء»)
- **الإنشاء**: POST `/api/admin/purchasing/orders` — supplier إلزامي، أسطر بمنتج/متغير/كمية/تكلفة، ترقيم `PO-YYYY-NNNNN` من `erp_sequences` (Supplier=SUP، Reception=RCV).
- **التحديث**: دورة DRAFT→SUBMITTED→APPROVED→PARTIALLY_RECEIVED→RECEIVED (+CANCELLED) — «approve» = حق إنفاق منفصل عن «write»؛ **الاستقبال الجزئي مدعوم أصلاً** (reception جزئية طبيعية، over-receipt مرفوض، الضرر يُستقبل ثم يُخرج بحركتين)، ولا شيء يُحسب ويُخزَّن — الكميات المتبقية قراءة على `goods_receipt_lines` (مصدر حقيقة واحد).
- **الربط بالوصولات**: `purchase_orders.arrival_id` و`goods_receipts.arrival_id` → `crm_arrivals` (ON DELETE SET NULL — إضافي بلا مساس بجداول CRM).

### ب. طلب الشراء من الحريف `zsourcing_orders` («Demandes clients»)
- **الإنشاء**: الحريف من التطبيق `POST /api/zsourcing/orders` (جلسة إلزامية) — الأسطر التالفة تُسقط، اليوان يُحوَّل بالدينار على الخادم بسعر صرف مختم (`fx_tnd_per_cny`).
- **المحتوى**: request_id · buyer_id/label/email/phone · note · **lines_json**: offerId, title, **productUrl** (رابط 1688), **imageUrl**, variantImage, variantLabel, **skuId**, color, size, quantity, moq, unitPriceCny, lineTotalCny, supplier · total_cny/tnd.
- **الحالة**: `NEW` حصراً — **لا دورة حياة بعد الإنشاء، لا تحديث حالة، لا جسر لأمر شراء ولا لطلبية تجارية**. الفريق يراها قراءةً فقط في تبويب «Demandes clients (CRM)» (GET `/api/admin/zsourcing/orders`, guard `commerce:read`).

### ج. طلبيات التجارة `orders`
- CREATED→AWAITING_DEPOSIT→AWAITING_PAYMENT_VERIFICATION→CONFIRMED→PREPARING→SHIPPED→IN_TRANSIT→OUT_FOR_DELIVERY→DELIVERED (+CANCELLED) — انتقالات محراسة في `/api/admin/orders/:id/status`، سجل كامل في `order_status_history`، إشعارات `customer_notifications` (نوع SHIPPING).

**الخلاصة الجوهرية**: دورة الشراء الحقيقية بين الحريف والفريق (طلب → شراء من التاجر → وصول للمستودع → تتبع → تسليم) **مقطوعة إلى ثلاث جزر لا يعرف بعضها** — zsourcing_orders جامدة في NEW، وpurchase_orders تعيش في عالمها، وorders تظهر عند الفاتورة والتسليم فقط.

---

## 3. جرد الهويات والمعرّفات (فحص فعلي عموداً عموداً)

| المعرف المطلوب | الوضع الفعلي في الكود | الحكم |
|---|---|---|
| **Customer ID** | مزدوج: `customers.id` (هوية التجارة — تستعمله orders.customer_id وcrm_arrival_clients.customer_id وzsourcing buyer_id) + `customer_accounts.id` (حسابات الدخول OAuth/OTP) + `crm_parties.id` (علائقي، غير مربوط بالتجارة) | موجود لكن **مفكّك على ثلاثة كيانات** |
| **ZAYROVI Order ID** | `orders.id` (UUID) + `order_number` فريد للعرض | ✓ موجود ومستقر |
| **Purchase ID** | `purchase_orders.id` + `po_number` (PO-YYYY-NNNNN)؛ وzsourcing_orders.id بلا رقم بشري متسلسل | ✓ موجود (طبقة الشراء الداخلي) |
| **Merchant Order ID** | **غير موجود إطلاقاً** — لا عمود ولا كيان في أي جدول. موجود كتصور فقط في `docs/design/commerce-core-design.md` §7 (Master/Sub-Order/Fulfillment/Shipment) غير المنفّذ | ✗ **الفجوة الأولى** |
| **Merchant Transaction ID** | غير موجود كمعرّف تاجر. الأقرب: `payment_transactions.provider_reference` (مرجع بوابة الدفع konnect/stripe، فريد لكل provider) و`payments.gateway_payment_ref` — هذه هويات **تحصيل من الحريف** لا **دفع للتاجر** | ✗ **الفجوة الثانية** |
| **Tracking Number** | ثلاثة مواضع **غير متحدة**: (1) `deliveries.tracking_number`+carrier+url — طرد واحد لكل طلبية (UNIQUE)؛ (2) `orders.tracking_code` عمود مستقل قديم على الطلبية نفسها؛ (3) `crm_shipments.tracking_number` بطاقات شحن عالم crm_arrivals | موجود لكن **مجتزأ** |

---

## 4. ربط المنتجات/الكميات/الصور/روابط الشراء بالبطاقات

| الأسطر في | صورة | رابط شراء | SKU/متغير | كمية |
|---|---|---|---|---|
| `order_items` | ✓ image_url | ✓ source_url + reference_url + source_platform | variant + requested_size/color | ✓ |
| `zsourcing_orders.lines_json` | ✓ imageUrl + variantImage | ✓ productUrl | skuId + color/size + moq | ✓ |
| `purchase_order_lines` | ✗ لا شيء | ✗ لا شيء | product_id/variant_id + description نصي | ✓ |
| `crm_extracted_products` | ✗ (الأصول في arrival_sources) | ✗ | sku/reference + color/size | ✓ |

**لا جسر بين الأربعة**: طلب الحريف لا يتحوّل إلى أمر شراء (الصور والروابط وskuId تُنسخ يدوياً خارج النظام)، وأمر الشراء لا يحمل روابط التاجر، والاستقبال في purchasing لا يُحدّث أي طلبية حريف.

---

## 5. تعدد أرقام التتبع لعملية شراء واحدة

- `deliveries.order_id TEXT NOT NULL UNIQUE` — **قيود بنيوية تمنع طرداً ثانياً لنفس الطلبية**؛ تحديث التتبع عبر PUT `/api/admin/orders/:id/delivery` (carrier/tracking_number/tracking_url محراسة: SHIPPED يتطلب ناقلاً ورقماً، تغيير الناقل يصفّر الرابط القديم).
- `crm_shipment_cartons` يدعم طروداً متعددة (CTN-YYYY-NNNNNN + QR/barcode) **لكن داخل عالم crm_arrivals** — غير مربوط بطلبيات الحرفاء.
- التصميم المستقبلي الموثّق (`commerce-core-design.md` §7.1) يعالج هذا صراحة («Sub-Order ≠ Shipment»، شحنة تجمع أصناف فرعيات، نقطة `/warehouse/items/:id/consolidate`) — **موثّق وغير منفّذ**؛ نقاط aywebs PHASE 7 (warehouse/consolidate) حالياً stubs `notImplemented`.
- **الحكم**: تعدد الطرود على طلبيات الحرفاء غير مدعوم اليوم، وتغيّر رقم تتبع (إعادة شحن/ناقل بديل) يعني استبدال القيمة الواحدة — لا تاريخ (التاريخ الوحيد هو ملاحظات status history والإشعارات).

---

## 6. دورة حياة الشراء — ما يعمل وما ينقصها

| الكيان | الحالات | ينقصها |
|---|---|---|
| purchase_orders | DRAFT→SUBMITTED→APPROVED→PARTIALLY_RECEIVED→RECEIVED/CANCELLED + receipts DRAFT/POSTED/DISCARDED | لا شراء فعلي عند التاجر (لا رقم طلبية تاجر، لا دفعة للتاجر، لا حالة «مُشترى») بعد APPROVED |
| zsourcing_orders | NEW فقط | كل شيء بعد الوصول: عرض سعر، شراء، وصول مستودع، شحن |
| crm_shipments | DRAFT/CONFIRMED + tracking_status نصي حر | لا دورة استقبال مرتدة من المستودع |
| warehouse/shipment dispatches | READY_TO_SEND→SENDING→SENT/SEND_FAILED | **لا حلقة رجوع**: لا تأكيد استقبال، لا أحداث حالة واردة، لا إعادة إرسال مجدولة (يدوي من UI) |
| orders | دورة كاملة حتى DELIVERED | تُحدَّث يدوياً من الفريق — لا تغذية من المستودع ولا من التاجر |

---

## 7. جرد واجهات API — ما يُعاد استخدامه لتكامل WHS France

**قابلة لإعادة الاستخدام مباشرة (جاهزية حقيقية)**:
1. **نموذج الإرسال للمستودع** (`warehouseDispatchService`/`shipmentDispatchService`): idempotency-key ثابت (card_id)، حالات إرسال، attempts/http_status/error_code، payload_summary للتدقيق، فصل 502 خارجي عن 401 جلسة. أي تدفق جديد مع WHS France يبدأ من هذا النمط.
2. **erp_sequences**: ترقيم سنة-النطاق لأي كيان جديد (SHW-…، WHS-…).
3. **erp_role_permissions + requireAdmin + audit_logs**: حرس وصلاحيات وتدقيق موحّد — لا نظام ثانٍ.
4. **DHL read** (`shipping/dhlRead.ts`): نموذج قراءة ناقل خارجي محمية (مفتاح env، bounded response، rate limit، MFA+connection guard) — نفس النمط لأي API تتبع.
5. **دورات الحالة المحراسة** (admin orders status transitions + order_status_history) ونموذج الاستقبال الجزئي في purchasing — قواعد الاستقبال الجزئي مُجرَّبة.
6. **customer_notifications + تفصيل الطلبية للتطبيق** (`/api/customer/account/orders/:id` يعرض delivery.tracking*) — قناة إبلاغ الحريف جاهزة.

**المسارات الكلية المرصودة**: عامة/حريف: /api/checkout · /api/cart/* · /api/customer/auth/* · /api/customer/account/orders* · /api/zsourcing/* · إدارة: /api/admin/{orders,crm,arrival-ingestion,purchasing,inventory,aywebs,core,finance,connections,back-office,governance,zsourcing/orders} — بلا أي مسار **داخل** (inbound) لكيان خارجي.

**غير موجود ويجب بناؤه لاحقاً** (لا يُبنى اليوم): بوابة أحداث واردة من WHS France، كيان طرود متعددة، هويات التاجر، مفهوم عدة مستودعات.

---

## 8. تدفق الطلبات والتحديثات بين التطبيق وCRM (كما هو فعلاً)

```text
حريف (تطبيق) ──POST /api/checkout (sessionId)──► orders ──► تحديث يدوي من الفريق (admin console)
     │                                              │
     └──POST /api/zsourcing/orders──► zsourcing_orders (NEW جامد) ──► قراءة الفريق فقط
                                                    │
فريق (admin) ──CONFIRMED──► crm_arrival_clients ──send──► WAREHOUSE_API_URL (صادر فقط)
                                                    │
حريف ◄──GET /api/customer/account/orders/:id (delivery.tracking*) + notifications── الخادم
```

**كل تحديث تتبع أو حالة يدوي حصراً من الفريق** — المستودع والتاجر مصدران صامتان اليوم.

---

## 9. المبادئ المعمارية للمالك مقابل الواقع المرصود

| مبدأ المالك | الواقع في الكود | الحكم |
|---|---|---|
| CRM الوسيط الوحيد | ثلاث طبقات CRM + نواة تجارة؛ الوسيط الفعلي بين التاجر/المستودع/الحريف **غير موجود بعد** | فجوة بنيوية (هذه هي مهمة التكامل) |
| WHS لا يتصل بالتطبيق | صفر مسار دخل خارجي — محقق فعلياً | ✓ محترم بنيوياً |
| CRM مصدر بيانات الحريف والشراء | الهوية مفككة (customers/accounts/parties/buyer_id) | يحتاج توحيداً قبل التكامل |
| Tracking مفتاح تعريف لا بديل هوية | deliveries تابعة للطلبية ✓ لكن orders.tracking_code وcrm_shipments مساران موازيان | خطر خلط فعلي |
| استقبال جزئي وتعدد طرود | الجزئي مدعوم في purchasing ✓؛ تعدد الطرود على الطلبيات ممنوع بنيوياً (UNIQUE) | ✗ يحتاج جدولاً جديداً |
| استقلالية الشراء وعدم خلط الحرفاء | zsourcing يحفظ buyer_id ✓؛ crm_shipments تجمع أسطر arrivage بلا ربط طلبية | خطر خلط عند التتبع |
| التوسع لمستودعات متعددة | `WAREHOUSE_API_URL` مفردة في env — تصميم أحادي المستودع | ✗ لا مفهوم مستودعات |

---

## 10. المشاكل والتعارضات المحتملة (مرتبة بالخطورة)

1. **فجوة هوية التاجر**: بلا Merchant Order/Transaction ID، ما اشتراه الفريق فعلاً من 1688/التاجر خارج النظام — WHS France سيتلقى بطاقات بلا مرجع شراء يعاد تتبعها إليه.
2. **تعارض التتبع المزدوج**: `orders.tracking_code` و`deliveries.tracking_number` — أي تكامل يكتب أحدهما سينتج شاشة تعرض قيمتين.
3. **UNIQUE على deliveries** يمنع تعدد الطرود بنيوياً — أي دعم يتطلب جدولاً جديداً (هجرة إضافية لا تعديل قائم).
4. **zsourcing lines_json**: أسطر بلا FK ولا استعلامية SQL — ربطها لاحقاً بأوامر شراء أو طرود يتطلب تحليلاً في التطبيق لا في القاعدة.
5. **هوية مفككة**: customers/accounts/parties/buyer_id — خلط بطاقات WHS France بحريفٍ خاطئ وارد إن لم تُوحَّد القناة الرسمية (customers.id).
6. **crm_shipments بلا ربط بالطلبيات**: بطاقة شحن تُبنى حول arrivage ولا تعرف أي طلبية حريف تسلّمها.
7. **إدخال تتبع يدوي مكرر**: نفس الرقم قد يُدخل في deliveries وبطاقة شحن دون تزامن.

---

## 11. النقاط العمياء (لم تُطرح في الأمر وتستوجب قراراً)

1. **لا جدول أحداث تكامل واردة ولا idempotency دخل** — عند فتح قناة WHS France، إعادة إرسال نفس الحدث ستنتج ازدواجه (نموذج الإرسال الصادر يحمي نفسه بالتكرار؛ الداخل لا يوجد أصلاً).
2. **لا توقيع طلبات (HMAC) ولا دوران مفاتيح** — WAREHOUSE_API_KEY سرّ ثابت واحد بلا تسجيل دوران؛ التكامل القادم يجب أن يولد بمصافحة أقوى من اليوم الأول.
3. **لا مفهوم طرد تجميعي على مستوى الحريف** — التصميم §7.1 يسمح بشحنة تجمع فرعيات، لكن لا كياناً يجمع طلباتِ حريفٍ واحد في طرد واحد عند الاستقبال الجزئي المتعدد.
4. **لا SLA ولا last_synced_at** مع المستودع — انقطاع طويل لا يُكتشف إلا يدوياً.
5. **التسوية المالية لليوان**: fx مختم في zsourcing وcurrency+exchange_rate في PO — لا تسوية بين المدفوع للتاجر والتكلفة الفعلية عند الفاتورة النهائية (قرار مالي مستقبلي وليس تقنياً فقط).
6. **إعادة الإرسال يدوية**: attempts تُحفظ لكن لا مجدولة retry — عند فتح WHS France الفعلي سيتحول هذا إلى عبء يدوي.
7. **تجزئة الحرف الواحد**: نفس الحريف قد يظهر بbuyer_id مختلف إن غيّر جلسة — قناة الهوية الرسمية يجب أن تُثبت قبل أول تدفق WHS.

---

## 12. التوصيات التقنية (مرتبة — لا تنفيذ في هذه الجولة)

1. **الجسر zsourcing → purchasing أولاً**: أعمدة سطرية إضافية (additive فقط) على أسطر الشراء الداخلي: source_url/image_url/sku_id/merchant_order_ref — ثم زرّ تحويل «طلب حريف → أمر شراء» ينسخ الأسطر. هذه أكبر فجوة وأقلها تكلفة.
2. **كيان هوية التاجر**: جدول `merchant_orders` (po_line_id · merchant_order_ref · merchant_transaction_ref · supplier) — يجيب مباشرة عن معرفي Merchant المطلوبين ويبقى خارج كل الجداول القائمة.
3. **جدول طرود جديد** `order_parcels` (order_id · tracking_number · carrier · url · status · timeline JSON) بدل كسر UNIQUE — deliveries تبقى كما هي، والتطبيق يقرأ الجديد لاحقاً.
4. **بوابة دخل موقّعة** `/api/v1/integrations/warehouse/events` بـHMAC + جدول `integration_inbound_events` (idempotency + payload hash) — أحداث: shipment.created/updated · parcel.received · tracking.updated. نموذج dispatches القائم هو المرآة الجاهزة.
5. **توحيد قناة الهوية**: customers.id هوية الحريف الرسمية الوحيدة في كل تدفقات WHS؛ parties/buyer_id تُربط إليها (FK إضافي) ولا تُستبدل.
6. **جدول warehouses** (id · code · api_url · key_ref) عند قرار تعدد المستودعات — لاحقاً، لا الآن.
7. **دورة حياة zsourcing_orders** عبر جدول حالات/أحداث إضافي (لا تعديل العمود القائم): NEW→QUOTED→PURCHASED→IN_WAREHOUSE→SHIPPED→DELIVERED.
8. **ترتيب التنفيذ الآمن عند إذن المالك**: (1) الجسر + هويات التاجر → (2) بوابة الدخل الموقّعة → (3) تعدد الطرود → (4) تعدد المستودعات. كل خطوة additive بلا مساس بالأنظمة القائمة — نفس قواعد P2.3 (إضافي فقط، لا شيء محسوب مخزّن، ترقيم من erp_sequences، صلاحيات ERP، audit موحّد).

---

*فُحص كل ما سبق من الملفات الفعلية: `src/db/database.ts` (المخطط) · `src/purchasing/*` · `src/crm/*` · `src/arrival-ingestion/*` · `src/zsourcing/*` · `src/shipping/*` · `src/admin/routes.ts` · `src/customer/routes.ts` · `src/api/routes.ts` · `src/server.ts` · `shared/shippingTracking.ts` · `client/src/admin/*` · `apps/mobile/src/api/*` · `docs/design/commerce-core-design.md`.*
