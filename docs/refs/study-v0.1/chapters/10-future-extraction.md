# 10. الانتقال المستقبلي إلى خوادم مستقلة

لا وعد «نغيّر URL فقط». هدف الحدود هو تقليل إعادة كتابة business/UI، لكن extraction يتطلب تنفيذ واختبار adapters والتخزين والبيانات والعمليات. لا يشارك نظامان ملف SQLite عبر شبكة كحل للتوسع.

**مرشح pilot منفصل في النشر لاحقاً:** Control لأنه مشتق read-only وقابل لإعادة البناء، بشرط أن تغذية المقاييس والخصوصية صارت بعقد ولا joins مباشرة؛ بديل worker ثقيل لمنع حجب event loop إذا أثبت القياس الحاجة. لا نختار Payments أو Receipt/Stock أولاً قبل معالجة الذرية.

1. إثبات حاجة: قياس coupling/resource/deploy frequency وتكلفة وخطة موافقة مالك/نشر/تراجع؛ لا افتراض plan Render أو قدرة الشبكة من config.
2. readiness audit: كل مستهلك وعقد وإصدار وprivilege/data/file/job/cache/transaction مسجل. إزالة imports/SQL joins/locks وprocess state العابرة أو exception blocker موثق.
3. تنفيذ remote port adapter بعقد مصادق عليه (service identity/audience/key rotation وtimeouts)، gateway يبقي browser relative URL، لا كشف service address/token للمتصفح.
4. إن احتاج النظام قاعدة مستقلة: snapshot متسق + initial copy + catch-up/change log + reconciliation rows/IDs/amounts/history/attachments. writer authority واحد؛ لا dual-write غير ذري. خطة canonical ownership freeze/cutover وعودة، دون توقف كلي مزعوم.
5. الملفات: storage interface مع authorization/file classification وروابط مخولة قصيرة العمر؛ نقل bytes/checksums/refs واختبار الروابط والACL؛ لا افتراض S3 بمجرد env.
6. الهوية: validation service أو short-lived verifiable credentials بaudience وإبطال ومفاتيح؛ لا cross-origin cookies بالصدفة. origins منفصلة إن اعتُمدت لعزل XSS؛ CORS صارم وredirect allowlists واختبار logout وتعليق user.
7. المعاملات العابرة: redesign مسار الاستلام/المخزون والأموال/الطلب إلى مراحل معلنة مع outbox/inbox/idempotency/reconciliation/compensation قبل network cutover، لا fake distributed transaction.
8. إعادة توزيع المهام: lease/scheduler واحد وfencing لكل job، منع إرسال notification أو تنفيذ charge أو stock movement مرتين؛ مراقبة delivery lag/DLQ/backlog وخطة incident.
9. عقد compatibility tests/fault injection/load/restore rehearsal، shadow reads لا writes، canary traffic مقيّد ثم compare ثم cutover، إبقاء fallback خلال نافذة retention معتمدة.
10. لا إزالة legacy path أو schema قديم حتى انتهاء نافذة التوافق والتحقق والتوقيع. الرجوع ليس استعادة DB قديمة فوق كتابات حقيقية جديدة؛ reconcile/forward-fix بحسب حالة الالتزام.

حتى بعد الفصل، عقود IAM/storage/events مشتركة قد تؤثر الجميع؛ الإصدارات المتوافقة والحدود والمراقبة تقلل الأثر ولا تضمن أن تعديل أي نظام لا يؤثر أبداً على غيره.
