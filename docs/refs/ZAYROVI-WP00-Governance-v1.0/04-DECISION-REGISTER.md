# ZAYROVI — السجل المركزي للقرارات

**WP00 · إصدار 1.0 · 2026-11-29 · النطاق الوحيد: ayrovi_beta1**

السجل الحاكم [registers/decisions.json](registers/decisions.json)، ونسخة CSV متطابقة. لا معلومات سلوكية مخمنة من hash، ولا أسماء أفراد مختلقة. المسار المحلي الجديد قابل للمراجعة في Git دون تغيير وثائق الاستراتيجية.

## دورة الحالة المطلوبة

**PROPOSED → APPROVED → IN PROGRESS → IMPLEMENTED & VERIFIED**. لا انتقال أول إلى الثاني إلا بمرجع موافقة المالك، ولا انتقال أخير إلا بأدلة مناسبة لنطاق القرار. يمكن بقاء قرار APPROVED والتنفيذ NOT_STARTED؛ وجود قاعدة معتمدة لا يعني إصلاح التطبيق.

لكل صف محاور مستقلة: approval_status، implementation_status، verification_status. lifecycle_state ملخص مشروط لا يمحو تلك المحاور. لا تعني IMPLEMENTED & VERIFIED أكثر من النطاق المذكور: قرارات النطاق/السجل تحققها وثائقي؛ القرار المالي DEC-014 بقي APPROVED لا منفذاً. DEC-009 IN PROGRESS لأن المبدأ معتمد والخريطة معدة لكنها تنتظر توقيعها. DEC-016..018 مقترحات لم تنتقل للاعتماد.

## حقول وحدود

Decision ID وتاريخ التسجيل وموضوع/مجال ومشكلة وبدائل وقرار معتمد أو NOT APPROVED ومالك وتبرير وأثر ومخاطر وتصنيف ومحاور حالة ومرجع سلطة ووثائق/مهام وsupersedes. لا نخترع توقيت اعتماد تاريخي؛ الحقل يذكر NOT PROVIDED عندما لا يُعرف. الأمر الحالي ذو تاريخ تسجيل 29 نوفمبر؛ لا يُقدّم كختم إلكتروني.

## تحديث السجل

ملفات الإصدار الحالي تحفظ كمرجع؛ إصدار جديد يحمل نسخة السجل السابقة مع أحداث انتقال مؤرخة ومراجعها. التصحيح لا يحذف القرار الأصلي؛ قرار جديد أو revision مع supersedes وسبب. التفويض الروتيني ينشئ التفاصيل الإدارية ولا يعتمد سياسة مالية أو معمارية كبرى. تعيين مسؤول أو توقيع الخريطة يسجل بموافقة فعلية لا بتعديل الحالة آلياً.

| القرار | الموضوع | حالة القرار | الاعتماد | التحقق |
|---|---|---|---|---|
| DEC-001 | نطاق المنصة الوحيد | IMPLEMENTED & VERIFIED | APPROVED | VERIFIED_DOCUMENTARY |
| DEC-002 | المرجع هو لقطة الملفات | IMPLEMENTED & VERIFIED | APPROVED | VERIFIED_BYTES_AND_ARCHIVE |
| DEC-003 | تفسير فروق البصمات | IMPLEMENTED & VERIFIED | APPROVED | VERIFIED_TOOL_CASES |
| DEC-004 | حماية التعديلات والعمل الموازي | IMPLEMENTED & VERIFIED | APPROVED | VERIFIED_PRE_POST |
| DEC-005 | سجل قرارات مركزي بحالات منفصلة | IMPLEMENTED & VERIFIED | APPROVED | VERIFIED_STRUCTURE |
| DEC-006 | سلطة الرؤية والسياسة والمعمارية الكبرى | IMPLEMENTED & VERIFIED | APPROVED | VERIFIED_DOCUMENTARY |
| DEC-007 | الاختبار التقني مسؤولية المطور | IMPLEMENTED & VERIFIED | APPROVED | VERIFIED_GOVERNANCE_ONLY |
| DEC-008 | سلطة الإصدار منفصلة | APPROVED | APPROVED | RELEASE_EXECUTION_NOT_VERIFIED |
| DEC-009 | مصدر حقيقة واحد ومشاركة دون نقل ملكية | IN PROGRESS | APPROVED | PENDING_OWNER_SIGNATURE |
| DEC-010 | عدم اختراع تعيينات | IMPLEMENTED & VERIFIED | APPROVED | VERIFIED_NO_INVENTED_ASSIGNMENTS |
| DEC-011 | إصدار ملحق تصحيح لا محو التاريخ | IMPLEMENTED & VERIFIED | APPROVED | VERIFIED_TRACEABILITY |
| DEC-012 | WP00 توثيق وحوكمة فقط | IMPLEMENTED & VERIFIED | APPROVED | VERIFIED_PRE_POST |
| DEC-013 | تنقيح وتنفيذ التفاصيل الداخلية | IMPLEMENTED & VERIFIED | APPROVED | VERIFIED_SCOPE |
| DEC-014 | العربون ليس سداداً كاملاً | APPROVED | APPROVED | NOT_RUNTIME_VERIFIED |
| DEC-015 | الحفاظ على الاتفاق القائم والبنية | IMPLEMENTED & VERIFIED | APPROVED | VERIFIED_FILES_UNCHANGED |
| DEC-016 | اعتماد خريطة البيانات التفصيلية | PROPOSED | PROPOSED | PENDING_OWNER_SIGNATURE |
| DEC-017 | التعيينات المفصلة | PROPOSED | PROPOSED | PENDING_OWNER_APPOINTMENT |
| DEC-018 | إغلاق WP00 رسمياً | PROPOSED | PROPOSED | PENDING_OWNER_CLOSURE |
