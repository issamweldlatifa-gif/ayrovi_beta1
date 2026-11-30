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
