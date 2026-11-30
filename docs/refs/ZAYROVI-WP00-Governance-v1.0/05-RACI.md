# ZAYROVI — مصفوفة المسؤولية والسلطة

**WP00 · إصدار 1.0 · 2026-11-29 · النطاق الوحيد: ayrovi_beta1**

**R:** يقوم بالعمل. **A:** صاحب المساءلة/اعتماد النشاط داخل سلطته. **C:** يستشار. **I:** يُبلّغ. شرطة — تعني لا دور. صف A/R دور واحد مسؤول وينفذ. لكل نشاط A واحد؛ RACI لا ينشئ تفويض نشر أو تغيير مال.

المالك يحتفظ بالرؤية والسياسات والقرارات الكبرى. Domain Owner يملك معنى المجال وقبوله التشغيلي ضمن السياسات، Technical Owner يملك تنسيق العقود والجودة التقنية ضمن المعمارية، Release Manager يملك تنظيم الإصدار داخل تفويض إصدار محدد. المطور مسؤول التنفيذ والاختبار التقني لا يوقع قبولاً نيابة عن المالك. يجوز اجتماع أدوار في شخص بتعيين صريح، مع تسجيل أي تعارض ومراجعة مستقلة للعمليات الحساسة.

الأدوار الفعلية في [registers/role-assignments.json](registers/role-assignments.json): المالك معروف بصفته دون اسم مختلق؛ منفذ WP00 الحالي TEMPORARY للمهمة فقط؛ Domain Owners وTechnical Owners وRelease Manager UNASSIGNED. لا نجعل الوصف الوظيفي تعييناً. عند شغور A تقني/إصدار لا نفترض انتقاله للمطور: يرفع للمالك لتعيين مفوض أو اعتماد المراجعة صراحة؛ لا تشغيل حي حتى تفويض الإصدار.

| النشاط | Owner | Developer | Domain Owner | Technical Owner | Release Manager | قيد السلطة |
|---|---|---|---|---|---|---|
| Vision/strategy/major architecture | A | C | C | R | I | المالك يقرر؛ TO يحضر التوصية ولا يعتمدها بدلاً عنه |
| Business/financial/security policy with material impact | A | C | R | C | I | لا تغيير مالي بموجب توصية تقنية |
| Approve work-package scope | A | R | C | C | I | تفويض WP00 فقط في هذا التسليم |
| Implement routine approved technical scope | I | A/R | C | C | I | المطور مسؤول داخل المعتمد لا يتجاوز السياسة |
| Domain rules and business acceptance proposal | A | C | R | C | I | DO غير مسمى؛ يطلب تعيينه أو قرار المالك ولا يدعي تفويضه |
| Technical contract review within approved architecture | I | R | C | A | C | TO غير مسمى؛ التصعيد للمالك للحصول على تعيين/مراجعة لا توقيع ذاتي |
| Perform/document technical tests | I | A/R | C | C | I | اختبارات المطور لا تستبدل قبول المالك |
| Parallel-work preflight and preservation | I | A/R | C | C | I | يتوقف فقط النطاق المتعارض ويبلغ دون overwrite |
| Review integration scope and evidence | I | R | C | A | C | لا merge أو commit تلقائي؛ يعين المالك المراجع عند شغور TO |
| Prepare release manifest/runbook | I | R | C | C | A | غياب RM يمنع ادعاء إصدار مجهز ومعتمد؛ يرفع التعيين |
| Authorize live release / rollback with data impact | A | C | C | C | R | إذن المالك أو مفوض موثق للعملية والبيئة؛ لا استثناء طوارئ مفترض |
| Execute explicitly authorized release | I | R | C | C | A | RM يلزم تعيينه وتسجيل تفويضه؛ WP00 لا ينفذ نشرًا |
| Approve data ownership map | A | R | C | C | I | توقيع DEC-016 مطلوب ولم يصدر |
| Appoint domain/technical/release roles | A/R | I | C | C | I | لا أسماء جديدة من المطور |
| Maintain decision/evidence register | A | R | C | C | C | التحديث التقني لا يمنح صلاحية اعتماد القرارات |
| Accept final WP00 closure | A | R | C | C | I | المطور يسلّم الدليل؛ لا يوقع نيابة عن المالك |

مصفوفة الدور لا تختبر تلقائياً الامتثال المؤسسي؛ فحص WP00 تأكد من اتساق A والمسؤوليات وشغور التعيينات فقط. أي تفويض جديد يسجل في DEC-017/SIGN-ROLES-001 أو قرار لاحق مع المدة والنطاق والبيئة.
