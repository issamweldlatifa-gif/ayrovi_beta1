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
