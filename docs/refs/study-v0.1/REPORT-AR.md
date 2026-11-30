# ZAYROVI — دراسة إعادة التصميم المعماري
## Independent Systems Separation & Admin Restructuring — v0.1

**تاريخ:** 29 نوفمبر 2026. **النطاق:** ayrovi_beta1 فقط. **التفويض:** دراسة وتحليل وتصميم؛ تنفيذ الفصل NOT STARTED. **حالة المقترح والتصاميم:** PROPOSED — PENDING OWNER REVIEW.

هذه دراسة جديدة استجابةً للتوجيه التنفيذي، لا إعادة تغليف لتوصية بوابة واحدة. الهدف أن تكون الـ16 أنظمة متخصصة بمداخل تشغيل ودخول وبناء وصلاحيات وبيانات وعقود واضحة، على النطاق والخادم الحاليين أولاً. يبقى Admin للهوية والحوكمة فقط؛ لا فرض تصميم واحد أو موديول shell يجمع كل الأعمال.

**التوصية المختصرة:** 16 تطبيق تشغيل مستقل الحدود، ببناء frontend منفصل وAPIs/guards/repos/domain contracts خاصة، يركبها host واحد مع SQLite/files الحاليين. authority هوية مشتركة موصى بها مع login/session/membership لكل نظام — لا كلمات مرور مكررة أو SSO مفروض. بعض الأنظمة المستقبلية مرشحة ولا تُنفذ كميزة جديدة تحت الفصل.

**ما لا نعد به:** العزل الأمني الكامل بين paths على نفس origin، أو تحمل عطل server/process/SQLite مشترك، أو extraction بضغطة زر. الحدود المقترحة تقلل الاقتران لكن الاستخراج يحتاج أعمال بيانات ومعاملات وهوية وتخزين واختبارات.

دليل التصاميم الساكنة: designs/INDEX.html. 16 تصور تشغيل + 16 login، وليست screenshots أو تطبيقات جاهزة. المرجع المرئي من المصدر للهوية هو الأسود/الأبيض/الرمادي، لا إعادة تسمية لون كل تطبيق.


# 1. الوضع الحالي لـAdmin وحدود الفحص

**المصدر المعتمد هو الحالة المحلية بما فيها العمل غير الملتزم، لا HEAD وحده.** لا فحص للنشر ولا DB تشغيلية. الحماية سجلت كل ملف سابق قبل إنتاج الدراسة.

- E01: ست مجموعات عرض للموارد الحالية، وfallback «أدوات أخرى». ليست الـ16 مساحات منفذة؛ الـ16 اقتراح تحليلي في الخريطة السابقة يطلب المالك الآن دراسته كأنظمة مستقلة.
- E02/E23/E24: AdminApp وBackOfficeShell وسجل موارد وERP registry وframework reusable موجودة وتُحفظ. الفئات التنظيمية ليست ملكية بيانات أو عزل بناء. FinanceWorkspace موجود ضمن reports، والمشتريات/المخزون/CRM لها شاشات بالفعل.
- E03/E06: جلسة إدارية مشتركة، cookie اسمها zayrovi_admin_session وPath=/api/admin، وعميل API يثبّت /api/admin ومفتاح CSRF واحداً. نقل الصفحة إلى /crm وحده لا ينشئ جلسة مستقلة، ونقل API خارج cookie Path يكسر المصادقة إن لم يُصمم التوافق.
- E04/E05: أدوار legacy واسعة وERP grants إضافية مع أولوية سماح legacy؛ وجود granted=0 لا يضمن منع صلاحية legacy. تحقيق منع عابر للأنظمة يحتاج عقد صلاحيات جديداً واختبارات سلبية، وليس تعديل menu.
- E07/E08/E09: يوجد فصل build/runtime لسطح admin عن landing في إعدادات المستودع، لكنه لا يثبت نشرهما منفصلين أو جاهزية 16 entry. routeSurface يوجه /admin و/admin-build إلى admin والباقي حسب قواعده، غالباً legacy. أي امتداد جديد يحتاج مراجعة dispatcher وSPA fallback وasset base وHTTP methods قبل الاستخدام.
- E10/E11: مجالات خادم متعددة تحت /api/admin وأخرى عامة/عميل/محركات؛ الراوتر الإداري ما زال يجمع auth والتجارة والمدفوعات والعملاء والمحتوى. لا نعيد تصنيف Public API كـstaff API تلقائياً.
- E13/E14: استلام المشتريات والمخزون يشتركان في savepoint؛ توجد قراءات joins عابرة للمجال. تفكيكها لشبكة بلا معالجة ذرية العملية يغير السلوك، حتى لو واجهتان جميلتان.
- E12: erp_events وcallbacks ليست outbox موثوقة؛ الأخطاء قد تبتلع. E17: مستودع وتجميع وشحن AYWEBS ترجع 501؛ لا تُعرض كقدرة نشطة.
- E18/E19: هوية المصدر الحالية أسود/أبيض/رمادي؛ الأصفر للشراء فقط، لا أزرق. هذا أساس التصورات لا تصريح تغيير هوية العلامة.

**الجرد القابل للمراجعة:** register 02 يسند كل section معلن في مجموعات الواجهة الحالية إلى هدف رئيسي مع توزيع الأفعال المختلطة. register 06 يلتقط route literals من src/admin/routes.ts فقط، وليس كل mounts المتداخلة أو المسارات الديناميكية؛ ليس جرد صلاحيات أو call graph كاملاً. لكل وظيفة قبل نقلها يلزم manifest الأفعال/API/middleware/SQL/الجداول/المفاتيح/files/jobs/providers/callers/transaction/اختبارات. لا يدعي هذا التقرير إكمال هذا التتبع لكل دالة؛ إنه شرط go/no-go تنفيذي.

**نحافظ على:** المحتوى التجريبي وبيانات CMS والجلسات والسجلات والروابط القديمة والأسعار والصلاحيات والمعاملات والعقود العامة/الموبايل. مصطلح legacy لا يعني حذفاً. لا مستودعات أخرى أو WHS خارجي ضمن المنظومة المثبتة.


# 2. مراجعة المساحات الست عشرة

المراجعة لا تحول كل مساحة إلى CRUD جديد بالاسم. لكل WS هوية نظام ومخرجات وواجهة ودخول وبناء وصلاحيات. بعض المساحات تحمل أكثر من bounded context؛ نبقي حدودها الداخلية واضحة كي يمكن استخراجها لاحقاً. عدد 16 هو عدد أنظمة التشغيل المستهدفة في هذه الدراسة، لا عدد الخدمات المنفصلة ولا وعداً باكتمال كل قدرة.

| المساحة السابقة | النظام المقترح | اختصاصه | الوضع الحالي/التحفظ |
|---|---|---|---|
| WS01 | IS01 ZAYROVI Control | قيادة النشاط والقراءة التنفيذية | CURRENT_FUNCTIONS_EXIST_PARTIAL_TARGET_BOUNDARIES_NOT_IMPLEMENTED |
| WS02 | IS02 ZAYROVI Commerce | إدارة الطلب التجاري والعروض وشروطه | CURRENT_FUNCTIONS_EXIST_PARTIAL_TARGET_BOUNDARIES_NOT_IMPLEMENTED |
| WS03 | IS03 ZAYROVI Finance | تشغيل التحصيل والاسترداد والمراجعة المالية | CURRENT_FUNCTIONS_EXIST_PARTIAL_TARGET_BOUNDARIES_NOT_IMPLEMENTED |
| WS04 | IS04 ZAYROVI Catalogue | صيانة المنتج والمتغير المعتمد | CURRENT_FUNCTIONS_EXIST_PARTIAL_TARGET_BOUNDARIES_NOT_IMPLEMENTED |
| WS05 | IS05 ZAYROVI Inventory | ضبط كمياتنا وحجوزاتنا والحركات والجرد | CURRENT_FUNCTIONS_EXIST_PARTIAL_TARGET_BOUNDARIES_NOT_IMPLEMENTED |
| WS06 | IS06 ZAYROVI Purchasing | إدارة المورد والتوريد والاستلام | CURRENT_FUNCTIONS_EXIST_PARTIAL_TARGET_BOUNDARIES_NOT_IMPLEMENTED |
| WS07 | IS07 ZAYROVI Logistics | إدارة مستندات الوصول والتجهيز والتتبع الداخلي | CURRENT_FUNCTIONS_EXIST_PARTIAL_TARGET_BOUNDARIES_NOT_IMPLEMENTED |
| WS08 | IS08 ZAYROVI CRM | العلاقة والمتابعة والدعم المرتبط | CURRENT_FUNCTIONS_EXIST_PARTIAL_TARGET_BOUNDARIES_NOT_IMPLEMENTED |
| WS09 | IS09 ZAYROVI Discovery | تشغيل سجل المصادر ومحركات الاكتشاف المستقلة | CURRENT_FUNCTIONS_EXIST_PARTIAL_TARGET_BOUNDARIES_NOT_IMPLEMENTED |
| WS10 | IS10 ZAYROVI AYWEBS Operations | تشغيل الاكتساب والمتاجر ومراجعة الشراء | CURRENT_FUNCTIONS_EXIST_PARTIAL_TARGET_BOUNDARIES_NOT_IMPLEMENTED |
| WS11 | IS11 ZAYROVI CMS | تشغيل المحتوى والمجلة والتجارة الاجتماعية | CURRENT_FUNCTIONS_EXIST_PARTIAL_TARGET_BOUNDARIES_NOT_IMPLEMENTED |
| WS12 | IS12 ZAYROVI Merchant Operations | إدارة التاجر وعلاقته بعروضه وفق نموذج سيعتمد | FUTURE_CAPABILITY_WITH_PRECURSORS |
| WS13 | IS13 ZAYROVI Ads Operations | إدارة الحملة المدفوعة والمواضع والقياس | FUTURE_CAPABILITY_WITH_PRECURSORS |
| WS14 | IS14 ZAYROVI Intelligence | إدارة دورة حياة قدرات AI والبيانات التجريبية الموثقة | PARTIAL_AND_CANDIDATE_SUBDOMAINS |
| WS15 | IS15 ZAYROVI Administration | حوكمة الهوية والمؤسسة والمنح والتدقيق — Admin معاد التعريف | CURRENT_FUNCTIONS_EXIST_PARTIAL_TARGET_BOUNDARIES_NOT_IMPLEMENTED |
| WS16 | IS16 ZAYROVI Platform Operations | تشغيل الخدمات التقنية المشتركة دون امتلاك قرارات العمل | CURRENT_FUNCTIONS_EXIST_PARTIAL_TARGET_BOUNDARIES_NOT_IMPLEMENTED |

**قرارات إعادة التفسير:** WS01 يصبح Control صاحب read-models فقط، وليس شاشة أعمال مختلطة أخرى. WS14 يصبح Intelligence لدورة حياة البيانات/AI بوحدات مستقلة داخله، لا مالكاً لكل نتائج المحركات أو BI القيادة. WS07 يصبح Logistics بArrival وFulfillment لا state machine مدمجة. WS09 يصبح Discovery بواجهات داخلية منفصلة لكل Lens/Sourcing/SBASE/OCEREX، لا دمج مزوديها. WS15 هو Admin المعاد تعريفه، وليس ERP شاملاً يتملك جميع عمليات المؤسسة. WS12/13 أنظمة مستهدفة غير جاهزة؛ لا تُبنى قدرات التاجر والإعلانات تلقائياً تحت تكليف الفصل.

بهذا نلبي تحويل الـ16 إلى أنظمة مع هويات منفصلة، دون الادعاء أنها جميعاً جاهزة أو أن composite system يستلزم قاعدة لكل subdomain. إذا فضّل المالك لاحقاً استقلال بعض subdomains كأنظمة إضافية، يتطلب ذلك تعديل تعداد/عقود منفصل لا expansion صامت.


# 3. خريطة الأنظمة والمسؤوليات والبنية

الهدف **مجموعة تطبيقات تشغيل مستقلة داخل منتج/مستودع وخادم حاليين**، لا تطبيق Admin واحد مع مسارات تجميلية. الرسم diagrams/01-single-host-target.svg للمقترح فقط.

لكل نظام: entry/bundle مخصص؛ layout وnavigation وroutes خاصة؛ صفحة login وجلسة audience مرتبطة به؛ application services/domain/data access يملكها؛ public interface بعقود وأنواع DTO محدودة؛ اختبارات وحدود imports؛ config namespace وjobs ومراقبة وأخطاء محدودة. يمكن إعادة استخدام primitives آمنة من الهوية/التصميم دون الاعتماد على AdminApp أو shell أعمال مشتركة شاملة.

**مخطط ملفات مقترح فقط لا يُنشأ في التطبيق:** apps/operations/<system>/ للواجهة والدخول والتصميم؛ src/systems/<system>/{api,application,domain,persistence,contracts}/؛ composition root بالserver؛ shared للعقود البسيطة والهوية البصرية، لا shared DB God Object. إبقاء modules الحالية خلف adapters قبل أي نقل؛ لا نسخ business logic أو fork دوال الحساب. لكل موديول public export فقط؛ يمنع lint/static gate imports لتنفيذ الموديول الآخر، ويمر التنسيق عبر ports محددة. public/customer API adapters تبقى متوافقة وتستدعي نفس المالك، لا تتضاعف truth بسبب مداخل staff.

| النظام | يملك | لا يملك | المجالات الداخلية |
|---|---|---|---|
| IS01 ZAYROVI Control | تعريف المؤشرات ولوحات المستخدم وإسقاطات القيادة المؤرخة | لا طلبات أو مدفوعات أو مخزون أصلي؛ لا أسرار تشغيل | Executive BI / Report projections |
| IS02 ZAYROVI Commerce | المستلم التجاري، السلة، عرض السعر ولقطة الطلب والحالة التجارية | لا حقيقة تحصيل أو حركة مخزون أو حجز شحن بكتابة مباشرة | Orders / Contacts / Pricing / Promotions |
| IS03 ZAYROVI Finance | حقائق محاولة/تأكيد الدفع والاسترداد والمطابقة؛ مصنفات specimens للهدايا | لا تغيير تعريف المنتج أو قرار التسليم أو امتلاك snapshot الطلب | Payments / Refunds / Reconciliation / Specimens |
| IS04 ZAYROVI Catalogue | هوية المنتج والمتغير والتصنيف والعلامة ومرجع الوسائط | لا كميات فعلية أو سعر تجاري ملزم أو اعتماد تاجر تلقائي | Products / Variants / Categories / Brands |
| IS05 ZAYROVI Inventory | رصيد وحجز وحركة وجرد ضمن ما سيثبت تنفيذه | لا توفر المصدر الخارجي أو receipt شراء أو طلب العميل | Stock / Reservations / Movements / Stocktakes |
| IS06 ZAYROVI Purchasing | المورد وأمر شراء وخطوطه واعتماده ومستند الاستلام | لا كتابة كمية Inventory مباشرة أو تحصيل العميل | Suppliers / PO / Goods receipts |
| IS07 ZAYROVI Logistics | مستند وصول واستخراج مراجع وشحنة/طرد/تجهيز داخلي | لا اعتماد AI كحقيقة مخزون أو إثبات ACK خارجي وهمي أو دفع | Arrival / Extraction / Fulfillment / Tracking — separate bounded modules |
| IS08 ZAYROVI CRM | Party وروابطه والأنشطة والمهام والتذاكر والتواصل | لا credentials حساب أو هاتف وحيد للدمج أو تعديل أصل طلب/دفعة | CRM360 / Support |
| IS09 ZAYROVI Discovery | سجل مصدر/سوق ونتائج وكاش وسياسات كل محرك وكلفته الخاصة | لا كتالوج معتمد أو سعر ملزم أو نقل كل المزودين إلى ZPIC | Registry / Lens / Z Sourcing / SBASE / OCEREX — isolated modules |
| IS10 ZAYROVI AYWEBS Operations | الحالة الأصلية للاكتساب والمتجر والمراجعة والشراء وروابطها | لا مخزون مواز أو final PAID مشترك أو شحن غير منفذ | Capture / Store review / Purchase queue / Exceptions |
| IS11 ZAYROVI CMS | المسودة والمراجعة والنشر والتفاعل والتفضيل وروابط المنتج | لا منتج canonical جديد أو حملة إعلانات مدفوعة أو checkout منفصل | Editorial / Magazine / Social / Appearance |
| IS12 ZAYROVI Merchant Operations | مرشح: ملف تاجر والتحقق والعقد وملكية عرضه وحالة مراجعته | لا نسخ هوية الزبون/الموظف أو تشغيل تسويات قبل اعتماد النموذج | Merchant onboarding / Offer ownership / Review |
| IS13 ZAYROVI Ads Operations | مرشح: حملة وحجز موضع ووسم إعلان وإسناد حدث قياس | لا امتلاك حقيقة فوترة مالية أو اعتبار منشور promotion حملة تلقائياً | Campaigns / Inventory of placements / Measurement |
| IS14 ZAYROVI Intelligence | تنفيذ AI منقح وسياسة/نسخة نموذج؛ ZPIC وZDRE مرشحان؛ كتالوج datasets وإصداراتها | لا ملكية طلب أو بيانات شخصية مصدّرة بلا حاجة أو مؤشرات قيادة مكررة أو مزودي كل محرك | AI Core / Observability / ProductIntel candidate / Ranking candidate |
| IS15 ZAYROVI Administration | الهوية المؤسسية والعضويات والمنح والمؤسسة وسجل تدقيق مركزي؛ customer identity ضمن سياق منفصل | لا لوحة تشغيل شاملة أو صلاحية business ضمنية أو تبديل مالك حقائق | Staff IAM / Customer Identity isolated context / Organization / Governance audit |
| IS16 ZAYROVI Platform Operations | حالة المهمة/التسليم والتنبيه والملف التقني والمراقبة والكاش؛ سجل النقل لا حقيقة الحدث | لا قراءة تلقائية لكل وثيقة خاصة أو تعديل محتوى/سعر أو إمضاء حدث عمل بدلاً عن مصدره | Jobs / Delivery / Files / Notifications / Runtime |

**استقلال التطوير قابل للقياس:** تغيير layout في CRM لا يعيد بناء كل الواجهات؛ لا import من orders UI في CRM؛ تعديل عقد يتطلب compatibility contract tests لا تحرير 16 مستهلكاً عشوائياً. ومع ذلك تغيير backend shared أو schema أو dependency lock يستلزم اختبارات الأثر وممكن نشر host واحد؛ لا وعد باستقلال نشر/فشل كامل في مرحلة process واحد.

اسم /erp غير موصى به كجذر أعمال جديد لأنه يوحي بإعادة تجميع Catalogue/Inventory/Purchasing/Finance تحت نظام واحد؛ نحتفظ باسم ERP Core في الأدلة التاريخية ونعيد توزيع وظائفه، لا نلغيه أو نغيره الآن. أسماء الأنظمة والعقود والمسارات كلها للمراجعة.


# 4. ملكية البيانات ومصادر الحقيقة

سجل 03 يعيد ربط **31 مجال بيانات** بالخريطة المستهدفة مع حفظ حالات الاعتماد، لا يعتمد جداول/ACL غير مراجعة. كل مجال له canonical writer واحد؛ الأنظمة المستهلكة تقرأ بعقد أو إسقاط مرخص، ولا تكتب SQL إلى جداول غيرها. الجداول المشتركة مؤقتاً يجب أن تملك key/column partitions واضحة لا عدة ملاك لنفس field. لا تحذف أو تعيد تسمية جداول في هذه الدراسة.

| البيانات | المجال | النظام المستهدف | حد الملكية |
|---|---|---|---|
| DATA-01 | Customer Identity | IS15 | Isolated Customer Identity context; not staff membership or CRM contacts. |
| DATA-02 | Admin & ERP Access | IS15 | Staff IAM authority plus system-specific membership and role policies. |
| DATA-03 | Recipient Contacts | IS02 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-04 | CRM Relationships | IS08 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-05 | Canonical Products | IS04 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-06 | Discovery Registry | IS09 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-07 | Lens Results & Cache | IS09 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-08 | OCEREX Results | IS09 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-09 | SBASE Operational Spend | IS09 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-10 | Sourcing Requests | IS09 | Mobile drafts stay device-owned until explicit server ack contract; no invented incoming work queue. |
| DATA-11 | AYWEBS Acquisition | IS10 | Native acquisition state preserved. ayweb_payments vs shared payments requires reconciliation ledger before any financial authority transfer. |
| DATA-12 | Pricing & Quotes | IS02 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-13 | Cart & Orders | IS02 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-14 | Payments & Refund Facts | IS03 | Proposed target; order/payment/fulfillment group approval still pending; no change of financial formula or PAID semantics. |
| DATA-15 | Stock & Reservations | IS05 | Current stock does not prove complete reservation workflow. Separate quantity/historical movements from source availability. |
| DATA-16 | Suppliers & Purchase Orders | IS06 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-17 | Arrival Documents & Extraction | IS07 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-18 | Shipment & Dispatch Records | IS07 | Internal logistics only; no external WHS dependency inferred. |
| DATA-19 | Content & Product Links | IS11 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-20 | Social Engagement & Preferences | IS11 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-21 | AI Execution & Observability | IS14 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-22 | Business Event Delivery | IS16 | IS16 owns transport/delivery receipts only. Every producer owns its fact and logical outbox, consumer owns idempotency/inbox. Existing erp_events not a guaranteed outbox. |
| DATA-23 | Analytics Read Models | IS01 | IS01 owns executive projections and metric definitions; source domains own facts; IS14 owns evaluation datasets only. |
| DATA-24 | Notifications & Mail | IS16 | Transport and mail jobs in IS16; domain owns notification intent, customer IAM owns auth mail content/purpose. |
| DATA-25 | Files & Documents | IS16 | IS16 owns object metadata/bytes operations; domain owns document purpose, classification, retention rules and resource ACL. No blanket file access. |
| DATA-26 | Runtime Metrics & Caches | IS16 | IS16 owns runtime metrics; domain-specific cache policy and sensitive data remain domain-bound. |
| DATA-27 | Product Intelligence (candidate) | IS14 | ZPIC design/candidate; no completed ProductIntel runtime established. |
| DATA-28 | Recommendations (candidate) | IS14 | ZDRE not found by bounded prior audit; candidate only. |
| DATA-29 | Merchant Operations (candidate) | IS12 | New candidate lifecycle; not a verified merchant product. |
| DATA-30 | Ads Commercial Data (candidate) | IS13 | Candidate campaign/measurement; Finance owns actual receivable/payment facts. |
| DATA-31 | Gift & Loyalty Specimens | IS03 | Specimen laboratory only, no funded gift ledger or live loyalty liability. |

### كيفية بلوغ الحد دون فقد بيانات

1. إعداد جرد table/column/index/FK/trigger/implicit links وwriters/readers وfile keys وjobs وcache قبل أي نقل؛ snapshot/history الحالية ليست نسخة DB/ملفات إنتاج قابلة للاسترجاع.
2. wrapper/adapters حول الوصول الحالي، preserve IDs/audit/order snapshots والذرية؛ تحديد writers القديمة التي لا تزال استثناء مؤقتاً بمالك ونهاية وشروط اختبار، لا زعم حظر فوري من مجرد architecture.
3. في SQLite واحدة لا DB roles تعزل كل نظام تلقائياً؛ module-only access مع منع imports/SQL tests وتدقيق، وconnection/root حصري للتكوين. في مرحلة انتقالية exception inventory صريح. الفصل الحقيقي المنطقي هنا تحقق enforced code boundary لا database privilege wall.
4. إعدادات settings تُفصل بالkey-owner: IAM→IS15، CMS/appearance→IS11، Pricing/FX→IS02، engine budget→IS09، AI policy→IS14، runtime→IS16. لا نقل settings كلها لأحدهم أو بناء endpoints عامة تتيح تعديل keys الغير.
5. النسخ المشتقة تحمل ownerRef/revision/asOf/purpose/privacy وتُعاد توليدها؛ Control لا يصحح رصيداً بتعديل read-model. النقد مبلغ بالوحدة الصغرى والعملة والدقة حسب العقد لا float مبهم، دون تغيير سياسة الحساب القائمة.
6. Customer Identity يبقى منفصلاً سياقياً عن Staff IAM داخل IS15؛ حسابات موظفين وتجّار/زبائن audiences وأدوار مختلفة، لا تحويل customer token إلى session موظف. بيانات مستلم الطلب للتجارة، وعلاقة CRM لا password vault.
7. في ayweb_payments/payments/payment_transactions ومراجع الربط يلزم fact-level reconciliation قبل اعتماد أي مصدر موحد. لا دمج سطحي أو حذف السجل الأصلي؛ المدفوع والمتبقي وحقيقة محاولة مزود أشياء مختلفة.

حدود DEC-020/021 المعتمدة محفوظة. الاستضافة الحالية لا تعني طمأنة بلا قفل أو test؛ جرد SQLite القديم وثيقة تاريخية لقاعدة تجريبية لا قياس إنتاج جديد ولا دليل أن كل schema الحالي يطابقها.


# 5. التكاملات والاعتماديات

الرسم diagrams/02-contract-dependencies.svg يقسم الروابط إلى أعمال وخدمات مشتركة. سجل 04 يعرّف 20 عائلة عقد مقترحة بأقل fields وحدود وفشل؛ لا يعني إضافة كل endpoint الآن.

| العقد | من → إلى | الوظيفة | الذرية والفشل |
|---|---|---|---|
| CT01 | IS15 → ALL | Identity/session & membership | Fail closed for missing/revoked grants; local validated session with bounded lifetime; admin control-plane outage never becomes allow-all |
| CT02 | IS02 → IS04 | Read approved product revision | Fail quote safely on unknown identity; historical order snapshot remains readable |
| CT03 | IS02 → IS03 | Payment intent and confirmed fact | Idempotency; verify amount/currency/intent before state transition; no blind paid=true |
| CT04 | IS02 → IS05 | Reserve/release available stock | Atomic concurrency gate; bounded reservation lifetime by policy; no shared stock SQL |
| CT05 | IS06 → IS05 | Post goods receipt / stock movements | Preserve current SAVEPOINT behavior; future extraction needs pending/confirmed workflow and reconciliation before remote adapter |
| CT06 | IS07 → IS06 | Link reviewed arrival to receipt | Human review; do not count OCR as received stock |
| CT07 | IS02 → IS07 | Fulfillment request / tracking fact | Eligibility policy approved first; no delivery claim from queue ack; compensate/cancel explicitly |
| CT08 | IS10 → IS02 | Acquisition/cart/order bridge | Stable links, idempotency and reconciliation; do not invent common PAID truth |
| CT09 | IS10 → IS03 | Link acquisition funding/payment reference | One reconciliation rule per fact; conflict goes exception queue |
| CT10 | IS08 → IS02 | Authorized order context | Mask PII, deny by scope, unavailable context does not destroy CRM tasks |
| CT11 | IS11 → IS04 | Published product link | Missing product shown unavailable; no automatic publication |
| CT12 | IS09 → IS02 | Source snapshot to trusted quote | Stale/absent evidence requires refresh/review not fabricated stock |
| CT13 | IS09 → IS14 | ProductIntel / evaluation input | Versioned candidate interface; engines retain provider implementations |
| CT14 | IS12 → IS04 | Merchant offer review / catalogue link | Future contract: no offer self-approval or owner overwrite |
| CT15 | IS13 → IS11 | Sponsored placement request | Future contract: consent and policy; fail closed on missing approval |
| CT16 | IS13 → IS03 | Campaign receivable / settlement reference | Future financial policy and reconciliation first |
| CT17 | ALL → IS01 | Executive read projection feed | Last-updated + stale indicator; replay idempotent; no cross-domain SQL joins in final target |
| CT18 | ALL → IS15 | Security/business audit append | Critical writes need atomic local audit intent or fail; replicate centrally with reconciliation |
| CT19 | ALL → IS16 | Job/file/notification delivery | Bounded retries/DLQ; domain-signed authorization context; no blanket service-user permissions |
| CT20 | IS16 → ALL | Transport delivery / retry receipt | At-least-once delivery + consumer deduplication, no exactly-once claim |

### بروتوكول العقود المقترح

- الأمر/query له schema version وactor/system audience/scope/resourceRef/requestId/correlationId/expectedVersion عند التنازع؛ idempotencyKey للكتابات ذات الأثر، timeout محدد وpagination وحد أعلى. responder لا يثق في actor JSON عادي قادم من browser.
- status errors ثابتة: UNAUTHENTICATED / FORBIDDEN / CONFLICT / STALE_REFERENCE / VALIDATION / TEMPORARY_UNAVAILABLE / NOT_IMPLEMENTED. مثال مخطط وليس API حالياً: ConfirmPayment(orderRef, attemptRef, evidenceRef, amountMinor, currency, idempotencyKey) يعيد paymentFactRef/version/outcome؛ Commerce يقرر انتقاله بعقده، لا دفع أو PAID من جهة العرض.
- Event envelope: eventId/producerSystem/type/schemaVersion/aggregateId/aggregateVersion/occurredAt/correlationId/minimalPayload. المنتج يملك الحقيقة وoutbox intent داخل نفس commit، المستهلك يملك inbox/dedup والoffset وإصلاح إسقاطه؛ IS16 dispatcher لا يغيّر payload ليصنع حقيقة. at-least-once لا exactly-once.
- في المرحلة المحلية استدعاءات typed ports لا HTTP loopback بين كل موديول؛ بنود transport/auth/timeouts تُختبر عبر adapter شبكة لاحقاً. الأنواع وحدها لا تتحقق من payload خارج العملية؛ runtime validation لازمة عند الحدود.
- لا chains متزامنة طويلة ولا دورات مطلوبة وقت boot: اكتب في المالك، وافصل side effects. shared IAM والسياسة والتخزين تبعيات معروفة لا استقلال وهمي. IS01/IS14 لا يكونان شرط تشغيل لكل طلب/محرك لمجرد التقارير والذكاء.
- topology لا يعني نشر جميع الروابط أو الاعتماد على provider مدفوع. Secrets خادمية فقط؛ ضوابط الكلفة القائمة لا ترفع، Stripe يبقى test-only.

### الاستلام والمخزون حالة مانعة للاستخراج السريع

E13 يثبت savepoint يجمع تحديث receipt وحركات Inventory. محلياً نحفظ وحدة transaction/context عبر خدمات المالكين من composition root؛ لا foreign SQL بالواجهة الجديدة. النقل إلى خادمين يحتاج إعادة تصميم workflow إلى receipt PENDING_STOCK ثم stock operation idempotent وack وإقفال POSTED، مع reconciliation/compensation مدروسة وعدم إتاحة كمية مرتين. **هذا التغيير غير معتمد** ويحتاج سياسة حالات واختبارات fault injection قبل الاستخراج؛ لا ندعي إمكان النقل بتبديل URL وحده.


# 6. مسارات الدخول والهوية والصلاحيات

**النطاق المقترح كما طلبه المالك:** https://ayrovi-beta1-moo8.onrender.com . لا DNS أو subdomains أو config تعديل. المسارات أدناه مرشحة وليست روابط تفعيل، ولا يُطلب فتحها الآن. كل واجهة لها login وshell وentry منفصلة، لا إعادة توجيه إلى AdminApp شامل.

| النظام | المدخل | تسجيل الدخول | API موظفين مقترحة |
|---|---|---|---|
| IS01 | /control | /control/login | /api/systems/control/v1 |
| IS02 | /commerce | /commerce/login | /api/systems/commerce/v1 |
| IS03 | /finance | /finance/login | /api/systems/finance/v1 |
| IS04 | /catalogue | /catalogue/login | /api/systems/catalogue/v1 |
| IS05 | /inventory | /inventory/login | /api/systems/inventory/v1 |
| IS06 | /purchasing | /purchasing/login | /api/systems/purchasing/v1 |
| IS07 | /logistics | /logistics/login | /api/systems/logistics/v1 |
| IS08 | /crm | /crm/login | /api/systems/crm/v1 |
| IS09 | /discovery | /discovery/login | /api/systems/discovery/v1 |
| IS10 | /aywebs-ops | /aywebs-ops/login | /api/systems/aywebs-ops/v1 |
| IS11 | /cms | /cms/login | /api/systems/cms/v1 |
| IS12 | /merchant-ops | /merchant-ops/login | /api/systems/merchant-ops/v1 |
| IS13 | /ads-ops | /ads-ops/login | /api/systems/ads-ops/v1 |
| IS14 | /intelligence | /intelligence/login | /api/systems/intelligence/v1 |
| IS15 | /admin | /admin/login | /api/systems/admin/v1 |
| IS16 | /platform | /platform/login | /api/systems/platform/v1 |

نستخدم /aywebs-ops و/merchant-ops و/ads-ops لتوضيح أن هذه شاشات تشغيل موظفين لا صفحة اكتساب/تاجر/إعلان عامة. /admin مخصص للحوكمة (IS15). /identity داخل صلاحية IS15 إن لزم بروتوكول IAM لاحق؛ ليس نظام أعمال سابع عشر. /erp ليس إلزامياً؛ الأمثلة في التكليف ليست حجز URL.

### بدائل تسجيل الدخول — قرار أمني يحتاج اعتماداً

| البديل | يحقق صفحة دخول مستقلة؟ | الأثر | التوصية |
|---|---|---|---|
| 16 سجلاً لكلمات المرور والهويات | نعم | إعادة تعيين/تعطيل/MFA متكرر وهوية متضاربة وتكلفة أمنية | غير موصى به دون حاجة مثبتة |
| IAM موحد مع login خاصة لكل نظام، membership وsession/audience منفصلة، authentication مطلوب عند دخول نظام جديد | نعم، لا وصول نظام بمجرد دخول آخر | تعطيل مركزي وهوية مرجعية مع تفويض وعزل جلسات تطبيقي؛ IAM تبعية مشتركة | موصى به للمرحلة الأولى، لا يُفعّل بهذا التقرير |
| IAM مع SSO اختياري وتفويض منفصل | نعم، لكنه قد يتجاوز إعادة كلمة المرور | تجربة أيسر لكن سياسة reauth وlogout وstep-up تحتاج قراراً | خيار لاحق لا مفترض موافقة |

**الموصى به تفصيلاً:** دخول أولي خاص بكل تطبيق يستدعي authority الهوية لا يعيد استخدام cookie الإدارة العامة. session id عشوائي opaque خاص بالنظام مخزن كhash مع actor/systemId/audience/policyVersion/expiry/auth_time/mfa؛ cookie host-only/Secure/HttpOnly/SameSite واسم فريد وPath مطابق API النظام كما سجل 05. الـcookie Path عامل إرسال وليس حاجز أمان. SessionStorage للCSRF namespaced per-system؛ التبديل/تجديد CSRF لا يبطل tab لنظام آخر. لا نسخ legacy CSRF key. مدة الجلسة وإعادة التحقق SLA يقرران أمنياً قبل التنفيذ، لا تمديد تلقائي للـ8 ساعات الحالية.

طلب تشغيل أي نظام يتحقق من session audience **ثم** membership/role/action/resource/scope وCSRF للكتابة والتحقق من Origin/redirect. `systemId` من الخادم لا header browser موثوق. `returnTo` path محلي مسموح لنفس النظام، لا open redirect، لا tokens في query. عند فصل الخوادم لاحقاً، بروتوكول auth code أحادي الاستخدام مع state/nonce/PKCE حيث يلزم أو بديل مدروس؛ لا تمرير cookie إلى origin آخر.

**logout:** تسجيل خروج نظام واحد يلغي session النظام فقط؛ global logout وتعليق هوية/تغيير منح يلغيان جميع sessions أو يرفضانها ضمن نافذة معلنة ومختبرة. sensitive actions تتحقق grant حي وstep-up؛ لا الاعتماد على كاش صلاحيات قديم بلا حد. لا يملك app آخر token مالي بالتوارث. لا وظيفة «تبديل دور» تعطي سلطة مالك.

### مصفوفة أدوار مقترحة، لا تعيينات أشخاص

| النظام | أدوار الوظيفة المرشحة | مثال الإجراء الحساس |
|---|---|---|
| IS01 | قارئ قيادة؛ محلل مؤشرات؛ مدقق قراءة | نشر تعريف مؤشر بإصدار؛ لا تغيير معاملة |
| IS02 | موظف طلبات؛ مسؤول تسعير؛ معتمد تجاري | تعديل عرض قبل الالتزام أو طلب إلغاء عبر عقد؛ شروط المال والتنفيذ مستقلة |
| IS03 | مراجع إثباتات؛ معتمد مالي؛ مدقق مالي | تأكيد حقيقة دفع أو استرداد بصلاحية وتحقق ومنع تكرار الأثر؛ سياسة موافقتين للمراجعة |
| IS04 | محرر منتج؛ مراجع كتالوج؛ ناشر | اعتماد تعديل منتج دون تغيير لقطة طلب قائم |
| IS05 | أمين مخزون؛ معد جرد؛ معتمد تسوية | ترحيل حركة append-only بسبب ومرجع؛ لا تعديل تاريخ حركة |
| IS06 | مشتريات؛ مستلم بضاعة؛ معتمد أمر شراء | ترحيل استلام جزئي يطلب حركة stock بمعاملة محفوظة |
| IS07 | مراجع وصول؛ منسق تجهيز؛ مراقب شحن | اعتماد مستند أو تسجيل تسليم بإثبات وفق عقد منفصل؛ لا تغيير مالي |
| IS08 | مسؤول علاقة؛ موظف دعم؛ مشرف فريق | دمج أو ربط ملفات بتفويض ومراجعة هوية؛ لا دمج هاتف تلقائي |
| IS09 | مشغل محرك؛ مراجع مصدر؛ مسؤول ضوابط مزود | إعادة محاولة محدودة أو تعديل ضابط محرك بتفويض؛ لا شراء من البحث |
| IS10 | مراجع اكتساب؛ منفذ شراء؛ معتمد استثناء | طلب شراء بعد تحقق الحالة والمال؛ الأدوار لا تمنح دفعاً حياً الآن |
| IS11 | محرر؛ مراجع محتوى؛ ناشر؛ مراقب تفاعل | نشر نسخة مراجعة مع صلاحية وأثر؛ لا نشر من وجود رابط معاينة |
| IS12 | مراجع تاجر؛ مسؤول علاقة تاجر؛ معتمد تحقق | اعتماد تاجر بعد سياسة وعقود؛ لا صرف أو KYB حقيقي بهذا المقترح |
| IS13 | مخطط حملة؛ مراجع إعلان؛ محلل قياس | اعتماد إطلاق مشروط بميزانية وسياسة وconsent؛ لا إنفاق الآن |
| IS14 | محلل جودة؛ مسؤول سياسة AI؛ مراجع إصدار نموذج | اعتماد نسخة نموذج بعد تقييم؛ ممنوع قرار مال مستقل |
| IS15 | مسؤول هوية؛ مسؤول عضويات؛ مدقق؛ وصول طوارئ مضبوط | منح وصول نظام/تعليق حساب مع MFA وتدقيق؛ لا تعيين مسؤول إصدار من الكود |
| IS16 | مشغل منصة؛ مشغل مهام؛ قارئ مراقبة؛ مخول استرجاع لاحق | إعادة محاولة آمنة محدودة أو تشغيل إجراء معتمد؛ لا restore حي تلقائي |

التفويض المقترح مثل finance:payment.confirm:organization أو catalogue:product.publish:branch؛ الأمثلة ليست grant keys منشأة. access=membership ∧ role action ∧ resource scope ∧ policy ∧ session audience. Default deny. separation of duties للأموال والمنح/إعادة المحاولة الخطرة موصى به ويحتاج policy review؛ لا نعين أشخاصاً ولا نمنح الأدوار تلقائياً من أربعة أدوار legacy. compatibility matrix تحافظ على الأذونات الحالية أثناء الانتقال؛ تغيير access policy عن baseline، خاصة legacy-wins، **تغيير أمني معتمد منفصلاً** لا إصلاح صامت. اختبار منع أقدم route ضروري لمنع bypass.

### حدود أمان أصل واحد لا يمكن إخفاؤها

نفس host/origin يعني JS مخترق في CMS قد يرسل طلبات same-origin إلى Finance، وقد يقرأ استجاباتها وCSRF إذا لدى المتصفح جلسة مخولة. Path/cookie names/CSP والتقسيم بالبناء لا تصنع isolation origin كاملاً. CSP صارم ومنع HTML غير موثوق/sandbox previews ورفع ملفات غير تنفيذي وtrusted dependencies وserver RBAC تقلل الخطر ولا تلغيه؛ Origin/CSRF لا يعالجان same-origin XSS. isolation قوي قد يتطلب origins/subdomains منفصلة مستقبلاً مع سياسة CORS/cookie/identity جديدة؛ هذا خارج constraint المرحلة الأولى ولا نزعم العكس. إن كان العزل من XSS بين التطبيقات شرطاً مطلقاً، لا go-live حتى يراجع المالك قيد origin الواحد.

### التوجيه والتوافق

ترتيب middleware مقترح: API/auth exact prefixes → static system assets → system login/callback/deep links → old admin compatibility → public/legacy fallbacks. لا ترسل SPA HTML إلى /api أو uploads أو callbacks أو ملفات مفقودة. history fallback يطابق system boundary وليس prefix مشابه؛ يختبر trailing slashes/encoded path/queries/HTTP methods/cache headers.

كل ?section= قديم وخيارات request/focus/back-forward لها mapping سجل 02. مرحلياً legacy entry يستدعي نفس services والguards، ثم read-only/redirect GET مصرح بعد parity. POST لا redirect عاماً؛ adapter خادمي يحافظ على method/body/CSRF والauthority الجديدة أو يرفض بتوجيه واضح، بلا bypass قديم. روابط return للعملاء والدفع/native OAuth/public shares لا تتغير. E07 يثبت أن السماح الحالي لمسار لا يثبت surface جديدة، لذلك collision analysis من literals فقط يحتاج staging verification قبل اعتماد التنفيذ.


# 7. تصورات الواجهات وتجربة الاستخدام

**التسليم المرئي:** designs/INDEX.html يربط 16 تصور تشغيل و16 تصور login مستقلين، كلها HTML ساكنة داخل الحزمة، لا كود تطبيق ولا بيانات حقيقية ولا endpoint. افتح الصفحة محلياً؛ النماذج والأزرار غير متصلة وغير قابلة لإرسال كلمة مرور. أسماء وحالات الصفوف توضيحية وموسومة، لا screenshot للشيفرة الحالية. لم يجر browser usability/RTL/accessibility validation؛ الفحص البنيوي فقط.

الهوية المشتركة مبنية على E18/E19: أسود/أبيض/رمادي وخط عربي fallback محلي؛ لا خط أو صورة خارجية، لا أزرق ولا أصفر على أزرار إدارة. شعار نصي ZAYROVI مؤقت في التصور وليس إعادة رسم للشعار الرسمي. ليس المطلوب فرض shell واحد؛ المشترَك atoms فقط (type scale، focus، spacing، controls، branding). اختلاف التصميم يكون في hierarchy/navigation/task model/density وليس تغيير لون كل نظام.

| النظام | نمط التجربة | سيناريو المراجعة | تسجيل الدخول |
|---|---|---|---|
| IS01 ZAYROVI Control | briefing | قراءة استثناءات اليوم ثم فتح السجل في نظامه المالك | /control/login |
| IS02 ZAYROVI Commerce | casework | مراجعة طلب ثم عرض السعر والرصيد المستحق وطلب إجراء من المالك | /commerce/login |
| IS03 ZAYROVI Finance | reconciliation | مقارنة إثبات بمطالبة ثم إظهار فرق وقيمة ومرجع قبل قرار مخول | /finance/login |
| IS04 ZAYROVI Catalogue | catalogue | مراجعة فرق بيانات منتج قبل اعتماد نسخة | /catalogue/login |
| IS05 ZAYROVI Inventory | stock-grid | فحص كمية وموقع ثم إدخال حركة ومراجعة أثرها قبل الترحيل | /inventory/login |
| IS06 ZAYROVI Purchasing | procurement | فتح أمر شراء ثم مقارنة المطلوب بالمستلم والفروقات | /purchasing/login |
| IS07 ZAYROVI Logistics | timeline | تتبع طرد من المستند إلى المراجعة والتجهيز، مع إظهار خطوة لم تثبت | /logistics/login |
| IS08 ZAYROVI CRM | relationship | فتح ملف علاقة والتذاكر مع ملخص طلب مقنع ورابط لنظامه | /crm/login |
| IS09 ZAYROVI Discovery | engine-lab | فحص بحث Lens ومصدره وثقته مع ضوابط كلفة بلا استدعاء حقيقي | /discovery/login |
| IS10 ZAYROVI AYWEBS Operations | exception-board | نقل طلب من انتظار المراجعة إلى إجراء واضح مع تاريخ وروابط | /aywebs-ops/login |
| IS11 ZAYROVI CMS | editorial | مراجعة مقال وموضع منتج ثم معاينة قبل النشر | /cms/login |
| IS12 ZAYROVI Merchant Operations | onboarding | فحص ملف تاجر نموذجي وقائمة وثائق ناقصة؛ ليست عملية قائمة | /merchant-ops/login |
| IS13 ZAYROVI Ads Operations | campaign-planner | تخطيط موضع ثم مراجعة الوسم والقياس وحد الميزانية | /ads-ops/login |
| IS14 ZAYROVI Intelligence | evaluation | مقارنة نسختين على dataset مرخص ثم فحص الانحراف قبل اعتماد | /intelligence/login |
| IS15 ZAYROVI Administration | policy-matrix | مراجعة عضوية نظام ثم نطاق المورد وصلاحية الموافقة قبل الحفظ | /admin/login |
| IS16 ZAYROVI Platform Operations | operations | فحص مهمة فاشلة وسببها ثم خطة retry تمنع تكرار الأثر | /platform/login |

### فروق التصميم الوظيفية

- Control: صحيفة قيادة هادئة، مؤشرات مؤرخة، استثناءات وروابط فتح، لا CTA تغيّر الأعمال.
- Commerce: casework للطلب، قائمة/تفصيل/سياق، حالة تجارية منفصلة عن ملخص دفع وتنفيذ، تفويض للإجراء لا أخضر مبهم «مكتمل».
- Finance: مقارنة ثنائية مطالبة/إثبات وسجل زمني، إظهار amount/currency/فرق؛ زر الموافقة ليس مجموع payment attempts.
- Catalogue: بطاقة منتج كبيرة وvariant matrix وفروق مراجعة، عزل الكتالوج عن مصدر اكتشاف غير معتمد.
- Inventory: grid كثيف قابل لفحص المواقع والكمية وحركة append-only؛ أولوية الدقة ولوحة المفاتيح على تسويق البطاقات.
- Purchasing: أمر شراء وخطوطه والاستلام الجزئي وجهات الاعتماد، وليس Kanban عام يخفي الكميات.
- Logistics: رحلة timeline ومستندات/طرود منفصلة، حالات مجهول/لم يُثبت/غير متاح صريحة، لا نجاح افتراضي.
- CRM: relationship canvas مع activities/tasks/tickets وسياق مرخص، الحساب والأمان روابط مفوضة للهوية لا تعديل direct.
- Discovery: مختبر تجربة بمدخل/نتائج/أثر مصدر/كلفة/أخطاء لكل محرك؛ إعادة التشغيل قد تكون مكلفة لذلك disabled في النموذج.
- AYWEBS: exception board لانتظار مراجعة/إجراء/استثناء، روابط مصدر/طلب لا تمويه الشحن المؤجل.
- CMS: مساحة تحرير ومعاينة ومراحل نشر، فصل editorial product links عن sponsorship والتحصيل.
- Merchant: checklist وثائق وملكية عرض ومراجعة هوية؛ تصور مستقبلي لا تسجيل تجار فعلي.
- Ads: جدول مواضع وخطة زمنية وقياس/وسم، لا تفعيل حملة أو billing من النموذج.
- Intelligence: مقارنة نسخ وتجارب وdatasets وجودة، لا عرض معاملة عميل خام أو بوابة شراء.
- Admin: matrix عضوية/دور/scope مع audit diff؛ ليس قائمة جميع أنظمة الأعمال، وروابط اختيارية لا embed لتشغيلها.
- Platform: بنية خدمات/queues/retries ومؤشرات freshness، السرية والأثر قبل زر retry.

### حالات تجربة إلزامية قبل اعتماد التنفيذ

لكل واجهة: loading/empty/denied/expired-session/error/retry/stale/partial-success؛ المرشحون غير الجاهزين NOT_IMPLEMENTED لا empty success. form validation قابل للوصول، error summary وkeyboard/focus/escape، تأكيد الإجراء الخطر وسبب وbefore/after ومصدر truth. colour لا يكفي لحالة. اتجاه RTL مع bdi للأرقام والمعرفات وFR عند الحاجة؛ responsive 360/768/1440 وprint/export مخول. النماذج هنا تعرض هيكلاً responsive مقترحاً، لا تغطي كل الحالات أو درجات نجاح accessibility. mobile client ليس واجهة الموظفين؛ لا مرايا تلقائية لواجهاته.

**المراجعة:** يعرض المالك الشكل والسيناريو والكثافة والأدوار لكل نظام، وتُعاد صياغة التصميم قبل أي مساس بالواجهة الحالية. يمكن تغيير التصميم دون تغيير source-of-truth boundaries. تفاصيل microcopy والأيقونات والخط الرسمي والأبعاد النهائية واختبارات المستخدمين تبقى قبل اعتماد UI النهائي.


# 8. Admin بعد خروج الأنظمة

**Admin المقترح هو IS15، وليس منصة super-app مخفية.** تبقى فيه هوية الموظفين والمؤسسة والعضويات والمنح والحوكمة وسجل تدقيق مركزي وregistry إتاحة الأنظمة. Customer Identity سياق منفصل لخدمات المصادقة/الاسترداد، مع واجهة إدارة مخولة منفصلة عن CRM، لا انتحال صلاحية عميل من جلسة staff.

| الإجراء/الوظيفة | المصير المقترح | ما يبقى لـAdmin |
|---|---|---|
| الطلب والتسعير والترقيات التجارية | Commerce | أثر تدقيق ومنح وصول فقط |
| التحصيل/التقارير المالية/الهدايا specimens | Finance | قراءات تدقيق مقنّعة مخولة لا قرار تحصيل |
| الكتالوج/المخزون/المشتريات | أنظمة IS04/05/06 | تعريف مستخدم ومنح فقط |
| الوصول والتجهيز/التسليم | Logistics | رابط تدقيق لا workflow لوجستي |
| العلاقات والدعم | CRM | تعليق حساب/جلسة عبر سياق IAM فقط |
| المصادر والمحركات وAYWEBS | Discovery وAYWEBS Operations | registry عضوية وليس تشغيل البحث أو الشراء |
| المحتوى والمظهر | CMS | ضبط access؛ لا إعداد CMS عام متبقٍ |
| الذكاء والتجارب | Intelligence | منح الدور وتدقيق الوصول الحساس |
| لوحة القيادة | Control | لا تصير صفحة dashboard المختلطة legacy هي المدخل الأساسي |
| settings والملفات/التشغيل/events | حسب key-owner؛ النقل التقني إلى Platform | IAM policy والتدقيق الدلالي فقط |
| Merchant/Ads المستقبليان | IS12/13 بعد عقود واعتماد منفصل | حساب/عضوية بشرية مع grant لا تاجر معتمد تلقائياً |

**منع التداخل:** owner registry لكل field/key/action، سياسة default deny مقيدة بالنظام، repo access داخل المالك، contracts للمستهلكين، لا editor عام لكل جدول أو setting، لا global SUPER_ADMIN للأعمال بالتوارث. وصول الطوارئ مقيّد ومؤقت ومسبب ومدقق وبموافقة أمنية منفصلة. إمكان رؤية system registry لا يمنح business membership.

**المرحلة الانتقالية:** /admin الحالي يبقى كما هو حتى اعتماد/إثبات parity لكل مسار. بعد نقل جزئي تبقى الوظائف غير المنقولة في legacy عبر مسار توافق متفق عليه، وليس removal جماعياً. في cutover النهائي ينتهي معنى Admin المختلط ولا تزال bookmarks القديمة تُترجم؛ آلية التمييز بين /admin الحوكمة و?section القديم تُختبر أولاً. لا نغيّر سلوك /admin الآن ولا نحجز /admin-legacy فعلياً بهذا التقرير.


# 9. معمارية المرحلة الأولى على خادم واحد

**قيد المالك:** host/domain الحاليان؛ لا خادم أو قاعدة لكل نظام ولا شراء أو config تغيير في الدراسة. **التصميم المقترح:** 16 frontend build entries وscoped asset paths، وcomposition root خادمية تركب 16 API adapters/guards/ports، وSQLite/filesystem الحاليان خلف repos وstorage access interfaces محددة. views ثابتة تُخدم من نفس origin؛ لا browser localhost calls. internal adapters محلية typed calls، لا عبور شبكة مصطنع لكل إجراء.

**مستويات الاستقلال الواقعية:**

| البعد | المرحلة الأولى المقترحة | الحد المتبقي |
|---|---|---|
| الهوية المرئية والدخول | login/واجهة/جلسة وأدوار للنظام | identity authority مشتركة؛ ليست 16 كلمة مرور |
| الواجهة والبناء | entries/bundles/layouts واختبارات مختلفة | حزم brand/primitives مشتركة بضبط إصدارات، host نشر واحد |
| منطق العمل | domain public contracts وdependency gates | composition root مشتركة وتغيير contracts قد يؤثر مستهلكين |
| البيانات | مالك وحيد وrepos وkey partitions | ملف SQLite/صلاحية عملية مشتركان، لا isolation DB security كامل |
| النشر | build artifacts منفصلة قابلة للاختيار | backend release الحالي مشترك حتى إدخال آلية مستقلة بتكليف |
| الموارد/الفشل | limits/timeouts/queues/load-shedding | نفس event loop/CPU/disk/SQLite locking قد يعطل الجميع |
| أمان المتصفح | guards/sessions/primitives/review | origin واحد لا يعزل XSS كما بين origins |

**حدود الموارد المقترحة لا قياسات:** تقييد توازي OCR/AI وحجم uploads وpagination/cache/queue depth/timeouts/retry budgets لكل نظام. لا حد رقمي مزعوم قبل bench فعلي. bulk jobs لا تقفل event loop، وقد تحتاج worker على الخادم نفسه لاحقاً بتكليف، لا ضمن الدراسة. واحد host لا يساوي توافر مستقل.

**الإصدار والصيانة:** release manifest لكل artifact مع compatible contract versions وDB schema range وrollback compatibility؛ build frontend نظام واحد لا يفرض recompilation للجميع. backend shared changes تبقى integration suite متقاطعة. shared design primitives صغيرة بدون shared business shell؛ third-party packages أو upgrade خارج هذا التفويض. systemId/requestId بالlogs لا بيانات حساسة، وhealth/readiness يعكسان التبعيات ولا يسربان configuration.

**البيانات/القرص:** back up DB/WAL بطريقة متسقة مع الملفات الخاصة والربط والمؤشرات؛ اختبار restore في بيئة معزولة قبل ترحيل حقيقي. لا snapshot headers/hash-only شهادة استرجاع production. ترحيلات expand/contract بعد موافقة، بلا drop/rename أولاً؛ ترتيب migrations مركزي مؤقت مع owners يمنع السباق.

**معيار قابلية استخراج التصميم:** UI لا تعرف عنوان الخدمة النهائي؛ gateway relative URLs؛ كل systemDataAccess لا يعبر الجداول؛ لا process-global jobs غير مملوكة أو file paths متسربة؛ contract runtime validation وidempotency موثقتان؛ transaction coupling مسجل. ما لم يثبت ذلك بالاختبار يبقى «مصمم للقابلية» وليس extraction-ready.


# 10. الانتقال المستقبلي إلى خوادم مستقلة

لا وعد «نغيّر URL فقط». هدف الحدود هو تقليل إعادة كتابة business/UI، لكن extraction يتطلب تنفيذ واختبار adapters والتخزين والبيانات والعمليات. لا يشارك نظامان ملف SQLite عبر شبكة كحل للتوسع.

**مرشح pilot منفصل في النشر لاحقاً:** Control لأنه مشتق read-only وقابل لإعادة البناء، بشرط أن تغذية المقاييس والخصوصية صارت بعقد ولا joins مباشرة؛ بديل worker ثقيل لمنع حجب event loop إذا أثبت القياس الحاجة. لا نختار Payments أو Receipt/Stock أولاً قبل معالجة الذرية.

1. إثبات حاجة: قياس coupling/resource/deploy frequency وتكلفة وخطة موافقة مالك/نشر/تراجع؛ لا افتراض plan Render أو قدرة الشبكة من config.
2. readiness audit: كل مستهلك وعقد وإصدار وprivilege/data/file/job/cache/transaction مسجل. إزالة imports/SQL joins/locks وprocess state العابرة أو exception blocker موثق.
3. تنفيذ remote port adapter بعقد مصادق عليه (service identity/audience/key rotation وtimeouts)، gateway يبقي browser relative URL، لا كشف service address/token للمتصفح.
4. إن احتاج النظام قاعدة مستقلة: snapshot متسق + initial copy + catch-up/change log + reconciliation rows/IDs/amounts/history/attachments. writer authority واحد؛ لا dual-write غير ذري. خطة canonical ownership freeze/cutover وعودة، دون توقف كلي مزعوم.
5. الملفات: storage interface مع authorization/file classification وروابط مخولة قصيرة العمر؛ نقل bytes/checksums/refs واختبار الروابط والACL؛ لا افتراض S3 بمجرد env.
6. الهوية: validation service أو short-lived verifiable credentials بaudience وإبطال ومفاتيح؛ لا cross-origin cookies بالصدفة. origins منفصلة إن اعتُمدت لعزل XSS؛ CORS صارم وredirect allowlists واختبار logout وتعليق user.
7. المعاملات العابرة: redesign مسار الاستلام/المخزون والأموال/الطلب إلى مراحل معلنة مع outbox/inbox/idempotency/reconciliation/compensation قبل network cutover، لا fake distributed transaction.
8. إعادة توزيع المهام: lease/scheduler واحد وfencing لكل job، منع إرسال notification أو تنفيذ charge أو stock movement مرتين؛ مراقبة delivery lag/DLQ/backlog وخطة incident.
9. عقد compatibility tests/fault injection/load/restore rehearsal، shadow reads لا writes، canary traffic مقيّد ثم compare ثم cutover، إبقاء fallback خلال نافذة retention معتمدة.
10. لا إزالة legacy path أو schema قديم حتى انتهاء نافذة التوافق والتحقق والتوقيع. الرجوع ليس استعادة DB قديمة فوق كتابات حقيقية جديدة؛ reconcile/forward-fix بحسب حالة الالتزام.

حتى بعد الفصل، عقود IAM/storage/events مشتركة قد تؤثر الجميع؛ الإصدارات المتوافقة والحدود والمراقبة تقلل الأثر ولا تضمن أن تعديل أي نظام لا يؤثر أبداً على غيره.


# 11. خطة الفصل والاختبارات والمخاطر والتراجع

كل المراحل أدناه **مقترحة وغير منفذة**. لا timeline أو تعيين موارد مختلقاً؛ المدد بعد inventory واختيار pilot. الاعتماد المعماري لا يصبح أمر نقل تلقائياً.

| المرحلة | النطاق | شرط الدخول | شرط الخروج/التراجع |
|---|---|---|---|
| G0 مراجعة واعتماد | الغاية/حدود 16 نظاماً ثم UX/مسارات/IAM على دفعات | الدراسة الحالية | موافقة مفصلة مع الاستثناءات؛ لا كود قبل أمر تنفيذ |
| G1 baseline وتنقيب | manifests لكل وظيفة/endpoint/table/key/writer/file/job/caller/permission/transaction | تكليف read-only مناسب ومصدر معروف | لا unresolved critical dependency؛ baseline استرجاع اختُبر معزولاً؛ لا تغييرات تشغيلية |
| G2 عقود وحدود | domain public interfaces/adapters وdependency gates وcompatibility؛ لا UI redesign بعد | manifests موقعة/قبول السلوك | old/new parity على بيانات fixtures وحواف؛ rollback adapter فقط، لا fork logic |
| G3 أساس الدخول والتوجيه | IAM/sessions/audience/role mapping + multi-entry build على بيئة معزولة | مراجعة أمنية وإذن واجهات صريح | negative tests/CSRF/callback/session/alias ناجحة؛ لا توسيع legacy grants أو bypass |
| G4 pilot قائم محدود | Catalogue read-only browser surface، ثم تحرير/اعتماد بعد UX؛ نهج pilot قابل للمراجعة | عقد Catalogue ومراجع المستهلكين وUX معتمدة | parity+data preservation+fallback؛ لا تغيير سعر/stock؛ freeze writes عند mismatch |
| G5 تدرج المجالات | CRM/CMS ثم Inventory/Purchasing/Logistics ثم Commerce/Finance/AYWEBS بعقود رحلة واحدة | security/data/UX gates لكل نظام، group3 policy قبل المال/التنفيذ | صفر فرق غير مفسّر، traces/receipts/audit، لا cutover دومينو |
| G6 الأسطح المتخصصة | Discovery/Intelligence/Control/Platform/Admin وفق dependency graph | الحدود الداعمة قد تظهر مبكراً كadapters؛ ليس ترتيباً تقويمياً جامداً | المقاييس لا تعتمد SQL عابر؛ Admin حوكمة فقط بعد خروج آخر workflow |
| G7 قدرات مستقبلية | Merchant/Ads/ZPIC/ZDRE المتكاملة | تكاليف وسياسات وعقود مستقلة | ليست تنفيذ فصل لميزة مكتملة؛ WP جديد لا feature creep |
| G8 إغلاق التوافق/استخراج | تنظيف استثناءات واستقلال نشر مرشح | reconciliation ونافذة توافق واعتماد release صريح | retiring contracts مع إشعار وتحقق؛ لا drop مفاجئ |

**تفصيل G4 المقترح:** 1) GET catalogue خلف facade متوافق؛ 2) UI/login الجديدة داخلياً بلا user traffic؛ 3) shadow read compare محلي/معزول؛ 4) مستخدم مخول محدود، القديمة read-only إن بدأت الجديدة الكتابة؛ 5) تعديل منتج واحد مصرح مع versions/audit؛ 6) مراجعة consumers (Commerce/Inventory/CMS)؛ 7) تعميم بعد قبول. لا إرسال طلب ظلي من نوع write أو مزود مدفوع. Pilot catalogue لا يؤخر adapter هوية مشترك كاعتمادية أمنية ولا يمنح أمر تنفيذ له.

### مصفوفة اختبارات القبول المقترحة — لم تنفذ هنا

| ID | الاختبار | قبول/تراجع |
|---|---|---|
| T01 | inventory snapshot: IDs/history/record refs/file refs + hashes | baseline موثوق وفروقات مفسّرة؛ لا حذف بيانات CMS |
| T02 | import/data-access gates | لا import لتنفيذ نظام آخر أو SQL كتابة عابرة بلا استثناء محدود ومراجَع |
| T03 | build/login/deep-link/assets لكل نظام | غياب runtime import لـAdminApp الشامل؛ لا scripts النظام الآخر على login أو bundle |
| T04 | جلسة CRM على Finance API وlegacy bypass | 401/403 بالauthority الصحيحة؛ GET مباشر/POST/exports/jobs يشمل scope؛ deny ليس إخفاء زر |
| T05 | CSRF/origin/logout/session expiry/MFA/role revoke | عدم فساد tabs أخرى؛ رفض audience خاطئة؛ grant revoke وglobal logout ضمن نافذة معتمدة |
| T06 | SPA routing order/public callbacks/uploads/API/method/query | لا HTML بدل API أو تضييع body/request/focus أو redirect خارجي |
| T07 | parity أسعار/دقة/عملة/quote expiry/order snapshot | لا تغيير معادلة أو رسوم أو snapshot صامت؛ أي فرق غير مفسر no-go |
| T08 | stock/receipt concurrency/partial/damaged/double-submit/crash | receipt وstock متسقان، لا حركة مرتين أو رصيد سالب أو نجاح receipt دون stock |
| T09 | payment proof/replay/refund/partial/full/order state | لا PAID من عربون أو جمع attempts؛ اختبار test-only؛ عقود policy معتمدة أولاً |
| T10 | outbox/inbox/delivery replay/DLQ/ordering/version conflicts | لا فقد fact التزم أو تكرار أثر؛ repair/read models موثق |
| T11 | file privacy/path traversal/content preview export PII | لا ملف خاص عام أو active CMS HTML يكسر الحدود؛ threat model same-origin معروض |
| T12 | loading/empty/denied/stale/error/RTL/FR/keyboard/mobile-width | مراجعة بشرية وتحقق تقني؛ disabled/NOT_IMPLEMENTED لا نجاح وهمي |
| T13 | backup/restore + artifact rollback + migration reopen | اختبار معزول مع last-write reconciliation؛ لا restore قديمة فوق data جديدة |
| T14 | measured load/CPU/event loop/SQLite lock/OCR/queue limits | ميزانية أداء تقر قبل test؛ لا إقرار سعة بلا أرقام؛ توقف pilot عند breach |
| T15 | provider failure/network timeout/central IAM/storage outage | fail safely؛ استمرار الوظائف غير التابعة عند الإمكان؛ لا allow-all أو إشعار شراء مزدوج |
| T16 | consumer contract versions + mobile/public API regressions | لا كسر mobile/checkout/links أو public fields/privacy؛ contract versions مثبتة |

### أخطر المخاطر وكيف نتعامل معها

| الخطر | الدليل/السبب | الحد/القرار |
|---|---|---|
| استقلال اسمي فقط | reuse AdminApp + cookie + DB unrestricted | entries وrepos وaudience وguard tests؛ measure enforcement لا الاسم |
| تضخم 16 نظاماً | صيانة أدوار/تصاميم/builds | shared atoms لا shared workflow، بناء تدريجي، budgets لصيانة contracts، المستقبل غير متاح |
| إبطال صلاحيات دون قصد أو bypass legacy | legacy-wins E05 / واجهات قديمة | before/after authorization matrix وتكليف تغيير أمني منفصل؛ لا broad SUPER_ADMIN افتراضي |
| XSS عابر للأنظمة | origin واحد | threat acceptance وCSP/preview sandbox وguards؛ أصل مستقل عند اشتراط isolation أقوى |
| process أو DB lock واحد يعطل الكل | same server/SQLite | limits/fault tests وخطة workers/extraction بقياس لا وعد توافر كامل |
| كسر الذرية أو ازدواج الأموال/stock | E13 وnative AYWEBS facts | transaction ledger، idempotency، reconcile، لا remote pair سريع |
| فقد ملفات/تخصيص CMS أو سجلات | نقل rows بلا bytes/keys/history | consistent DB+file backup وrestore rehearsal، عدم حذف القديم |
| صلاحيات platform أو intelligence أوسع من اللازم | shared services/data | purpose-scoped access؛ secrets masked؛ no blanket data export |
| اختلاف UX عن حاجة المستخدم | wireframes لم تجرَّب | مراجعة سيناريو لكل نظام قبل design approval، لا تغيير قائم أثناء الدراسة |

### خطة التراجع التشغيلية المقترحة

قبل cutover: artifacts/route map/flags/config hash وDB schema compatibility ومصادر الحقيقة الحالية محفوظة، restore معزول وإذن مسؤول الإصدار (غير معيّن هنا) ونقطة قرار owner. لا أرقام RPO/RTO مقدمة كحقائق؛ تُحدد وتُقاس في rehearsal.

**متى نتوقف:** فرق مالي/رصيد غير مفسّر، تسريب صلاحية/PII، lost/duplicated side effect، كسر consumer contract أو backup non-restorable. يجمد النظام المتأثر الكتابات الحساسة؛ لا نمحو الأدلة أو نعيد المحاولة آلياً بلا idempotency.

**رجوع UI فقط:** gateway يعيد artifact القديم المتوافق بالschema والعقد وبنفس writer، وتترجم session/CSRF بشكل معتمد أو يطلب login؛ لا إلغاء أمان العزل للرجوع. **بعد writes جديدة:** نختار writer واحداً، نوقف route الجديد، نسجل high-watermark/operation IDs ونصالح intents والدفعات والحركات والرسائل؛ rollback واجهة لا DB rewind. **بعد migration غير عكوسة:** forward-fix أو restore في نسخة معزولة مع replay معتمد، لا down-migration destructive أو overwrite للقاعدة الحية. **provider side effects:** لا إلغاء charge أو إعادة stock تلقائياً؛ compensation business action بتفويض وأثر.

بعد الرجوع يراجع قبول السلوك والبيانات والخصوصية مع owner قبل إعادة الفتح. الflags/adapters/النسخ وسائل موصى بها غير مضافة للتطبيق حالياً.


# 12. حدود التسليم وخطوات اعتماد المالك

## ماذا أُنجز فعلاً؟

دراسة وتصاميم ساكنة وسجلات ومخططات، وإسناد كل section معلن إلى هدف رئيسي مع split للأفعال المختلطة. راجعت الشيفرة المستهدفة وبصمات مصادر الخريطة السابقة. لم يُنشأ تطبيق جديد أو login حقيقي أو schema أو مسار دخول حقيقي؛ لم تُنقل وظيفة أو ملف مصدر أو بيانات، ولم تُغيّر الهوية الحالية أو التصميم أو الاستضافة.

## ما الذي اعتمده توجيهك وما الذي بقي؟

المعتمد: هدف دراسة أنظمة متخصصة بدخول وتشغيل منفصلين، وحدود استقلال حقيقية، ضمن host/domain الحاليين، مع حفظ الموجود وخطة انتقال. المقترح الذي يحتاج مراجعتك: أسماء وتعداد composite systems، /slugs، المعمارية التفصيلية، نموذج IAM/session وSSO الاختياري، تقسيم البيانات/الأدوار، UX لكل نظام، مراحل/pilot وسياسات التشغيل. حدود مجموعتي بيانات العميل والمنتج السابقة محفوظة؛ مجموعة الطلب/الدفع/التنفيذ لم تعتمد بهذه الرسالة.

| خطوة الاعتماد | ما يقرره المالك | ما ينجزه المطور بعده، ضمن تكليف مستقل عند التنفيذ |
|---|---|---|
| A هيكل الأنظمة | هل الـ16 وحدود composites وتخصص Admin مناسبة؟ | تحديث ملحق اعتماد لا نقل كود |
| B الدخول والأمن | IAM موحد مع login وsession منفصلين؟ إعادة تحقق لكل نظام؟ خطر origin مشترك؟ | threat model وauthorization compatibility matrix وخيارات الجلسات |
| C الهوية والمسارات والتصميم | مراجعة كل نظام أو دفعات صغيرة: السيناريو/layout/login/roles والslug | تعديل prototypes؛ لا تطبيق واجهة قبل تصريح |
| D العقود والسياسات | data-owner/action/state/transactions/financial rules والتقاطعات غير المحسومة | contracts وتحديد acceptance fixtures؛ لا formula change ضمنياً |
| E أمر تنفيذ pilot | مساحة وملفات/طبقات وبيئة واختبارات/rollback ومسوؤل إصدار وحدود | التنفيذ فقط حين أمر صريح، لا يطلقه قبول الدراسة وحده |

الاقتراح أن نبدأ بمراجعة A، لا نطلب توقيع 16 واجهة ومصفوفة أمان وسياسات مالية دفعة واحدة. لا تعيينات أشخاص مختلقة أو SSO/security policy مفروضة.

## حالة التحقق

تفصيل آلي في evidence/verification.json. فحوص هذا التسليم: SHA256 للمصادر والملفات السابقة، current workspace extraction/parity، تغطية 16↔16 و31 مجالاً، إحالات contracts والمسارات uniqueness، JSON/CSV، كل local HTML links وIDs، رفض scripts/forms الفعلية/external assets في التصورات، تحليل XML للرسوم، حفظ branch/HEAD/index/tracked diff، manifest وZIP CRC/per-file checksum. هذه فحوص توثيق وليست T01..T16 اختبارات التطبيق المذكورة في خطة التنفيذ.

لم أُشغّل server أو imports تطبيق أو DB أو migration أو HTTP للعنوان الحي أو مزود أو اختبارات npm أو browser/device/accessibility/performance/security. لا تثبيت/ترقية dependencies أو تغيير إعداد، ولا commit/push/deploy. الاقتباس من اختبار تاريخي في وثيقة source ليس إعادة تنفيذ له الآن. التصاميم مراجعة بنيوية لا اعتماد بصري/وظيفي أو شهادة عزل كامل.

**حالة الدراسة:** مسودة رسمية v0.1 مقدمة للمراجعة، متحققة بنيوياً ومربوطة بأدلة. **حالة المعمارية والتصاميم:** PROPOSED. **حالة الفصل:** NOT STARTED. **WP00:** لا إغلاق رسمي أو توقيع خريطة عامة جديد.
