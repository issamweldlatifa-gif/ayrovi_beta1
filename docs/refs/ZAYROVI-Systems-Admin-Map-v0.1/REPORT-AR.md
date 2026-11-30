# ZAYROVI — خريطة الأنظمة ومساحات إدارتها
## النسخة 0.1 — الواقع من الشيفرة والمقترح للمراجعة

**التاريخ:** 29 نوفمبر 2026. **النطاق الوحيد:** ayrovi_beta1. **التفويض:** إعداد الخريطة فقط. **حالة المقترح:** PROPOSED — NOT APPROVED FOR IMPLEMENTATION.

## 1. الخلاصة التي تغيّر فهمنا

الإدارة الموجودة ليست مجرد قائمة صفحات بلا تنظيم: هناك BackOfficeShell، وسجل موارد، وسجل ERP modules، وتنقل وصلاحيات، وشاشات مجالات وواجهات API منفصلة جزئياً. توجد أيضاً مجموعات workspaces في الواجهة. لذلك لا نبدأ بإعادة بنائها من الصفر أو نقول إن النظام لا يملك modularity.

لكن توجد **ثلاث خرائط مختلفة**: BACK_OFFICE_DOMAINS بأربع فئات، وERP registry بمجموعات CORE/OPERATIONS/FINANCE/CONTENT/SYSTEM، وواجهة workspaces بست مجموعات. هذه طبقات تصنيف مختلفة لا تعني وحدها وجود تعارض وظيفي؛ لكنها لا تكفي لتحديد مالك البيانات والعقد. هدفنا توضيح العلاقة بينها قبل أي نقل.

**التوصية:** بوابة إدارة موحدة، ومساحات عمل واضحة، وأنظمة ذات حدود بيانات وعقود. ليست مساحة العمل خدمة مستقلة، ولا تحتاج كل وحدة قاعدة بيانات أو جلسة دخول أو تطبيقاً منفصلاً. مثال النظام الواحد قد يظهر في لوحة القيادة وفي مساحته التخصصية، لكن يظل له مالك حقيقة واحد.

## 2. ما الذي أُذن به وما الذي لم يعتمد؟

- DEC-022: الإذن الصريح برسم هذه الخريطة وتوثيقها، وقد نُفذ توثيقياً.
- DEC-023: الخريطة المنطقية وتجميع المساحات المقترحان **PROPOSED**؛ لا نعتمدهما نيابة عن المالك.
- DEC-019: تكليف مؤقت داخل WP00 فقط؛ لا مسؤول إصدار حي معين.
- DEC-020: فصل الحساب والمستلم وعلاقة CRM مع الربط، دون دمج آلي بالهاتف وحده.
- DEC-021: الكتالوج للمنتج، Inventory لكمياتنا وحجزنا، Commerce لعرض السعر؛ لا تغيير قواعد الحساب.
- حدود المجموعة الثالثة للطلب والدفع والتنفيذ ما زالت **مقترحة لم تعتمد**؛ قاعدة أن العربون ليس سداداً كاملاً معتمدة سابقاً ولا نغير شروطها.
- لا تغيير موقع أو موبايل أو لوحة إدارة أو مصدر أو API أو Schema أو استضافة، ولا تطبيق WP01 أو WP14. القيد القائم على تطوير واجهات الموقع لم يُلغ بهذا الرسم؛ أي تنفيذ admin يحتاج تكليفاً صريحاً وحدود واجهات.

## 3. الفرق بين الطبقات

| الطبقة | معناها | مثال | ما لا تثبته |
|---|---|---|---|
| نظام/Domain | مسؤولية عمل وبيانات وقواعد وعقود | Inventory | لا يعني خادماً أو repo مستقلاً |
| موديول تقني | وحدة شيفرة تنفذ جزءاً من المسؤولية | src/inventory/stock.ts | المجلد لا يثبت اكتمال كل الحد |
| مساحة إدارة Workspace | تنظيم شاشات لمستخدم مخول | المخزون: متاح/حركة/جرد | لا تملك البيانات بسبب مكانها |
| شاشة/Section | عرض/إجراء محدد | inventory-movements | ظهورها لا يمنح حق تنفيذ API |
| API | عقد خادم مع تحقق وصلاحية | /api/admin/inventory/* | وجود route لا يثبت نشره أو اكتمال الرحلة |
| مسار URL | وسيلة وصول إلى شاشة أو API | /admin?section=inventory | لا ينشئ نظاماً أو تكاملاً |
| صلاحية | سماح على إجراء/مورد | مصدرها تحقق الخادم | إخفاء زر ليس حماية كافية |

## 4. الخريطة الحالية — قراءة ساكنة لا اختبار إنتاج

الرسم: diagrams/01-current-admin.svg. جميع الصناديق وصف تركيب شيفرة ولا تعني أن كل رحلة تعمل في النشر.

**التنقل الحالي المثبت:** BackOfficeShell يكتب `/admin?section=…`، مع request/focus عند الحاجة. الدالة sectionFromAdminPath تقبل شكلاً أحادي المستوى `/admin/<section>` لتهيئة نفس الشاشة؛ لا تثبت دعماً لمسار هرمي مثل `/admin/finance/payments` ولا تطبيقاً مستقلاً. الظهور والإتاحة يعتمدان على بيانات التنقل وصلاحيات الخادم، لا مجرد صحة regex. M07/M08/M09.

**الخادم:** `/api/admin` يركّب admin router، الذي يركّب catalogue/inventory/purchasing/crm/finance/aywebs/core/arrival/back-office؛ محركات Lens وSourcing وAYWEBS وOCEREX وSBASE لها مداخل أخرى أيضاً. لا نخلط URL صفحة بـAPI prefix. M01/M02/M32.

**الواقع التقني:** Express/SQLite وملفات وحالة ومهام مشتركة بحسب اتفاق المشروع والشيفرة؛ الانفصال جزئي. لم نشغّل السيرفر أو نستدع DB أو نسأل HTTP أو نجرب حساب أدوار فعلياً. M14/M28/M29.

### مساحات العرض الحالية الست

| المجموعة | المساحات/sections المعلنة | حد الدليل |
|---|---|---|
| نظرة عامة | dashboard | تعريف عرض في M06؛ الظهور الفعلي حسب الدور غير مختبر |
| العملاء والعلاقات | crm-dashboard; customers; crm-parties; crm-contacts; crm-activities; crm-tasks; crm-issues; assistant-support; lens-requests; arrival-ingestion | تعريف عرض في M06؛ الظهور الفعلي حسب الدور غير مختبر |
| المبيعات والموارد | orders; aywebs-purchases; catalogue-products; catalogue-categories; catalogue-brands; inventory; inventory-movements; inventory-stocktakes; purchasing; purchasing-orders; purchasing-receipts; pricing; promos; erp-employees; erp-organization | تعريف عرض في M06؛ الظهور الفعلي حسب الدور غير مختبر |
| المالية والرقابة | reports | تعريف عرض في M06؛ الظهور الفعلي حسب الدور غير مختبر |
| المحتوى والمظهر | zayrovi-news; zayrovi-highlights; news; magazine-agent; social; stories; hero; home-featured; home-sections; public-nav; lens-section; arrivals; promotions; interface; design; products; brands | تعريف عرض في M06؛ الظهور الفعلي حسب الدور غير مختبر |
| الإدارة والصلاحيات | users; erp-permissions; erp-audit; audit; erp-events; erp-environment; settings; assistant; discovery-sources; discovery-markets; lens-lab; ai-discovery | تعريف عرض في M06؛ الظهور الفعلي حسب الدور غير مختبر |

هناك fallback «أدوات أخرى» إذا وردت عناصر غير مصنفة، وليس مجموعة ثابتة سابعة مضمونة الظهور. السجل الآلي يستخرج declarations فقط، لا يشغل resourceDescriptors أو navigation أو bootstrap.

## 5. الأنظمة مقابل تغطيتها الإدارية

هذه **24 خانة تحليلية** في النطاق، وليست 24 خدمة مستقلة أو 24 نظاماً مكتملاً. كل سطر يبين نوع الشيفرة والموجود من الإدارة والفجوة ومراجع الأدلة وربطه ببيانات WP00. حالات IMPLEMENTED, NOT FULLY VERIFIED وPARTIALLY IMPLEMENTED تصف النطاق المفحوص لا كل وظائف الإنتاج. ZDRE NOT FOUND محصور بالبحث السابق والقراءة المستهدفة الحالية، لا ادعاء مسح دلالي جديد لكل ملف. Merchant/Ads بهما مقدمات جزئية؛ لا قدرة كاملة مثبتة. صياغة planned/legacy في سجل ERP ليست حالة تدقيق ولا تصريح حذف.

| ID | النظام | الحالة الحالية | Sections / تغطية إدارية | مساحة مقترحة | مرجع |
|---|---|---|---|---|---|
| SYS01 | الهوية والصلاحيات | IMPLEMENTED, NOT FULLY VERIFIED | users; erp-permissions; erp-employees; customers | WS15 | M02 M05 M09 M20 |
| SYS02 | الكتالوج | IMPLEMENTED, NOT FULLY VERIFIED | catalogue-products; catalogue-categories; catalogue-brands; products; brands | WS04 | M02 M03 M09 M21 |
| SYS03 | التجارة والتسعير | PARTIALLY IMPLEMENTED | orders; pricing; promos | WS02 | M02 M03 M09 M16 M37 M38 |
| SYS04 | المدفوعات والمالية | PARTIALLY IMPLEMENTED | reports; orders (proof/payment actions) | WS03 | M09 M10 M11 M16 |
| SYS05 | المخزون | IMPLEMENTED, NOT FULLY VERIFIED | inventory; inventory-movements; inventory-stocktakes | WS05 | M02 M03 M09 M18 |
| SYS06 | المشتريات | IMPLEMENTED, NOT FULLY VERIFIED | purchasing; purchasing-orders; purchasing-receipts | WS06 | M02 M03 M09 M17 |
| SYS07 | الوصول والمستندات | PARTIALLY IMPLEMENTED | arrival-ingestion | WS07 | M02 M03 M05 M09 M23 |
| SYS08 | التجهيز والتسليم | PARTIALLY IMPLEMENTED | orders (delivery controls); arrival-ingestion (shipment/cartons) | WS07 | M09 M12 M23 M24 |
| SYS09 | العلاقات والدعم | IMPLEMENTED, NOT FULLY VERIFIED | crm-dashboard; crm-parties; crm-contacts; crm-activities; crm-tasks; crm-issues; customers; assistant-support | WS08 | M02 M03 M05 M06 M09 M19 |
| SYS10 | سجل الاكتشاف | IMPLEMENTED, NOT FULLY VERIFIED | discovery-sources; discovery-markets | WS09 | M03 M05 M06 |
| SYS11 | Z Lens | PARTIALLY IMPLEMENTED | lens-lab; lens-requests; ai-discovery; reports (usage) | WS09 | M01 M03 M06 M09 M36 |
| SYS12 | Z Sourcing | PARTIALLY IMPLEMENTED | No dedicated request-operations screen established in selected navigation sources | WS09 | M01 M22 M33 |
| SYS13 | SBASE | PARTIALLY IMPLEMENTED | No dedicated workspace established in selected navigation sources | WS09 | M01 M34 |
| SYS14 | OCEREX | PARTIALLY IMPLEMENTED | No dedicated workspace established in selected navigation sources | WS09 | M01 M35 |
| SYS15 | AYWEBS | PARTIALLY IMPLEMENTED | aywebs-purchases; dashboard (operations summary) | WS10 | M01 M02 M03 M09 M12 M13 |
| SYS16 | المحتوى والتجارة الاجتماعية | PARTIALLY IMPLEMENTED | news; magazine-agent; social; stories; hero; lens-section; home-featured; arrivals; promotions; interface; design | WS11 | M03 M06 M09 M26 |
| SYS17 | قدرات الذكاء الاصطناعي | PARTIALLY IMPLEMENTED | assistant; lens-lab; ai-discovery (partial views, not unified AI console) | WS14 | M01 M03 M25 |
| SYS18 | التحليلات | PARTIALLY IMPLEMENTED | dashboard; reports; ai-discovery; Lens/AYWEBS panels | WS01 WS14 | M02 M09 M15 |
| SYS19 | خدمات المنصة والتشغيل | PARTIALLY IMPLEMENTED | settings; erp-events; audit; operational panels within existing screens | WS16 | M01 M02 M07 M14 M28 M29 M31 |
| SYS20 | الأساس الإداري والحوكمة | IMPLEMENTED, NOT FULLY VERIFIED | erp-employees; erp-organization; erp-permissions; erp-audit; erp-events; erp-environment; users; audit | WS15 WS16 | M02 M03 M05 M09 M31 |
| SYS21 | ذكاء المنتجات | DOCUMENTED / PLANNED | No unified implemented ProductIntel workspace established | WS14 | M27 |
| SYS22 | التوصيات | NOT FOUND | No independent evaluated recommendation workspace found in bounded audit | WS14 | M26 M27 |
| SYS23 | التجار | PARTIALLY IMPLEMENTED | Catalogue/content precursors only; no verified end-to-end merchant workspace | WS12 | M03 M05 M21 |
| SYS24 | الإعلانات | PARTIALLY IMPLEMENTED | Published promotions/content precursors; no full Ads operations workspace verified | WS13 | M03 M05 M26 |

التفاصيل الكاملة في registers/02-systems-and-admin-coverage.json وCSV، بما فيها مواقع API ومراجع البيانات والمسؤوليات والفجوات. نجمة المسار `*` تعني عائلة مواضع أو routes لا endpoint حرفياً جديداً. النص No dedicated يعني لم تثبت مساحة في المصادر المحددة، لا أن الشيفرة غير موجودة.

## 6. المساحات المقترحة — ليست مسارات أو شاشات منفذة

الرسم: diagrams/02-proposed-systems-workspaces.svg. جميع حدوده متقطعة لأنها توصية تجميع للمراجعة، حتى حين يعاد استخدام شاشات موجودة. لا يعني الرسم بناء 16 شاشة Dashboard أو إلزام شريط جانبي بكل العناصر من اليوم. يمكن إخفاء مساحة مستقبلية/جمعها في «قادم» وفق قرار لاحق، ولا نضيف روابط توحي بقدرة غير متاحة.

| ID | مساحة الإدارة المقترحة | الأنظمة | حد المسؤولية | الحالة/الفجوة |
|---|---|---|---|---|
| WS01 | لوحة القيادة | SYS18 | مؤشرات وروابط وقوائم متابعة مشتقة، لا كتابة مال/مخزون | موجودة؛ توسعة المقاييس موثقة لا منفذة |
| WS02 | التجارة والطلبات والتسعير | SYS03 | قواعد الطلب والعرض؛ إجراءات المال والتنفيذ تستدعى من مالكيها | موجودة موزعة؛ حدود الحالات تحتاج مراجعة مستقلة |
| WS03 | المالية والمدفوعات | SYS04 | سجل التحصيل والمراجعة والمطابقة والاسترداد وفق التفويض | جزئي؛ لا ledger أو settlement كامل مثبت |
| WS04 | الكتالوج | SYS02 | هوية المنتج والمتغير والتصنيف؛ أسعار/stock عروض مرتبطة لا ملكية | موجودة؛ تحفظ الروابط القديمة بدل حذفها |
| WS05 | المخزون | SYS05 | متاح/محجوز وحركات وجرد؛ استقبال أوامر مخولة | موجودة؛ لا تعاد كميات منفصلة في AYWEBS |
| WS06 | المشتريات والموردون | SYS06 | أوامر شراء وموافقات واستلام جزئي وتنسيق Inventory | موجودة؛ فصلها عن طلب بيع العميل |
| WS07 | الوصول والتجهيز والتسليم | SYS07 SYS08 | تبويبات مستقلة للمستندات/الوصول وللتجهيز/الشحن؛ لا دمج حالات | تجميع مقترح لمسارين مميزين؛ لا نظام WHS خارجي تابع |
| WS08 | العملاء والعلاقات والدعم | SYS09 | ربط الحساب والمستلم والعلاقة وفق DEC-020؛ إظهار الطلب لا امتلاك ماله | موجودة؛ فصل arrival عن معنى CRM 360 في التسمية |
| WS09 | الاكتشاف ومحركات البحث | SYS10 SYS11 SYS12 SYS13 SYS14 | تبويبات مستقلة للمحركات، مصادر وكلفة وأخطاء؛ لا دمج تنفيذها | تغطية متفاوتة؛ تشغيل sourcing request الخادمي غير مثبت |
| WS10 | عمليات AYWEBS | SYS15 | الالتقاط والمتجر والمراجعة والشراء والاستثناءات وروابط الطلبات | موجودة جزئياً؛ API أوسع من UI؛ الشحن/التجميع مؤجلان |
| WS11 | المحتوى والمجلة والتجارة الاجتماعية | SYS16 | النشر والمراجعة وروابط المنتجات؛ لا checkout جديد أو Ads ضمني | موجودة جزئياً؛ Live ليس قدرة مثبتة |
| WS12 | التجار — مستقبلية | SYS23 | مساحة مقترحة مشروطة بتحديد التاجر والعقود والعزل والتسوية | مقدمات موجودة؛ مساحة متكاملة مقترحة لا رابط مفعل |
| WS13 | الإعلانات — مستقبلية | SYS24 | فصل المدفوع والتحريري وقياس وفوترة بعد قرار مستقل | مساحة مقترحة؛ ليست تسمية جديدة لpromotions |
| WS14 | البيانات والذكاء — مظلة تنقل | SYS17 SYS18 SYS21 SYS22 | وحدات فرعية مستقلة Analytics / AI Core / ZPIC / ZDRE؛ لا نقل ملكيات | اقتراح تجميع تنقل فقط؛ ZPIC مخطط وZDRE غير موجود بالنطاق |
| WS15 | الهوية والمؤسسة والحوكمة | SYS01 SYS20 | حسابات وأدوار وتدقيق ومؤسسة؛ لا تفويض نشر تلقائي | موجودة؛ لا تفترض أن سجلات ERP تعين أشخاص WP00 |
| WS16 | التشغيل وخدمات المنصة | SYS19 SYS20 | مهام وإشعارات وملفات ومراقبة ونسخ؛ الفصل عن business configuration | جزئي؛ read-only تشخيص لا يطلق backup أو provider مدفوع |

**WS07:** تجميع تنقل فقط بين Arrival وFulfillment، مع تبويبات ومسؤوليات مميزة، لا دمج ملكيتهما. **WS14:** مظلة تنقل للبيانات والذكاء، وليس دمج Analytics وAI Core وZPIC وZDRE. **WS09:** يجمع الوصول لمحركات مستقلة، لا ينقل providers إلى ZPIC. الشاشات العابرة قد تظهر كرابط أو ملخص في أكثر من مساحة، لكن الكتابة تستدعي النظام المالك ولا تنشئ نسخة بيانات جديدة.

## 7. أهم نقاط الالتباس التي كشفتها القراءة

| المشاهدة في الشيفرة | معناها وحدودها | المقترح دون تنفيذ |
|---|---|---|
| module key crm يمثل arrival-ingestion، وcrm360 يمثل العلاقات | يوجد تمييز في الكود بالفعل؛ عنوان CRM / Arrivals قابل للالتباس M05 | تمييز تسمية ومساحة الوصول اللوجستي عن العلاقات، لا rename تقني الآن |
| arrival-ingestion تحت مساحة العلاقات في M06 | مكان شاشة عرض لا مالك مستند/علاقة | نقاش نقل تنظيم العرض إلى WS07؛ لا نقل ملفات أو جداول |
| catalog.pricing/promos في resource registry وPricingPage مستقل | تصنيف/صلاحيات قائمة لا يلغي قرار ملكية السعر التجاري DEC-021 M03 | فصل conceptual pricing owner عن catalogue؛ لا تغيير grants أو حسابات الآن |
| FinanceWorkspace داخل section reports، وله reports/register/gifts tabs | مساحة مالية موجودة فعلاً وليست مفقودة M09/M10 | استكمال حدودها وإظهار العمليات من مالكها؛ لا الادعاء أنه بنك/ledger |
| إجراءات إثبات الدفع والتسليم داخل OrdersPage | تداخل عرض/تنفيذ قائم؛ لا يثبت أن المال والتسليم ملك الطلب M09 | عقد وصلاحية لكل إجراء، مع روابط سياقية؛ تغيير فعلي يحتاج تكليفاً |
| AYWEBS admin APIs أوسع من aywebs-purchases UI | شيفرة stores/payments/requests/exceptions لا تساوي شاشات مكتملة M12 | gap coverage صريح؛ لا إطلاق صفحات مصطنعة أو اعتبار كل API له UI |
| AYWEBS warehouse/consolidation/shipping ترجع notImplemented | مسارات مؤجلة صراحة M12 | عرضها غير متاحة لا نجاح وهمي؛ لا استنتاج WHS خارجي تابع |
| lens-section ضمن CMS وlens-lab ضمن أدوات الإدارة | الأول محتوى قسم Lens والثاني مختبر؛ ليسا نفس النظام M03/M06 | تمييز تشغيل المحرك عن محتوى مدخله |
| arrivals المنشورة ضمن المحتوى وarrival-ingestion للعمليات | تشابه أسماء لا تطابق بيانات M03/M06 | تبقى الأولى محتوى والثانية وصول/مستندات |
| ERP modules legacy وplanned | legacy لا يثبت تعطيل أو إهمال؛ planned لا يثبت تنفيذ M05 | حفظ المفيد وتصنيف صادق لا حذف |

## 8. العقود والعلاقات بين الأنظمة

العقود المقترحة في السجل التالي ليست طلبات HTTP التقطناها، وليست إشارات بدء تنفيذ. OBSERVED_CODE يعني علاقة شيفرة في المقطع؛ OBSERVED_PARTIAL لا يثبت رحلة متكاملة؛ PROPOSED يعني عقداً مطلوباً للمراجعة فقط.

| الرابط | من | إلى | العقد | الدليل/الحالة | الحد |
|---|---|---|---|---|---|
| LINK-01 | SYS01 | SYS03 | Actor/account identity | OBSERVED_PARTIAL | هوية عميل/جلسة مع حدود الصلاحيات |
| LINK-02 | SYS03 | SYS05 | Reserve/release | OBSERVED_PARTIAL | ربط تجارة/stock موجود؛ لا إثبات جميع سيناريوهات التعارض |
| LINK-03 | SYS06 | SYS05 | Goods receipt / stock movement | OBSERVED_CODE | استلام جزئي وحركة مرجعية |
| LINK-04 | SYS15 | SYS03 | AYWEBS cart bridge | OBSERVED_PARTIAL | الجسر لا يعني دورة طلب/دفع موحدة |
| LINK-05 | SYS13 | SYS03 | Pricing rules read | OBSERVED_CODE | قراءة getPricingRules لا نقل ملكية السعر |
| LINK-06 | SYS04 | SYS03 | Payment fact / state transition contract | PROPOSED | فصل حقيقة الدفع عن حالة الطلب؛ حدود المجموعة الثالثة لم تعتمد |
| LINK-07 | SYS03 | SYS08 | Fulfillment request / execution status | PROPOSED | عقد مستقل لا تغيير حالات قائم |
| LINK-08 | SYS07 | SYS06 | Reviewed receipt coordination | PROPOSED | الوصول ليس استلام مخزون معتمداً تلقائياً |
| LINK-09 | SYS16 | SYS02 | Published product reference | OBSERVED_PARTIAL | روابط محتوى/منتج، لا كتالوج موازٍ |
| LINK-10 | SYS03 | SYS18 | Lifecycle analytics | OBSERVED_PARTIAL | الأحداث القائمة تنتهي جزئياً عند إنشاء الطلب؛ توسيع paid/delivered مقترح |
| LINK-11 | SYS19 | SYS18 | ERP events delivery | OBSERVED_PARTIAL | تسجيل best effort وcallbacks؛ ليس outbox موثوقاً |
| LINK-12 | SYS11 | SYS21 | ProductIntel provenance contract | PROPOSED | ZPIC لا يبتلع المحرك أو مزوده |
| LINK-13 | SYS12 | SYS21 | ProductIntel provenance contract | PROPOSED | مصدر/وقت/ثقة، لا نقل المزود |
| LINK-14 | SYS15 | SYS21 | ProductIntel provenance contract | PROPOSED | لا ثقة سعر تجاري من طبقة الذكاء |
| LINK-15 | SYS18 | SYS22 | Evaluated ranking inputs | PROPOSED | بيانات موثوقة وتقييم وخصوصية قبل التوصية |
| LINK-16 | SYS09 | SYS03 | Authorized order read/link | PROPOSED | قراءة سياق ودعم دون كتابة مالية مباشرة |

**قواعد الربط المقترحة:** الأمر يطلب تغييراً من المالك؛ الاستعلام يقرأ بصلاحية؛ الحدث يعلن fact بعد التزام المعاملة؛ الحدث الحرج يحتاج موثوقية واستعادة ومنع تكرار أثر وفق عقد مستقل. لا broker أو network call لكل موديول. current erp_events يسجل best effort ويشغل callbacks؛ لم نحوله إلى outbox. M14.

## 9. الاستقلالية المقترحة مقابل خيارات الفصل

| الخيار | الأثر | الرأي الحالي |
|---|---|---|
| إعادة تسمية أقسام UI فقط | يحسن التنقل ولا يحل ملكية/قواعد/كتابة مشتركة | لا يكفي وحده |
| أنظمة منطقية بواجهات داخل تطبيق معياري + بوابة إدارة موحدة | يحفظ الموجود ويحد الاقتران ويتيح التطور التدريجي | موصى به، بانتظار اعتماد المالك |
| واجهات إدارة منشورة كتطبيقات منفصلة | يزيد عقود هوية/جلسات/نشر/توافق وتكلفة صيانة | لا إذن أو حاجة مثبتة هنا |
| قواعد وخدمات مستقلة لكل نظام | ترحيل وعمليات وتسوية وأحداث موزعة أعقد | لا يقترح للتنفيذ دون قياس وقرار معماري مستقل |

اسم مسار واضح يمكن دراسته لاحقاً، لكنه ليس أولوية فوق وضوح المسؤولية ولا شرطاً لاستقلال المجال. لا نحجز URLs جديدة في هذا المستند ولا نغيّر `/admin` أو `?section=`. أي clean URLs أو grouping فعلي يحافظ على bookmarks/request/focus/alias/back-forward/auth/CSRF/RBAC وcontracts ويحتاج تكليفاً واختبارات، خصوصاً مع القيد القائم على واجهات الموقع.

## 10. أثر الخريطة على WP00 وWP01 وWP14

- **WP00 الحالي:** هذه خريطة قرار ومراجعة وحدود إدارة، لا تطبيق. اعتماد المجموعتين DEC-020/021 محفوظ؛ بقية الخريطة وتوقيعها وإغلاق WP00 لم يصدروا.
- **WP01:** يتناول قواعد التجارة والمال ومعاني الحالات والعقود؛ ليس مجرد دفع عربون، وليس تكليف إعادة بناء كل الإدارة أو تقسيم المنصة لخدمات. لا بدأ هنا.
- **WP14:** تحسين حدود الشيفرة تدريجياً عند لمس وظيفة مع اختبارات، لا حملة نقل مجلدات؛ لا بدأ هنا.
- **تنظيم واجهة الإدارة لاحقاً:** تكليف صريح مستقل يحدد القائم/المعاد استخدامه/المضاف/غير المتاح والمسارات والتوافق والصلاحيات. الرسم لا يلغي تعليق تطوير واجهات الموقع أو يفرض انعكاساً على موبايل العميل.
- **الأولوية:** قبل أي تنفيذ نراجع الحدود، ثم رحلة أعمال واحدة؛ لا نجعل ZPIC/ZDRE/Ads/Live متطلبات إجبارية لإثبات طلب ودفع وتنفيذ موثوق.

## 11. ما المطلوب منك وما المطلوب مني الآن؟

| الطرف | المطلوب |
|---|---|
| المالك | يناقش Q01 أولاً: بوابة إدارة واحدة بمساحات مجالات بدل تطبيقات مستقلة؟ ثم يراجع التجميع على دفعات ويعدل ما يريد |
| المطور | يشرح أثر الاختيارات ويحدث ملحقاً جديداً بالموافقات الصريحة؛ لا ينفذ شاشات أو ينقل ملكية أو يغير حالات دون تكليف |
| كلاهما | اختيار أول رحلة/مجموعة عقود بعد الخريطة، مع عدم توسيع WP01 بصمت |

| ID | السؤال التالي | الحالة |
|---|---|---|
| Q01 | نعتمد بوابة إدارة واحدة بمساحات مجالات منضبطة، دون تطبيقات/خوادم مستقلة حالياً؟ | PENDING_OWNER_APPROVAL |
| Q02 | نعتمد تجميع المساحات الـ16 كتقسيم نقاش، مع صلاحية تعديل التجميع دون تغيير ملكية الأنظمة؟ | PENDING_OWNER_APPROVAL |
| Q03 | نفصل تسمية وعرض CRM 360 عن الوصول اللوجستي، ونوضح التسعير التجاري مقابل تنظيم الكتالوج؟ | PENDING_OWNER_APPROVAL |
| Q04 | نُبقي روابط ?section= الحالية، وأي clean URLs لاحقة تحتاج عقداً واختبارات توافق وتصريح واجهات؟ | PENDING_OWNER_APPROVAL |
| Q05 | نستأنف مراجعة حدود الطلب/الدفع/التنفيذ بعد مناقشة الخريطة؟ | PENDING_OWNER_APPROVAL |

هذه أسئلة مقترحة، لا نطلب اعتمادها دفعة واحدة. يُبدأ بـQ01 وحده في الحوار؛ موافقة الرسم ليست جوابه.

## 12. الأدلة والاختبارات والقيود

مصادر M01..M38 بفقرات وأرقام أسطر وSHA256 في evidence/source-index.json وsource-excerpts.md؛ ملفات WP00 التاريخية والقرارات المعتمدة لم تعدل. pre-execution manifest يحمي الملفات القائمة ويقارنها بعد إنتاج المخرجات.

الفحوص المنفذة لهذه الحزمة: وجود مسارات المصدر وبصماتها، صحة IDs والإحالات بين systems/workspaces/data، استخراج تعريفات العرض الست دون تشغيل التطبيق، تطابق JSON/CSV، تحليل XML للرسمين، سلامة روابط HTML/manifest/ZIP، وحفظ كل الملفات السابقة وGit index/HEAD والفرع وtracked diff. التفاصيل الرقمية النهائية في evidence/verification.json.

لم يشغل التطبيق أو DB أو migration أو مزود أو HTTP أو اختبارات UI/جهاز أو dependency install؛ لم يُتحقق من الأدوار الحقيقية أو النشر. لم يفحص كل سطر من المصادر؛ الرسوم تركيب وتحليل ساكن لا شهادة وظائف أو أمان أو سعة. حالة التحقق الوثائقي منفصلة عن اعتماد المقترح وعن جاهزية التشغيل.

## 13. الخلاصة

المطلوب ليس إخراج أسماء الأنظمة من `/admin` إلى روابط مختلفة لمجرد الشكل. المقترح أن تكون **ZAYROVI منصة بأنظمة منطقية واضحة، تديرها بوابة مشتركة بمساحات مناسبة، وتتواصل الأنظمة بعقود تحفظ ملكية البيانات**. توجد لبنات فعلية لهذا في الشيفرة؛ نحافظ عليها ونعالج التداخل تدريجياً بعد الاعتماد.

**حالة التسليم:** خريطة موثقة ومفحوصة بنيوياً. **حالة المقترح:** PROPOSED. **حالة WP00:** IMPLEMENTED, NOT FULLY VERIFIED مع بقاء المراجعة والتوقيع والإغلاق الرسمي. **تنفيذ التطبيق:** لا تغييرات.
