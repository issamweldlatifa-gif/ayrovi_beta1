# 11. خطة الفصل والاختبارات والمخاطر والتراجع

كل المراحل أدناه **مقترحة وغير منفذة**. لا timeline أو تعيين موارد مختلقاً؛ المدد بعد inventory واختيار pilot. الاعتماد المعماري لا يصبح أمر نقل تلقائياً.

| المرحلة | النطاق | شرط الدخول | شرط الخروج/التراجع |
|---|---|---|---|
| G0 مراجعة واعتماد | الغاية/حدود 16 نظاماً ثم UX/مسارات/IAM على دفعات | الدراسة الحالية | موافقة مفصلة مع الاستثناءات؛ لا كود قبل أمر تنفيذ |
| G1 baseline وتنقيب | manifests لكل وظيفة/endpoint/table/key/writer/file/job/caller/permission/transaction | تكليف read-only مناسب ومصدر معروف | لا unresolved critical dependency؛ baseline استرجاع اختُبر معزولاً؛ لا تغييرات تشغيلية |
| G2 عقود وحدود | domain public interfaces/adapters وdependency gates وcompatibility؛ لا UI redesign بعد | manifests موقعة/قبول السلوك | old/new parity على بيانات fixtures وحواف؛ rollback adapter فقط، لا fork logic |
| G3 أساس الدخول والتوجيه | IAM/sessions/audience/role mapping + multi-entry build على بيئة معزولة | مراجعة أمنية وإذن واجهات صريح | negative tests/CSRF/callback/session/alias ناجحة؛ لا توسيع legacy grants أو bypass |
| G4 pilot قائم محدود | Catalogue read-only browser surface، ثم تحرير/اعتماد بعد UX؛ نهج pilot قابل للمراجعة | عقد Catalogue ومراجع المستهلكين وUX معتمدة | parity+data preservation+fallback؛ لا تغيير سعر/stock؛ freeze writes عند mismatch |
| G5 تدرج المجالات | CRM/CMS ثم Inventory/Purchasing/Logistics ثم Commerce/Finance/AYWEBS بعقود رحلة واحدة | security/data/UX gates لكل نظام، group3 policy قبل المال/التنفيذ | صفر فرق غير مفسّر، traces/receipts/audit، لا cutover دومينو |
| G6 الأسطح المتخصصة | Discovery/Intelligence/Control/Platform/Admin وفق dependency graph | الحدود الداعمة قد تظهر مبكراً كadapters؛ ليس ترتيباً تقويمياً جامداً | المقاييس لا تعتمد SQL عابر؛ Admin حوكمة فقط بعد خروج آخر workflow |
| G7 قدرات مستقبلية | Merchant/Ads/ZPIC/ZDRE المتكاملة | تكاليف وسياسات وعقود مستقلة | ليست تنفيذ فصل لميزة مكتملة؛ WP جديد لا feature creep |
| G8 إغلاق التوافق/استخراج | تنظيف استثناءات واستقلال نشر مرشح | reconciliation ونافذة توافق واعتماد release صريح | retiring contracts مع إشعار وتحقق؛ لا drop مفاجئ |

**تفصيل G4 المقترح:** 1) GET catalogue خلف facade متوافق؛ 2) UI/login الجديدة داخلياً بلا user traffic؛ 3) shadow read compare محلي/معزول؛ 4) مستخدم مخول محدود، القديمة read-only إن بدأت الجديدة الكتابة؛ 5) تعديل منتج واحد مصرح مع versions/audit؛ 6) مراجعة consumers (Commerce/Inventory/CMS)؛ 7) تعميم بعد قبول. لا إرسال طلب ظلي من نوع write أو مزود مدفوع. Pilot catalogue لا يؤخر adapter هوية مشترك كاعتمادية أمنية ولا يمنح أمر تنفيذ له.

### مصفوفة اختبارات القبول المقترحة — لم تنفذ هنا

| ID | الاختبار | قبول/تراجع |
|---|---|---|
| T01 | inventory snapshot: IDs/history/record refs/file refs + hashes | baseline موثوق وفروقات مفسّرة؛ لا حذف بيانات CMS |
| T02 | import/data-access gates | لا import لتنفيذ نظام آخر أو SQL كتابة عابرة بلا استثناء محدود ومراجَع |
| T03 | build/login/deep-link/assets لكل نظام | غياب runtime import لـAdminApp الشامل؛ لا scripts النظام الآخر على login أو bundle |
| T04 | جلسة CRM على Finance API وlegacy bypass | 401/403 بالauthority الصحيحة؛ GET مباشر/POST/exports/jobs يشمل scope؛ deny ليس إخفاء زر |
| T05 | CSRF/origin/logout/session expiry/MFA/role revoke | عدم فساد tabs أخرى؛ رفض audience خاطئة؛ grant revoke وglobal logout ضمن نافذة معتمدة |
| T06 | SPA routing order/public callbacks/uploads/API/method/query | لا HTML بدل API أو تضييع body/request/focus أو redirect خارجي |
| T07 | parity أسعار/دقة/عملة/quote expiry/order snapshot | لا تغيير معادلة أو رسوم أو snapshot صامت؛ أي فرق غير مفسر no-go |
| T08 | stock/receipt concurrency/partial/damaged/double-submit/crash | receipt وstock متسقان، لا حركة مرتين أو رصيد سالب أو نجاح receipt دون stock |
| T09 | payment proof/replay/refund/partial/full/order state | لا PAID من عربون أو جمع attempts؛ اختبار test-only؛ عقود policy معتمدة أولاً |
| T10 | outbox/inbox/delivery replay/DLQ/ordering/version conflicts | لا فقد fact التزم أو تكرار أثر؛ repair/read models موثق |
| T11 | file privacy/path traversal/content preview export PII | لا ملف خاص عام أو active CMS HTML يكسر الحدود؛ threat model same-origin معروض |
| T12 | loading/empty/denied/stale/error/RTL/FR/keyboard/mobile-width | مراجعة بشرية وتحقق تقني؛ disabled/NOT_IMPLEMENTED لا نجاح وهمي |
| T13 | backup/restore + artifact rollback + migration reopen | اختبار معزول مع last-write reconciliation؛ لا restore قديمة فوق data جديدة |
| T14 | measured load/CPU/event loop/SQLite lock/OCR/queue limits | ميزانية أداء تقر قبل test؛ لا إقرار سعة بلا أرقام؛ توقف pilot عند breach |
| T15 | provider failure/network timeout/central IAM/storage outage | fail safely؛ استمرار الوظائف غير التابعة عند الإمكان؛ لا allow-all أو إشعار شراء مزدوج |
| T16 | consumer contract versions + mobile/public API regressions | لا كسر mobile/checkout/links أو public fields/privacy؛ contract versions مثبتة |

### أخطر المخاطر وكيف نتعامل معها

| الخطر | الدليل/السبب | الحد/القرار |
|---|---|---|
| استقلال اسمي فقط | reuse AdminApp + cookie + DB unrestricted | entries وrepos وaudience وguard tests؛ measure enforcement لا الاسم |
| تضخم 16 نظاماً | صيانة أدوار/تصاميم/builds | shared atoms لا shared workflow، بناء تدريجي، budgets لصيانة contracts، المستقبل غير متاح |
| إبطال صلاحيات دون قصد أو bypass legacy | legacy-wins E05 / واجهات قديمة | before/after authorization matrix وتكليف تغيير أمني منفصل؛ لا broad SUPER_ADMIN افتراضي |
| XSS عابر للأنظمة | origin واحد | threat acceptance وCSP/preview sandbox وguards؛ أصل مستقل عند اشتراط isolation أقوى |
| process أو DB lock واحد يعطل الكل | same server/SQLite | limits/fault tests وخطة workers/extraction بقياس لا وعد توافر كامل |
| كسر الذرية أو ازدواج الأموال/stock | E13 وnative AYWEBS facts | transaction ledger، idempotency، reconcile، لا remote pair سريع |
| فقد ملفات/تخصيص CMS أو سجلات | نقل rows بلا bytes/keys/history | consistent DB+file backup وrestore rehearsal، عدم حذف القديم |
| صلاحيات platform أو intelligence أوسع من اللازم | shared services/data | purpose-scoped access؛ secrets masked؛ no blanket data export |
| اختلاف UX عن حاجة المستخدم | wireframes لم تجرَّب | مراجعة سيناريو لكل نظام قبل design approval، لا تغيير قائم أثناء الدراسة |

### خطة التراجع التشغيلية المقترحة

قبل cutover: artifacts/route map/flags/config hash وDB schema compatibility ومصادر الحقيقة الحالية محفوظة، restore معزول وإذن مسؤول الإصدار (غير معيّن هنا) ونقطة قرار owner. لا أرقام RPO/RTO مقدمة كحقائق؛ تُحدد وتُقاس في rehearsal.

**متى نتوقف:** فرق مالي/رصيد غير مفسّر، تسريب صلاحية/PII، lost/duplicated side effect، كسر consumer contract أو backup non-restorable. يجمد النظام المتأثر الكتابات الحساسة؛ لا نمحو الأدلة أو نعيد المحاولة آلياً بلا idempotency.

**رجوع UI فقط:** gateway يعيد artifact القديم المتوافق بالschema والعقد وبنفس writer، وتترجم session/CSRF بشكل معتمد أو يطلب login؛ لا إلغاء أمان العزل للرجوع. **بعد writes جديدة:** نختار writer واحداً، نوقف route الجديد، نسجل high-watermark/operation IDs ونصالح intents والدفعات والحركات والرسائل؛ rollback واجهة لا DB rewind. **بعد migration غير عكوسة:** forward-fix أو restore في نسخة معزولة مع replay معتمد، لا down-migration destructive أو overwrite للقاعدة الحية. **provider side effects:** لا إلغاء charge أو إعادة stock تلقائياً؛ compensation business action بتفويض وأثر.

بعد الرجوع يراجع قبول السلوك والبيانات والخصوصية مع owner قبل إعادة الفتح. الflags/adapters/النسخ وسائل موصى بها غير مضافة للتطبيق حالياً.
