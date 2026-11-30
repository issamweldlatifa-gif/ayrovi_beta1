# ZAYROVI — المرجع الرسمي وأدلة البصمات

**WP00 · إصدار 1.0 · 2026-11-29 · النطاق الوحيد: ayrovi_beta1**

## المرجع الرسمي

**Snapshot ID:** AUDIT-20261129T172353Z. تاريخ الالتقاط الأصلي: `2026-11-29T17:23:53.550209+00:00`. وقت الحفظ WP00: `2026-11-29T20:33:19.420369+00:00`. لا ندعي أن الأرشيفات أُنشئت وقت التدقيق؛ أنشئت الآن بعد إثبات تطابق البايتات مع manifest التاريخي.

المستودع الوحيد ayrovi_beta1، الفرع `arena/073fce74-ayrovi-beta1`، HEAD `10cca7a34ff01e4982772a976744d856f1ac387c` معلومة سياق فقط. ملفات العمل المحلية بما فيها غير الملتزم جزء أصيل من المرجع. المرجع البعيد `227f38d` قرينة تاريخية من التدقيق لا فرع ننتقل إليه؛ لم نجر fetch/reset/checkout/merge. أكد المالك أن هذا هو الأصل الحي، ولم نفحص النشر.

## المحتوى المشمول

قائمة كاملة immutable في [evidence/audit-baseline.original.json](evidence/audit-baseline.original.json) و[evidence/audit-file-inventory.original.csv](evidence/audit-file-inventory.original.csv): 4354 مساراً، 4345 ملفاً موجوداً، 9 غيابات مقصودة محفوظة كغياب، بمجموع 197514492 بايتاً موجوداً. تشمل الشيفرة والإعدادات القالبية والاختبارات والوثائق والأصول التي سجلها التدقيق عبر git ls-files --cached --others --exclude-standard. لا يعني الشمول قراءة دلالية لكل سطر. لا يستعاد ملف محذوف من HEAD لمجرد أنه موجود في Commit.

## الاستبعادات والأسباب

- `.git/` وبيانات الاعتماد: ليست ملفات العمل المفحوصة، حساسة ولا تنسخ. سجّل HEAD/status/index hash وdiff فقط.
- ignored dependencies/cache/build وnode_modules ومخرجات build-out: قابلة لإعادة التوليد أو مخرجات وليست مرجع الشيفرة؛ لا تثبيت اعتماديات.
- أسرار `.env` الحقيقية وcredentials وبيانات runtime/قواعد الإنتاج/uploads والوثائق الخاصة غير المشمولة بجرد التدقيق: خصوصية ونطاق؛ لم نفتح DB أو نقرأ أسراراً لإدراجها. `.env.example` المشمول قالب تاريخي، لا دليل فحص إعداد الإنتاج.
- المستودعات الأخرى مستبعدة بقرار المالك؛ لا تفاصيل لها أو إعادة اكتشاف.
- ignored/untracked خارج manifest التاريخي غير معروفة وقت التدقيق؛ لا نزعم نسخ كامل filesystem أو كامل بيئة تشغيل. الاستبعاد لا يثبت غيابها في الإنتاج.
- modes/mtime التاريخية لم يوثقها manifest القديم؛ نحفظ bytes والغياب بدقة، والأرشيف يعكس mode الحالي فقط. لا ادعاء دليل mode تاريخي.

## الحفظ الحقيقي لا البصمات وحدها

حفظت الملفات الفعلية في أربعة ZIP مستقلة لأن الحجم الكلي 197.5 MB وحد الرفع لكل ملف 100 MB. كل جزء يحوي `files/` وsnapshot-part-manifest.json. الأجزاء ليست byte-split؛ تفتح كل واحدة كـZIP مستقلة. مجموع عدد ملفاتها 4345، بلا تكرار. التسع حالات غياب في manifests. لم ننشئ مشاركة عامة؛ رفعت إلى حساب Drive المتصل، ولا وسّعنا الصلاحيات.

| الجزء | ملفات | حجم ZIP | SHA256 | الرابط |
|---|---|---|---|---|
| 1 | 1168 | 43153427 | 2c3b28a7709f05875d67def88d51e34414a30405ecdb05e108248bc0213a822b | [فتح الجزء](https://drive.google.com/file/d/1a7sjz4LgihO8-H092Cg_UGcnf9Rfwwgq/view?usp=drivesdk) |
| 2 | 989 | 44298493 | 03d509b1c96624df07c474ba7c8ddf40ce68eae0b13d8564a57bbb68c2a8836a | [فتح الجزء](https://drive.google.com/file/d/1b5pku6xRLWxLa4CevYKlOcV2qIE9qFW-/view?usp=drivesdk) |
| 3 | 466 | 42068109 | e1c9dab65d027a0db5a6256fd233e147e775d4e558a43b7c501a80d100e38de5 | [فتح الجزء](https://drive.google.com/file/d/1UJp5AZqWvl-7kcgIFThLoNzKnE6_Y3jU/view?usp=drivesdk) |
| 4 | 1722 | 34678585 | 0860a2bd83d6507b665e6a9807be97dfb964f695951f827aa64a682a0c42f3f0 | [فتح الجزء](https://drive.google.com/file/d/1LkgHi0V24syMd38SNjlu05cEoUTtyKEA/view?usp=drivesdk) |

تم فحص CRC وكل SHA256 ملف داخل الأرشيف قبل الرفع؛ MD5 والحجم المعادان من Drive طابقا المحلي. سجل URLs وSHA256 وMD5 في [evidence/snapshot-parts.json](evidence/snapshot-parts.json). فحص النقل اعتمد رد Drive checksum لا إعادة تنزيل كاملة. حساب Drive ليس ضمان retention دائم؛ لا حذف للمرجع. تحفظ نسخة مستقلة إضافية مستقبلاً وفق سياسة المالك دون شراء تلقائي.

## تسلسل التاريخ والفروق

1. التدقيق v1.0 محفوظ في Drive (حزمة سابقة لم تُستبدل)، SHA256 `fcfffaba2ba213f6c0e921a1029c58d267899169c3516802a0df4ff281587247`.
2. خارطة المراجعة v1.1 السابقة محفوظة دون تعديل، SHA256 `47e8ecccb6b1b3cf6ba04b954d623d2b4d084c3ff862d28d2488a7fd972c7485`؛ ليست أمراً لتنفيذ حزمها.
3. لقطة ما قبل WP00 في evidence/pre-execution.json: طابقت كل 4345 ملفاً وكل غياب. لا فروق محتوى سابقة تستدعي حكما دلالياً؛ اختلاف شكل عرض status (expanded directories) لا يثبت تغير ملفات.
4. الزيادة المسموحة الآن ملفات جديدة تحت docs/governance/wp00/2026-11-29-v1.0 فقط. سجل التغييرات النهائي يبين مساراتها وبصماتها؛ لا تعديل الملفات السابقة.

أي إصدار لاحق snapshot جديد بمعرف/تاريخ ومسار جديد وparent snapshot، لا overwrite. البصمة المختلفة إشارة لمراجعة actual diff (نص/تنسيق/بناء/سلوك محتمل)؛ لا نستنتج سلوكاً من hash. الأداة read-only لا تصنف الاختلاف سلوكياً.

## فحص واسترجاع آمن

من جذر المستودع: `python docs/governance/wp00/2026-11-29-v1.0/tools/verify_snapshot.py --root . --manifest docs/governance/wp00/2026-11-29-v1.0/evidence/audit-baseline.original.json`. الفحص لا يكتب ولا يستورد التطبيق.

لا تفك snapshot فوق نسخة العمل. عند حاجة استرجاع مأذونة: تحقق من بصمات الأجزاء، افتحها في دليل معزول فارغ، تحقق من كل ملف وabsences والأنماط، قارن بالمطلوب، ثم قدم خطة دمج محدودة ومراجعة. عدم وجود DB/runtime في snapshot يعني أنه ليس disaster recovery للإنتاج. لم نشغّل التطبيق المستعاد أو ننفذ استعادة DB.
