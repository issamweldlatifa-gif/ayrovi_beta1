# ZAYROVI — G1 execution evidence

افتح REPORT-AR.html. هذا تسليم أول تنفيذ G1 لا دراسة جديدة أو إعلان اكتمال المشروع.

- tools/: نسخ أدوات G1 stdlib؛ مصدرها الرسمي scripts/architecture/ في المستودع. تحقق sha256 بالmanifest.
- recovery/: manifest وpatches وDrive receipts ودليل تنزيل/تسمية/استرجاع الأجزاء الأربعة الخاصة. ZIP التقرير لا يحمل المصدر الكبير أو بيانات إنتاج.
- inventory/: JSON/CSV مرشحات نصية لا call graph/DB live schema أو حكم صلاحيات؛ summary يصرح القيود.
- registers/: اعتماد DEC-026 والأنظمة المستهدفة و56 section وحالة عدم النقل وCatalogue guards الأولية و12 تبعية حرجة وبوابات G1..G8.
- evidence/: حماية الحالة السابقة ونتيجة full source restore وأدلة الاختبارات والقراءات المستهدفة.

التحقق بالـhash لا يثبت صحة runtime. أدوات استرجاع المصدر لا تسترجع .git أو DB أو ملفات ignored. أداة SQLite تتطلب إدخالاً محلياً موثوقاً وquiescence، وتم اختبارها هنا على fixture فقط لا قاعدة التطبيق. لا موافقة نشر أو تغيير قواعد تجارية ضمن هذا التسليم.
