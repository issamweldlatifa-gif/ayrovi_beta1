# 6. مسارات الدخول والهوية والصلاحيات

**النطاق المقترح كما طلبه المالك:** https://ayrovi-beta1-moo8.onrender.com . لا DNS أو subdomains أو config تعديل. المسارات أدناه مرشحة وليست روابط تفعيل، ولا يُطلب فتحها الآن. كل واجهة لها login وshell وentry منفصلة، لا إعادة توجيه إلى AdminApp شامل.

| النظام | المدخل | تسجيل الدخول | API موظفين مقترحة |
|---|---|---|---|
| IS01 | /control | /control/login | /api/systems/control/v1 |
| IS02 | /commerce | /commerce/login | /api/systems/commerce/v1 |
| IS03 | /finance | /finance/login | /api/systems/finance/v1 |
| IS04 | /catalogue | /catalogue/login | /api/systems/catalogue/v1 |
| IS05 | /inventory | /inventory/login | /api/systems/inventory/v1 |
| IS06 | /purchasing | /purchasing/login | /api/systems/purchasing/v1 |
| IS07 | /logistics | /logistics/login | /api/systems/logistics/v1 |
| IS08 | /crm | /crm/login | /api/systems/crm/v1 |
| IS09 | /discovery | /discovery/login | /api/systems/discovery/v1 |
| IS10 | /aywebs-ops | /aywebs-ops/login | /api/systems/aywebs-ops/v1 |
| IS11 | /cms | /cms/login | /api/systems/cms/v1 |
| IS12 | /merchant-ops | /merchant-ops/login | /api/systems/merchant-ops/v1 |
| IS13 | /ads-ops | /ads-ops/login | /api/systems/ads-ops/v1 |
| IS14 | /intelligence | /intelligence/login | /api/systems/intelligence/v1 |
| IS15 | /admin | /admin/login | /api/systems/admin/v1 |
| IS16 | /platform | /platform/login | /api/systems/platform/v1 |

نستخدم /aywebs-ops و/merchant-ops و/ads-ops لتوضيح أن هذه شاشات تشغيل موظفين لا صفحة اكتساب/تاجر/إعلان عامة. /admin مخصص للحوكمة (IS15). /identity داخل صلاحية IS15 إن لزم بروتوكول IAM لاحق؛ ليس نظام أعمال سابع عشر. /erp ليس إلزامياً؛ الأمثلة في التكليف ليست حجز URL.

### بدائل تسجيل الدخول — قرار أمني يحتاج اعتماداً

| البديل | يحقق صفحة دخول مستقلة؟ | الأثر | التوصية |
|---|---|---|---|
| 16 سجلاً لكلمات المرور والهويات | نعم | إعادة تعيين/تعطيل/MFA متكرر وهوية متضاربة وتكلفة أمنية | غير موصى به دون حاجة مثبتة |
| IAM موحد مع login خاصة لكل نظام، membership وsession/audience منفصلة، authentication مطلوب عند دخول نظام جديد | نعم، لا وصول نظام بمجرد دخول آخر | تعطيل مركزي وهوية مرجعية مع تفويض وعزل جلسات تطبيقي؛ IAM تبعية مشتركة | موصى به للمرحلة الأولى، لا يُفعّل بهذا التقرير |
| IAM مع SSO اختياري وتفويض منفصل | نعم، لكنه قد يتجاوز إعادة كلمة المرور | تجربة أيسر لكن سياسة reauth وlogout وstep-up تحتاج قراراً | خيار لاحق لا مفترض موافقة |

**الموصى به تفصيلاً:** دخول أولي خاص بكل تطبيق يستدعي authority الهوية لا يعيد استخدام cookie الإدارة العامة. session id عشوائي opaque خاص بالنظام مخزن كhash مع actor/systemId/audience/policyVersion/expiry/auth_time/mfa؛ cookie host-only/Secure/HttpOnly/SameSite واسم فريد وPath مطابق API النظام كما سجل 05. الـcookie Path عامل إرسال وليس حاجز أمان. SessionStorage للCSRF namespaced per-system؛ التبديل/تجديد CSRF لا يبطل tab لنظام آخر. لا نسخ legacy CSRF key. مدة الجلسة وإعادة التحقق SLA يقرران أمنياً قبل التنفيذ، لا تمديد تلقائي للـ8 ساعات الحالية.

طلب تشغيل أي نظام يتحقق من session audience **ثم** membership/role/action/resource/scope وCSRF للكتابة والتحقق من Origin/redirect. `systemId` من الخادم لا header browser موثوق. `returnTo` path محلي مسموح لنفس النظام، لا open redirect، لا tokens في query. عند فصل الخوادم لاحقاً، بروتوكول auth code أحادي الاستخدام مع state/nonce/PKCE حيث يلزم أو بديل مدروس؛ لا تمرير cookie إلى origin آخر.

**logout:** تسجيل خروج نظام واحد يلغي session النظام فقط؛ global logout وتعليق هوية/تغيير منح يلغيان جميع sessions أو يرفضانها ضمن نافذة معلنة ومختبرة. sensitive actions تتحقق grant حي وstep-up؛ لا الاعتماد على كاش صلاحيات قديم بلا حد. لا يملك app آخر token مالي بالتوارث. لا وظيفة «تبديل دور» تعطي سلطة مالك.

### مصفوفة أدوار مقترحة، لا تعيينات أشخاص

| النظام | أدوار الوظيفة المرشحة | مثال الإجراء الحساس |
|---|---|---|
| IS01 | قارئ قيادة؛ محلل مؤشرات؛ مدقق قراءة | نشر تعريف مؤشر بإصدار؛ لا تغيير معاملة |
| IS02 | موظف طلبات؛ مسؤول تسعير؛ معتمد تجاري | تعديل عرض قبل الالتزام أو طلب إلغاء عبر عقد؛ شروط المال والتنفيذ مستقلة |
| IS03 | مراجع إثباتات؛ معتمد مالي؛ مدقق مالي | تأكيد حقيقة دفع أو استرداد بصلاحية وتحقق ومنع تكرار الأثر؛ سياسة موافقتين للمراجعة |
| IS04 | محرر منتج؛ مراجع كتالوج؛ ناشر | اعتماد تعديل منتج دون تغيير لقطة طلب قائم |
| IS05 | أمين مخزون؛ معد جرد؛ معتمد تسوية | ترحيل حركة append-only بسبب ومرجع؛ لا تعديل تاريخ حركة |
| IS06 | مشتريات؛ مستلم بضاعة؛ معتمد أمر شراء | ترحيل استلام جزئي يطلب حركة stock بمعاملة محفوظة |
| IS07 | مراجع وصول؛ منسق تجهيز؛ مراقب شحن | اعتماد مستند أو تسجيل تسليم بإثبات وفق عقد منفصل؛ لا تغيير مالي |
| IS08 | مسؤول علاقة؛ موظف دعم؛ مشرف فريق | دمج أو ربط ملفات بتفويض ومراجعة هوية؛ لا دمج هاتف تلقائي |
| IS09 | مشغل محرك؛ مراجع مصدر؛ مسؤول ضوابط مزود | إعادة محاولة محدودة أو تعديل ضابط محرك بتفويض؛ لا شراء من البحث |
| IS10 | مراجع اكتساب؛ منفذ شراء؛ معتمد استثناء | طلب شراء بعد تحقق الحالة والمال؛ الأدوار لا تمنح دفعاً حياً الآن |
| IS11 | محرر؛ مراجع محتوى؛ ناشر؛ مراقب تفاعل | نشر نسخة مراجعة مع صلاحية وأثر؛ لا نشر من وجود رابط معاينة |
| IS12 | مراجع تاجر؛ مسؤول علاقة تاجر؛ معتمد تحقق | اعتماد تاجر بعد سياسة وعقود؛ لا صرف أو KYB حقيقي بهذا المقترح |
| IS13 | مخطط حملة؛ مراجع إعلان؛ محلل قياس | اعتماد إطلاق مشروط بميزانية وسياسة وconsent؛ لا إنفاق الآن |
| IS14 | محلل جودة؛ مسؤول سياسة AI؛ مراجع إصدار نموذج | اعتماد نسخة نموذج بعد تقييم؛ ممنوع قرار مال مستقل |
| IS15 | مسؤول هوية؛ مسؤول عضويات؛ مدقق؛ وصول طوارئ مضبوط | منح وصول نظام/تعليق حساب مع MFA وتدقيق؛ لا تعيين مسؤول إصدار من الكود |
| IS16 | مشغل منصة؛ مشغل مهام؛ قارئ مراقبة؛ مخول استرجاع لاحق | إعادة محاولة آمنة محدودة أو تشغيل إجراء معتمد؛ لا restore حي تلقائي |

التفويض المقترح مثل finance:payment.confirm:organization أو catalogue:product.publish:branch؛ الأمثلة ليست grant keys منشأة. access=membership ∧ role action ∧ resource scope ∧ policy ∧ session audience. Default deny. separation of duties للأموال والمنح/إعادة المحاولة الخطرة موصى به ويحتاج policy review؛ لا نعين أشخاصاً ولا نمنح الأدوار تلقائياً من أربعة أدوار legacy. compatibility matrix تحافظ على الأذونات الحالية أثناء الانتقال؛ تغيير access policy عن baseline، خاصة legacy-wins، **تغيير أمني معتمد منفصلاً** لا إصلاح صامت. اختبار منع أقدم route ضروري لمنع bypass.

### حدود أمان أصل واحد لا يمكن إخفاؤها

نفس host/origin يعني JS مخترق في CMS قد يرسل طلبات same-origin إلى Finance، وقد يقرأ استجاباتها وCSRF إذا لدى المتصفح جلسة مخولة. Path/cookie names/CSP والتقسيم بالبناء لا تصنع isolation origin كاملاً. CSP صارم ومنع HTML غير موثوق/sandbox previews ورفع ملفات غير تنفيذي وtrusted dependencies وserver RBAC تقلل الخطر ولا تلغيه؛ Origin/CSRF لا يعالجان same-origin XSS. isolation قوي قد يتطلب origins/subdomains منفصلة مستقبلاً مع سياسة CORS/cookie/identity جديدة؛ هذا خارج constraint المرحلة الأولى ولا نزعم العكس. إن كان العزل من XSS بين التطبيقات شرطاً مطلقاً، لا go-live حتى يراجع المالك قيد origin الواحد.

### التوجيه والتوافق

ترتيب middleware مقترح: API/auth exact prefixes → static system assets → system login/callback/deep links → old admin compatibility → public/legacy fallbacks. لا ترسل SPA HTML إلى /api أو uploads أو callbacks أو ملفات مفقودة. history fallback يطابق system boundary وليس prefix مشابه؛ يختبر trailing slashes/encoded path/queries/HTTP methods/cache headers.

كل ?section= قديم وخيارات request/focus/back-forward لها mapping سجل 02. مرحلياً legacy entry يستدعي نفس services والguards، ثم read-only/redirect GET مصرح بعد parity. POST لا redirect عاماً؛ adapter خادمي يحافظ على method/body/CSRF والauthority الجديدة أو يرفض بتوجيه واضح، بلا bypass قديم. روابط return للعملاء والدفع/native OAuth/public shares لا تتغير. E07 يثبت أن السماح الحالي لمسار لا يثبت surface جديدة، لذلك collision analysis من literals فقط يحتاج staging verification قبل اعتماد التنفيذ.
