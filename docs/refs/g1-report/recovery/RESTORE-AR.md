# استرجاع المرجع — إلى مجلد جديد فقط

## مصدر الشيفرة

أجزاء المصدر الأربعة محفوظة بصورة خاصة على Drive؛ IDs/روابط فعلية وSHA256 وحجم وMD5 في source-parts.json. التقرير لا يضم bytes المصدر الكبيرة؛ يشمل baseline.json وpatches والأداة. جميع الملفات الحالية بما فيها التعديلات غير الملتزمة وملفات غير متتبعة غير مهملة محفوظة؛ الغيابات المتتبعة مقصودة. لا runtime أو credentials أو .git history في هذه النسخة.

1. نزّل الأجزاء الأربعة من الروابط، وغيّر أسماءها محلياً إلى source-part-01.zip .. source-part-04.zip وفق السجل، وضعها بجانب baseline.json وindex.patch وworktree.patch.
2. نفّذ من الحزمة: `python tools/g1_baseline.py verify /absolute/path/to/recovery` . يفحص SHA256/size لكل جزء وكل ملف وCRC أثناء القراءة، وفقد/تكرار/تجاوز مسارات وسلامة patches.
3. استرجع: `python tools/g1_baseline.py restore /absolute/path/to/recovery --destination /absolute/new/isolated-source` . الوجهة يجب ألا توجد؛ لا مسار .git أو symlink أو overwrite؛ تطابق set/bytes/modes والغيابات. لا يطبق patches فوق المصدر لأن محتواه بالفعل هو الحالة الفعلية؛ patches دليل فقط.
4. الشيفرة المسترجعة ليست clone بتاريخ Git أو index ولا dependencies أو runtime جاهزاً. لا تشغلها على بيانات حقيقية تلقائياً. Branch/HEAD/index hash وحالة الاختلافات أدلة لإعادة البناء، لا شهادة disaster recovery للإنتاج.

## قاعدة ومرفقات محلية موثوقة فقط

الأداة g1_runtime_recovery.py لا تبحث عن DB ولا تقرأ env ولا تصل إلى Render. للاستعمال لاحقاً على نسخة محلية **بعد إيقاف كتّابها وضبط إتاحة بياناتها**:

`python tools/g1_runtime_recovery.py capture --database /trusted/local-copy.sqlite --files-root /trusted/private-files --output /new/private-backup --quiescent`

`python tools/g1_runtime_recovery.py restore /trusted/private-backup --destination /new/isolated-runtime`

SQLite backup API يحفظ بيانات WAL الملتزمة، يفحص integrity/FK، ويقارن schema وكل صفوف الجداول وsqlite_sequence كmultiset وbytes الملفات، ثم يعيد فتح المسترجع مرتين. لا constructor/migrations أو purge cache أو رفع خارجي أو حذف backup. لا يضمن quiescence من الأداة وحدها، ولا يصلح absolute file paths أو يكتشف صحة جميع روابط DB↔files. fixture الاختبار يثبت رابطاً اصطناعياً محدداً فقط، وليس كل مرفقات التطبيق.

لا restore فوق قاعدة أو مجلد موجود. بعد كتابات جديدة حقيقية لا تُعد قاعدة قديمة فوقها؛ تجميد المتأثر ومطابقة operation IDs وآثار المال/stock وتحديد forward-fix/compensation المعتمد قبل أي تعديل.
