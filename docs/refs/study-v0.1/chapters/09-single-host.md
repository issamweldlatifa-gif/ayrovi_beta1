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
