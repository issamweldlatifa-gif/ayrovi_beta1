# ZAYROVI — عقد CRM–WHS متعدد القنوات (Multi-Channel Commerce & Inventory Fulfillment)

**النوع**: دراسة معمارية وتكاملية فقط — **لا تعديل كود ولا قاعدة بيانات** في إطارها.
**المرجع**: أمر المالك 11/12/2026 (توسعة عقد CRM–WHS لكل قنوات التجارة) + الحاكمية المعمارية الملزمة.
**الحالة المودعة**: الوحدة `src/commerce-cycle/` (WP01–WP10) مودعة بـ `3342bbe` — التطوير الداخلي مستمر ولا تتوقف هذه الدراسة شيئاً منه.
**قاعدة قراءة الأدلة**: كل سطر «موجود فعلياً» مرتبط بمسار ملف ورمز موثَّق في هذا المستودع. ما لم يُوثَّق هنا لا يُفترض وجوده — لا في ZAYROVI ولا في WHS.

---

## 0. الحاكمية: منظومة واحدة، مشروعان برمجيان

| | **مشروع ZAYROVI** (هذا المستودع) | **مشروع ZAYROVI WHS** (مستودع منفصل) |
|---|---|---|
| المسؤولية | Commerce Core، CRM، الحريف، الطلبات، الشراء والتوريد، التجار، قنوات البيع، تواصل تطبيق الحريف | العمليات المادية: المخزون الفيزيائي، القطع، الاستقبال، التخزين، الانتقاء، التغليف، الإرسال، النقل بين المستودعات |
| يملك | الهويات التجارية، الأسعار والدفع، دورة الشراء، البطاقات، الطرود (سجل التتبع)، سجل الأحداث الموحد | on-hand الفعلي، الحجز الفيزيائي، تسلسل القطع، محطات الاستقبال والانتقاء، مستودعات ومحطات متعددة |
| **ممنوع فيه** | **أي محرك مستودع موازٍ يكرر وظائف WHS** — المستودع الفيزيائي موجود في مشروع منفصل ولا يُبنى داخلياً | أي CRM موازٍ، أي نظام تجارة/طلبات موازٍ |

قواعد ملزمة (تذكير بأمر المالك):
1. CRM هو **الوسيط الوحيد** بين تطبيق الحريف وWHS — لا اتصال مباشر تطبيق↔WHS.
2. **WHS Core واحد** يخدم كل المستودعات والبلدان (France/Tunisia/مستقبلية) — تطبيق WHS واحد، مستودعات ومحطات مستقلة بعزل صلاحيات وبيانات.
3. لا تكرار هويات ولا دورات عمل دون عقد يحدد **ملكية كل معلومة** (§6).
4. استقلال المستودعات البرمجي وفرق التطوير **لا يعني** استقلالاً وظيفياً — التكامل بالعقد الذي تحدده هذه الوثيقة.
5. كل ما هو «طرف WHS» في هذا العقد يُوثَّق ويُنفَّذ **داخل مشروع WHS** — جانب ZAYROVI يضيف المرسِم/المستقبِل والمرايا فقط.

---

## 1. جرد الواقع بالأدلة (ZAYROVI)

### 1.1 Commerce Core القائم — لا يُمس
| الدليل | الموضع | الدلالة |
|---|---|---|
| سلة واحدة لكل القنوات | `src/db/database.ts:902-929` (`cart_items`) | أسطر catalog (`external_id='catalog-<productId>'`) وأسطر مصدر خارجي في نفس السلة |
| إضافة منتج catalog للسلة | `src/catalogue/cartAdd.ts:11-60` | حارس `OUT_OF_STOCK` (409 سطر 19)، `inspectCatalogueSale` بحد كمية، سعر TND نهائي |
| Checkout واحد | `src/api/routes.ts:533+`، إنشاء الطلبية `src/db/database.ts:3788-3816` | عربون، `PENDING_SELECTION`/D17، حارس متغيرات المصدر (`inspectVariantOrder`, NO_CONTRACT) |
| `orders.source` نص حر | `src/db/database.ts:202` | أصل القناة ( provenance ) — **ليس** تصنيف تنفيذ |
| `order_items` أسطر حرة | `src/db/database.ts` (INSERT 3816) | بلا FK منتج: الأسطر تحمل المصدر والرابط والصورة والمتغيرات |
| deliveries التونسي | `order_id UNIQUE` | آخر ميل في تونس — لا يُكسر قيده (مثبت باختبار WP10) |

### 1.2 الكتالوج وSKU
| الدليل | الموضع | الدلالة |
|---|---|---|
| `products` | `src/db/database.ts:128-155` | `stock_status` AVAILABLE/LIMITED/OUT_OF_STOCK — **ميتاداتا عرض** تُحدَّث محلياً (`syncStockStatus`) |
| `catalogue_variants.sku UNIQUE` | `src/catalogue/bootstrap.ts:47-60` | **سجل SKU تجاري موجود فعلياً** — المرجع الوحيد الذي سيتخاطب به WHS (verbatim، لا ربط بالأسماء) |

### 1.3 المخزون الداخلي المحلي (ERP) — وليس مستودع WHS
| الدليل | الموضع | الدلالة |
|---|---|---|
| `inventory_stock_items` (منتج/متغير/موضع/كمية) | `src/inventory/bootstrap.ts:35-54` | دفتر محلي ERP لمخزون ZAYROVI المملوك — ليس محرك المستودع الفيزيائي |
| حركات idempotent | `src/inventory/bootstrap.ts:73-100` (فهرس `idempotency_key` الشرطي) | `recordMovement` هي البوابة الوحيدة للكتابة |
| **حجز عند إنشاء الطلبية** | `src/catalogue/localSale.ts:95-133` مستدعى من `createOrderFromCart` (`database.ts:3815`) | حركات `ORDER_RESERVATION` بمفاتيح `reserve:<orderId>:<itemId>:<stockId>` — **آلية حجز قائمة فعلاً** |
| إفراج عند الإلغاء | `localSale.ts:136-165`، مستدعى من `src/admin/routes.ts:2082` | إفراج مرة واحدة بحركة `ORDER_CANCELLATION` |
| سطح إداري محروس | `src/admin/routes.ts:592-594` (`/api/admin/inventory/*`, مصفوفة `inventory:*`, P2.2) | إدارة المخزون المحلي داخل ERP |

**موضع هذا الدفتر في العقد**: يبقى ما هو عليه — دفتر ERP المحلي لمخزون ZAYROVI الممسوك محلياً. لا يُوسَّع ليصبح محرك مستودعات، ولا تُحسب منه توفرات WHS (§3، §6).

### 1.4 قنوات الاستحواذ (النوع A)
| القناة | الدليل | الحالة |
|---|---|---|
| Z Lens | خدمات zayrovix (`src/zayrovix/services/lensCache`)، أسطر سلة بلا عقد متغير (NO_CONTRACT)، `price_token` موقَّع | موجودة — أسطرها procurement بطبيعتها |
| AYWEBS عبر Z Lens / AYWEBS Direct | `src/aywebs/*` كامل: `ayweb_orders` (`purchase_status`)، `ayweb_purchase_requests`، روابط (`link_type` بما فيها `WORKER_PACKAGE`)، جسر السلة/الدفع `src/aywebs/zayroviBridge.ts:66+` | موجودة؛ أتمتة الشراء `purchase_mode` افتراضها `NOT_IMPLEMENTED` (`schema.ts:127`) → **قيد التطوير** |
| Z Sourcing | `src/zsourcing/orders.ts:22,123,195` — `zsourcing_orders` (حالة NEW جامدة، lines_json) | موجودة — طلبات توريد تُقرأ إدارياً (قراءة فقط اليوم) |
| الشراء من التاجر (B2B) | `src/purchasing/` — suppliers, purchase_orders(+lines), goods_receipts(+lines) | موجودة — دورة شراء ERP ببطاقة استلام |

### 1.5 Commerce Cycle (WP01–WP10 — مودع 3342bbe)
`src/commerce-cycle/`: بطاقات شراء من الطلبية (`purchase_cards`+lines+events)، طرود `order_parcels` متعددة بتاريخ تتبع فتري، إرسال صادر idempotent (`POST {whs}/api/v1/integrations/purchase-cards`, `x-api-key`, `Idempotency-Key=card_<id>`, `whsDispatch.ts`)، بوابة واردة HMAC (`POST /api/v1/integrations/whs/events`, 8 أحداث، idempotency `event_id`, `inbound.ts`)، سجل مستودعات (`warehouses`, `WHS-FR`/`WHS-TN`, `key_ref`)، طلبات خدمة، رؤية حريف (WP07 keys). ترقيم `erp_sequences` (PC/PCL/SRV)، صلاحيات محرك ERP، audit موحد.

### 1.6 ما هو مؤكد على جانب WHS
- مشروع WHS قائم ومستودعه منفصل (تأكيد المالك 11/12).
- ما وثّقته المراجعة السابقة (`whs-france-crm-audit.md`): WHS France يتعامل مع طرود واستقبال قطع ويملك بياناته الداخلية.
- **سطح API الفعلي لـWHS من زاوية ZAYROVI هو ما بنيناه في العقد الحالي**: نقطة الإرسال الموجهة إليه + بوابة الأحداث الواردة. أي إمكانية أخرى في WHS (توفر، حجز، fulfillment، تسلسل قطع) **لا تُفترض** — تُتفاوض وتُوثَّق في مشروع WHS ثم تُصنَّف هنا.

---

## 2. الإجابات التسعة

### س1 — تمثيل النوعين داخل CRM وCommerce Core
**محرك واحد للطلبات لا محركان** (خط أحمر): `orders`/`order_items`/`cart_items`/`payments` كما هي. التمييز **ليس جدولاً ولا نوعَ طلبية** بل **تصنيف سطر عند التأكيد**:

- **A — Procurement-Based**: كل سطر مصدره خارجي (Z Lens، AYWEBS، Z Sourcing، رابط يدوي). هذه الأسطر تدخل دورة الشراء القائمة: بطاقة شراء (`createCardFromOrder`) → شراء من التاجر → بيانات تاجر وتتبع → طرود → WHS → استقبال. *(موجود فعلياً — commerce-cycle 3342bbe)*
- **B — Stock-Based Social Commerce**: كل سطر catalog-backed (`external_id` يبدأ بـ `catalog-` + متغير `catalogue_variants` + SKU). تُنفَّذ بالانتقاء من مخزون مستودعات WHS، لا بالشراء من سوق. *(السطر موجود في السلة والكتالوج؛ حلقة التنفيذ عبر WHS = يحتاج تطوير)*
- الدالة المشتقة: `fulfillmentClassOfLine(item) → 'STOCK' | 'PROCUREMENT'` — قراءة صرفة من بيانات السطر، تُستدعى عند التأكيد وفي كل عرض. الطلبية قد تحمل الصنفين (س5). ترتيبها: وظيفة في commerce-cycle أولاً (بلا migration)؛ عمود مخزَّن لاحقاً فقط إن ثبتت الحاجة (migration آمنة فقط).

### س2 — كيف يميّز النظام المتوفر فعلياً من الذي يتطلب شراءً
ثلاث طبقات، الوجهة النهائية «وعد WHS»:

| الطبقة | اليوم | الهدف بالعقد |
|---|---|---|
| طبيعة السطر | `external_id` يبدأ `catalog-` ⇒ STOCK، غير ذلك ⇒ PROCUREMENT (مشتق، قراءة فقط) | نفس المنطق يصبح حاكماً للتنفيذ |
| توفر معروض | `inspectCatalogueSale` يقرأ **الدفتر المحلي** `inventory_stock_items` (`localSale.ts:63-77`) + `products.stock_status` ميتاداتا | للـSKU الممسوكة في مستودعات WHS: التوفر = **وعد WHS** (`on_hand − reserved` مستلم بالحدث/الاستعلام) مخزَّن **مرآة** فقط — لا حساب محلي ولا افتراض |
| سقف البيع | حد الكمية من الدفتر المحلي + حارس `OUT_OF_STOCK` 409 | نفس الحراسة تقرأ المرآة (نفس توقيع الدالة، مصدر مختلف خلفها — لا تشعب في checkout) |

قاعدة صراحة: `products.stock_status` يبقى **نتيجة عرض** تُزامَن، لا مصدراً؛ و`inventory_stock_items` لا يُكتب أبداً من أحداث WHS كمخزون فيزيائي — المرآة جدول منفصل (§5، `stock_availability_mirror`).

### س3 — حجز المخزون عند تأكيد طلب Social Commerce
- **القائم فعلاً**: حجز محلي لحظة إنشاء الطلبية (قبل الدفع) بحركات `ORDER_RESERVATION` idempotent وإفراج عند الإلغاء — للحافظات المحلية. *(موجود)*
- **هدف العقد للـSKU في مستودعات WHS**: عند تأكيد الطلبية (عربون مدفوع → CONFIRMED) يرسل CRM طلب حجز إلى WHS (`Idempotency-Key=resv_<orderId>_<lineId>`)؛ WHS — مالك القفل الفيزيائي — يحجز ويجيب بحدث `RESERVATION_CONFIRMED` (مرجع + expiry) أو `RESERVATION_REJECTED{reason}`. CRM يخزّن **حالة ومرجعاً فقط** (`reservations` مرآة) — لا يمارس حجزاً فيزيائياً بنفسه.
- انعدام/رفض الحجز = **لا وعد مُباع**: السطر يتحول بصدق إلى خيارات العميل (انتظار توفر، تحويل سطر إلى توريد بموافقته، إلغاء السطر مع تعديل المتبقي) — اقتراح جديد (س7).
- انتهاء expiry دون دفع/تأكيد: `RESERVATION_EXPIRED` من WHS → CRM يحدّث الحالة ويحرر السطر. مهلة الحجز تجارية إعداداتها معتمدة (قاعدة WP08: لا سلوك مدفوع بلا إعدادات تجارية).
- المرحلة الانتقالية: تواقيع الدوال القائمة (`reserveCatalogueSale`/`releaseCatalogueReservations`) تبقى واجهة checkout — خلفها يُوجَّه النداء محلياً أو إلى WHS حسب `stock_scope` للـSKU. لا تشعب في كود السلة.

### س4 — أوامر الانتقاء والتغليف والإرسال إلى WHS
نمط واحد ممتد من الموجود (لا نظام ثانٍ):
- نموذج `fulfillment_orders` (+lines) على جانب CRM، مرجع الطلبية والأسطر وSKU/كميات والمستودع الهدف (CRM يحدد المستودع — WP09)، حالة محروسة خريطة انتقالات كنمط البطاقات.
- الإرسال: `POST {whs}/api/v1/integrations/fulfillment-orders` بنمط `whsDispatch.ts` الحرفياً (`x-api-key` + `Idempotency-Key=ffo_<id>` + إعادة إرسال آمنة + `SENDING→SENT/SEND_FAILED` + attempts/http_status). *(النمط موجود؛ الطلب الجديد = يحتاج تطوير؛ تنفيذ نقطة الاستقبال = مشروع WHS)*
- رجوع العمليات بأحداث واردة على البوابة القائمة: `PICKING_STARTED`، `PACKED`، `SHIPMENT_CREATED{parcel_code, tracking, carrier}`، `DELIVERY_CONFIRMED`، `FULFILLMENT_EXCEPTION{reason}`.
- `SHIPMENT_CREATED` ينشئ/يحدّث **طرداً في `order_parcels`** — نموذج الطرود الوحيد (WP04) يخدم النوعين معاً، فلا تكرار للتتبع. *(order_parcels موجود؛ المستقبل للحادثة الجديدة = يحتاج تطوير)*

### س5 — الطلبات المختلطة (متوفر + توريد)
نفس الطلبية، نفس العربون، مجموعتا تنفيذ:
1. عند التأكيد: derive الصنوف → **مجموعة STOCK** → fulfillment_orders فوري (س3 حجز، س4 تنفيذ)؛ **مجموعة PROCUREMENT** → بطاقات شراء من نفس الطلبية (موجود: بطاقة بيرطلبية فريدة).
2. أسطر التوريد تصل WHS France كطرود استقبال (دورة A القائمة) — عند `RECEIVED` الكلي لأسطر الطلبية، CRM ينشئ **أمر تجميع (consolidation)**: fulfillment order نوعه `CONSOLIDATION` يضم أسطر STOCK المستحقة + أسطر التوريد المستلمة → طرد واحد نحو تونس. *(التجميع بين النوعين = اقتراح جديد بالتعاقد)*
3. العميل يرى خطاً زمنياً موحداً (WP07 keys الموسعة): عناصر STOCK `preparingAtWarehouse→shippedToTunis→delivered` وعناصر التوريد تمر بمفاتيح الشراء القائمة. لا إعادة تسعير بعد العربون؛ التكاليف الفعلية تُتَبَّع على البطاقات (قرار قائم).

### س6 — ربط طلبات Social Commerce بالمنتجات والقطع الفعلية في WHS
- **المنتج↔SKU**: `catalogue_variants.sku` (UNIQUE) هو المرجع التجاري؛ WHS يعتمده verbatim في أسطر fulfillment والحجز — لا ربط بالأسماء ولا بالصور. سجل الربط موجود فعلياً في ZAYROVI؛ المزامنة نحو WHS (SKU registry sync) = يحتاج تطوير + تعاقد.
- **SKU↔القطع الفيزيائية**: ملك WHS (تسلسل/لوت). WHS يبلغ التخصيص بأحداث `ALLOCATED{ffo_ref, line_ref, items[{serial|lot, qty}]}`؛ CRM يخزّن **مرآة ربط** (سطر fulfillment ↔ قطع) لأغراض العرض والتتبع وخدمة العملاء فقط — لا يحكم الفيزياء. *(اقتراح جديد بالتعاقد؛ المرآة = يحتاج تطوير)*
- عند الشحن: `SHIPMENT_CREATED` يربط الطرد (`order_parcels`) بالأسطر والقطع المرآتية — سلسلة حريف→طلبية→سطر→SKU→قطع→طرد كاملة ومتتبعة.

### س7 — طلب منتج غير متوفر / طلب خارجي
ثلاثة مسارات صادقة، كلها عبر CRM:
1. **متوفر نظرياً لكن نُفد الحجز** (رفض/انتهاء): خيارات العميل أعلاه (انتظار / تحويل السطر إلى توريد بموافقة صريحة / إلغاء السطر). التحويل يمر ببطاقة شراء عادية — نفس الهويات، لا طلبية موازية.
2. **غير متوفر أصلاً في الكتالوج مع رغبة شراء**: مسار Z Sourcing / Z Lens القائم (طلب توريد → عرض سعر → موافقة → يصير سطر procurement في السلة). *(موجود)*
3. **إشعار توفر** عند عودة SKU للمخزون: `restock_requests` (اقتراح جديد) يُبلغها حدث `STOCK_SNAPSHOT`/رفع available — بلا أسعار جديدة إلا بإعدادات تجارية معتمدة.

### س8 — مصدر الحقيقة لكل معلومة
| المعلومة | المالك | دور الآخر |
|---|---|---|
| هويات الحريف/الطلبية/البطاقة/الطرود/الترقيم | **ZAYROVI (CRM/Commerce)** | WHS يستهلك المراجع كما هي |
| الأسعار، العملات، سعر الصرف، العربون، الدفع | **ZAYROVI (Commerce)** | لا سعر في WHS إطلاقاً |
| كتالوج المنتجات وSKU والصور والمتغيرات | **ZAYROVI (Catalogue)** | WHS يستقبلها sync (مرجع فقط) |
| دورة الشراء من التاجر وبياناتها | **ZAYROVI (commerce-cycle)** | WHS يستقبل البطاقة ويؤكد الاستقبال |
| on-hand الفيزيائي، الحجز الفيزيائي، تسلسل/لوت القطع | **WHS** | ZAYROVI يعرض مرآة فقط (`stock_availability_mirror`, `reservations` حالة) |
| الاستقبال، الانتقاء، التغليف، النقل بين المستودعات | **WHS** | يبلغ بالأحداث؛ CRM يسجل ولا يعيد تمثيلها |
| سجل التتبع المعروض (`order_parcels` + history) | **ZAYROVI** (سجل الطرود) | القيم تأتي من أحداث WHS — لا اختراع |
| سجل الأحداث والقرارات الحساسة (audit) | **ZAYROVI (CRM)** — السجل الموحد | كل حدث وارد/صادر مكتوب فيه |
| حالات تطبيق الحريف (WP07) | **ZAYROVI** | مشتقة من أحداث CRM/WHS لا من التخمين |
| الموقع/المستودع الهدف لكل عملية | **ZAYROVI (CRM)** — قرار تجاري | WHS ينفذ داخل شبكته |

### س9 — APIs والأحداث وبيانات التكامل
**قائم فعلاً (جوانب CRM مودعة 3342bbe؛ طرف WHS موثَّق بالتعاون مع مشروع WHS)**:
- صادر: `POST {whs}/api/v1/integrations/purchase-cards` — `x-api-key` (اسم المفتاح من `warehouses.key_ref`)، `Idempotency-Key=card_<id>`، حِمل البطاقة+الأسطر+الطرود+هوية الحريف/الطلبية.
- وارد: `POST /api/v1/integrations/whs/events` — HMAC `x-whs-signature: sha256=<hex>` على الجسم الخام، `event_id` فريد (idempotency 409)، 8 أنواع: `PARCEL_ARRIVED`, `RECEIVING_STARTED`, `RECEIVING_PARTIAL`, `RECEIVING_COMPLETED`, `ITEM_DAMAGED`, `ITEM_MISSING`, `ITEM_EXTRA`, `PARCEL_EXCEPTION`.

**مطلوب بالتعاقد (ينفَّذ في مشروع WHS؛ جانب ZAYROVI يضيف المرسِم/المستقبِل والمرايا)**:
| العقد | الاتجاه | الغرض | التصنيف |
|---|---|---|---|
| `GET/POST {whs}/api/v1/integrations/stock-availability` | CRM→WHS | وعد توفر لقائمة SKU بمستودع | اقتراح جديد |
| `POST {whs}/api/v1/integrations/reservations` + إفراج (`DELETE`/انتهاء) | CRM→WHS | حجز/إفراج فيزيائي | اقتراح جديد |
| `POST {whs}/api/v1/integrations/fulfillment-orders` + تعديل قبل الانتقاء | CRM→WHS | أوامر انتقاء/تغليف/إرسال | اقتراح جديد |
| `POST {whs}/api/v1/integrations/sku-registry` | CRM→WHS | مزامنة SKU/متغيرات (مرجع بلا أسعار بيع) | اقتراح جديد |
| أحداث: `RESERVATION_CONFIRMED/REJECTED/EXPIRED`, `STOCK_SNAPSHOT`, `ALLOCATED`, `PICKING_STARTED`, `PACKED`, `SHIPMENT_CREATED`, `TRANSFER_DISPATCHED/ARRIVED`, `DELIVERY_CONFIRMED`, `FULFILLMENT_EXCEPTION` | WHS→CRM | رد العمليات المادية | اقتراح جديد (تُستقبل على البوابة القائمة بتوسيع قائمة الأنواع والمعالجات) |

ثوابت الأمان على كل العقد الجديد (نفس قواعد القائم): مفتاح صادر لكل مستودع (`key_ref`)، HMAC وارد، `Idempotency-Key`/`event_id` إلزاميان، timeout+إعادة محاولة مع attempts، audit لكل عملية حساسة، لا HTTPS غير مشفر (`warehouses` تحقق قائم).

**بيانات إلزامية في الحِمَل**: مراجع ZAYROVI (customer_id, order_id, order_item_id, card/parcel codes)، SKU+variant وكمية، المستودع الهدف، مرجع idempotency؛ وأسعار بيع **لا تُرسل إلى WHS أبداً** (تكلفة الشراء فقط في حِمل البطاقة القائم كما هو).

---

## 3. الجداول والهويات الجديدة على جانب ZAYROVI (لما نُفِّذ — migrations آمنة فقط، IF NOT EXISTS)
| الجدول | الغرض | ملاحظات |
|---|---|---|
| `sku_registry` | ربط SKU↔(product_id, variant_id)↔`whs_sku` + `stock_scope` (LOCAL/WHS) | `catalogue_variants.sku` يبقى المرجع؛ الجدول يضيف وجه WHS فقط |
| `fulfillment_orders` + `fulfillment_order_lines` | أوامر التنفيذ (STOCK/CONSOLIDATION) لكل طلبية/مستودع | حالة خريطة انتقالات محروسة؛ FK لبقية الجداول بنمط RESTRICT/SET NULL؛ فهرس طفل لكل FK (درس schema-review) |
| `reservations` (مرآة) | حالة+مرجع+expiry لأحكام WHS | لا قفل فيزيائي هنا |
| `stock_availability_mirror` | آخر وعد لكل (sku, warehouse) + `as_of` + `source_event_id` | يُحدَّث بالأحداث فقط |
| `restock_requests` | إشعارات توفر | اقتراح، آخر المراحل |
| ترقيم | `FF-YYYY-NNNNN` (fulfillment) و`RSV-YYYY-NNNNN` عبر `erp_sequences` | نفس النمط القائم |

هويات جديدة تُضاف إلى قائمة WP02: `Fulfillment Order ID (FF)`, `Reservation Ref (RSV + whs_ref)`, `SKU (catalogue_variants.sku)`, `WH Item Serial/Lot (مرآة من WHS)`. كل هوية قائمة تبقى كما هي بلا إعادة توليد.

---

## 4. جدول التصنيف الشامل
**موجود فعلياً**: السلة والcheckout والعربون والدفع (D17) · orders/order_items · catalogue (products/variants/sku UNIQUE) · الدفتر المحلي `inventory_*` وحركة `recordMovement` · حجز/إفراج محلي عند إنشاء الطلبية وإفراج الإلغاء · Z Lens (أسطر+quote tokens) · AYWEBS كامل بجسره · Z Sourcing (طلبات توريد) · purchasing B2B (suppliers/PO/goods receipts) · deliveries التونسي · **commerce-cycle كامل (بطاقات/طرود/تتبع فتري/إرسال صادر/بوابة HMAC بثمانية أحداث/مستودعات/طلبات خدمة/رؤية حريف)** · erp_sequences/permissions/audit.

**قيد التطوير** (جارٍ ولا يتوقف): WP07 صفحة «Mes colis en France» · WP08 ربط أحداث الخدمة بالتدفق · WP11 E2E الكامل (طرد تجميعي/انقطاع API/إعادة مزامنة) · أتمتة شراء AYWEBS (`purchase_mode` بعيداً عن `NOT_IMPLEMENTED`).

**يحتاج تطوير** (في ZAYROVI، امتدادات لا محركات): `fulfillmentClassOfLine` (derivation قراءة فقط) · `sku_registry` + مزامنة SKU · `fulfillment_orders`(+lines) وإرسالها بنمط whsDispatch · مستقبلات الأحداث الجديدة على البوابة القائمة (توسيع allowlist+معالجات) · مرايا `reservations`/`stock_availability_mirror` · توجيه الحجز محلياً/WHS خلف تواقيع الدوال القائمة · مجموعة CONSOLIDATION والتجميع · توسيع WP07 بمفاتيح مسار المخزون · ربط `SHIPMENT_CREATED`→`order_parcels`.

**اقتراح جديد** (تعاقد مع مشروع WHS — يُنفَّذ هناك): نقاط stock-availability/reservations/fulfillment-orders/sku-registry على جانب WHS · أحداث RESERVATION_*/STOCK_SNAPSHOT/ALLOCATED/PICKING_*/PACKED/SHIPMENT_CREATED/TRANSFER_*/DELIVERY_CONFIRMED/FULFILLMENT_EXCEPTION · تسلسل القطع ولوت · خيارات العميل عند فشل الحجز · `restock_requests`.

---

## 5. خطوط حمراء موسعة (ملزمة)
1. **لا مستودع داخل ZAYROVI** — المستودع الفيزيائي مشروع ومستودع منفصل؛ أي نموذج فيزيائي جديد يُبنى في مشروع WHS.
2. لا محرك مخزون موازٍ: `inventory_stock_items` لا يُوسَّع لمحاكاة WHS؛ توفرات WHS مرايا فقط.
3. لا محرك طلبات/سلة/دفع ثانٍ — مجموعتا تنفيذ تحت نفس الطلبية والدفع القائمَين.
4. CRM الوسيط الوحيد — لا نداء تطبيق↔WHS ولا كتابة WHS في قواعد ZAYROVI التجارية.
5. لا افتراض APIs لـWHS: ما لم يوثَّق في العقد المشترك لا يُستدعى.
6. migrations آمنة فقط (IF NOT EXISTS، فهرس طفل لكل FK، تراجع مُختبر) — ولا لمس إنتاج قبل ضمان السلامة والاستعادة.
7. منع التكرار في كل نقطة (idempotency keys + event_id) — لا حجز مزدوج ولا أمر تنفيذ مزدوج ولا استقبال مزدوج.
8. حماية الحرفاء والمفاتيح (key_ref لكل مستودع، HMAC، audit لكل عملية حساسة).
9. لا أسعار/خدمات مدفوعة بلا إعدادات تجارية معتمدة؛ لا إعادة تسعير بعد العربون.
10. كل قرار معماري في هذا العقد يُكتب ويُختبر — التنفيذ فعلي واختبارات قبول لكل مرحلة، لا تقارير.

## 6. مراحل التنفيذ المقترحة (عند الصلاح — لا تبدأ دون تثبيت العقد المشترك مع WHS)
- **P0 تثبيت العقد**: جلسة توثيق مشتركة مع مشروع WHS على §2-س9 (نقاط وأحداث وحمَلات) — بلا كود.
- **P1 تصنيف وSKU**: `fulfillmentClassOfLine` + `sku_registry` + خطة migrations — قراءة/ربط فقط، لا سلوك جديد للعميل.
- **P2 الحجز عبر WHS**: reservations + أحداثها + مرآة التوفر — توجيه خلف التواقيع القائمة.
- **P3 التنفيذ**: fulfillment_orders + أحداث الانتقاء/التغليف/الشحن → `order_parcels` → رؤية الحريف.
- **P4 المختلط والتجميع**: CONSOLIDATION + خيارات فشل الحجز + restock.
كل مرحلة: اختبارات قبول (نمط commerce-cycle)، لقطات audit، إمكانية تراجع، ومراجعة المالك قبل الانتقال.

---
*أُعدت هذه الوثيقة بقراءة الموستور فقط (11/12/2026)؛ كل دليل موثَّق بموضعه، وكل ما هو طرف WHS عرضة للتعاقد لا للافتراض.*
