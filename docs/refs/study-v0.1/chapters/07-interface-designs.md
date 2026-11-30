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
