# ZAYROVI — تقرير بدء التنفيذ G1
## Independent Systems Separation & Admin Restructuring

**29 نوفمبر 2026 · النطاق: ayrovi_beta1 فقط · DEC-026**

**المعتمد:** الأنظمة الـ16 وامتداداتها أساس للتنفيذ المرحلي. **المُنجز في هذه الدفعة:** أدوات فعلية لحماية الشيفرة والجرد والنسخ/الاسترجاع المعزول واختبارها، وأدلة مرجعية ومراجعة أولية للتبعيات. **الحالة:** G1 IN PROGRESS، لا نقل وظائف ولا ادعاء فصل نظام أو واجهة أو جلسة جديدة. ليست دراسة معمارية جديدة من الصفر.

## 1. ما تغير وما لم يتغير

أضفنا scripts/architecture/g1_baseline.py وg1_runtime_recovery.py وg1_inventory.py واختبارات tests/architecture-g1/. تنفذ حماية/استرجاع وجرداً فعلياً بالمكتبة القياسية فقط. لا dependency install أو package/lock change. لا تغيير src/ أو client/ أو DB أو policies أو hosting أو UI أو مسارات /admin أو طرق الدفع. التعديلات السابقة محفوظة byte/mode/index/diff/branch/HEAD، بما فيها عمل الموبايل ومحركات البحث الموازي، دون تقييم اختلاف hash كعطل سلوكي.

## 2. المرجع الذي اختُبر فعلاً

قبل العمل: **4518 مساراً: 4509 ملفاً و9 غيابات متتبعة**. بعد إضافة أدوات G1 واختباراتها، التقطنا مرجع الشيفرة من **4514 ملفاً و9 غيابات**، 205708339 بايت. أي إن الأدوات الخمس الجديدة داخلة أيضاً في مرجع المصدر، أما هذا التقرير اللاحق فله حزمة وبصمات منفصلة. حالة الشيفرة الفعلية المحلية مرجعنا، لا HEAD وحده.

أنشأنا أربعة ZIP تشمل **المحتوى الفعلي**، واستعدناها جميعاً إلى مجلد جديد مؤقت منفصل، وقارنا أسماء الملفات والغيابات وSHA256 والـmodes؛ لا اختلاف. تمت تجربة الاسترجاع المحلي في 2.981 ثانية في هذه البيئة فقط؛ ليس RTO أو قياس إنتاج. لا .git history أو ignored credentials/runtime/dependencies ضمن المرجع. خطوتا المقارنة والحماية ليستا اختبار تشغيل التطبيق.

الأجزاء محفوظة بصورة خاصة على Drive، وتطابق الحجم وMD5 المعادان من الرفع مع المحلي؛ SHA256 لكل جزء محفوظ في السجل. لم يُختبر تنزيل cloud round-trip. قد تُنظف نسخ staging التي أنشأناها في build-out فقط بعد التحقق لمنع تراكم 166MB من artifacts؛ النسخ الخاصة على Drive ودليل الاسترجاع والmanifest ثابتة. الأرشيف ليس مفقوداً لمجرد عدم إدخاله Git.

## 3. الجرد الحالي — أدلة بحث لا أحكام تشغيل

| المخرج الساكن | عدد السجلات |
|---|---|
| source-files | 523 |
| imports | 2268 |
| route-candidates | 639 |
| sql-candidates | 2692 |
| named-functions | 3041 |
| side-effect-candidates | 728 |

أرقام routes/functions/SQL **مرشحات نصية** وليست أعداد APIs أو الجداول الحقيقية أو الوظائف المكتملة. تشمل المطابقة تعليقات محتملة وtype-only imports، وتفوت dynamic routes/generic loops/aliases/closures والتفويض الموروث. source files registry يحدد paths/lines/hashes؛ لا imports تطبيق. الجرد يشمل src/shared وadmin وweb runtime وscripts وmobile API مواضع محددة، وليس مسحاً دلالياً لكل ملف من الـ4514.

سجل screen-inventory يربط 56 section الحالية بالأنظمة المستهدفة مع تفكيك orders/customers/settings/reports/assistant وغيرها حسب الفعل. لا ننقل شاشة Orders كاملة إلى Commerce كي نُبقي الدفع والتسليم متداخلين. لا يُعتبر نقل القائمة إنفاذاً للملكية.

## 4. التبعيات الحرجة التي راجعناها

| ID | الوظيفة | الدليل | قيد التنفيذ |
|---|---|---|---|
| DEP01 | Catalogue read API | src/catalogue/routes.ts:69–107 | Do not mount whole old router as read-only new service; preserve auth+resource checks while separating boot from query. |
| DEP02 | Health/boot side effects | src/catalogue/routes.ts:69–82 | Read-only pilot must not seed schema/grants or expose operational detail; trace all upstream guards and test unauthenticated/direct API before adding new surface. No silent current security change. |
| DEP03 | Product identity and mirrored fields | src/catalogue/products.ts:1–42 | No second product DB/table or changed price formula; preserve product IDs, visibility, final_price and order snapshots. |
| DEP04 | Public read and inventory discovery filters | src/catalogue/publicSearch.ts:29–64 | Keep public/mobile response and stock availability semantics; query contract needed rather than foreign SQL in extraction target. |
| DEP05 | Cart and reservation coupling | src/catalogue/localSale.ts:81–165 | No write pilot yet; move business responsibility via contracts preserving transaction and idempotency, not folder-only move. |
| DEP06 | Receipt and inventory atomicity | src/purchasing/receipts.ts:290–385 | No remote receipt/stock split without approved workflow; preserve current savepoint and operation reference keys. |
| DEP07 | Legacy permission authority | src/erp-core/permissions.ts:190–235 | New system audience and membership gates additive at boundary; legacy endpoint bypass and grant mapping must be tested; no implicit privilege inheritance. |
| DEP08 | Single administrative cookie and CSRF namespace | src/admin/auth.ts:8–58 | Separate session/audience/CSRF per system with common authority, do not copy cookie into new API blindly; global revoke/local logout semantics tested. |
| DEP09 | File ownership vs byte serving | src/documents/fileAccess.ts:1–95 | No app-level global file grant, no public/privileged file mixing; semantic DB-file link manifest and byte restore before data migration. |
| DEP10 | Public product read already has small read seam | src/catalogue/publicProducts.ts:1–40 | Reuse existing seam and tests where appropriate; not a replacement of privileged staff read contracts. |
| DEP11 | Server bootstrap and background jobs | src/server.ts:377–411 | Use hermetic isolated test env and disabled providers/jobs before existing app tests; do not import server in inventory tooling. |
| DEP12 | Backup source coverage | scripts/backup-sqlite.mjs:10–61 | Do not execute with inherited live config. G1 new explicit tooling preserves rows/files on synthetic quiescent input only; production backup distinct. |

المراجعة الأولى تركز Catalogue pilot وروابطه بالتجارة/المخزون/المحتوى. catalogue-route-manifest يوثق 34 تصريح route حرفياً مع guard action/resource حيث ظاهر؛ ليست قائمة mount/runtime مؤكدة ولا موافقة نقل. القراءة ليست دائماً صفراً من الأثر: session/audit يكتبان بيانات تقنية، والراوتر القديم قد يعمل bootstrap. يجب فصل ذلك عن read-only business data، لا تعطيل audit أو CSRF لتسهيل التجربة.

## 5. الاختبارات الفعلية

نفّذ: `python -m unittest discover -s tests/architecture-g1 -p 'test_*.py' -v` — **25 اختباراً ناجحاً**، 21 حماية/استرجاع و4 جرد. log الكامل في evidence/tests.log.

- Snapshot اصطناعي يثبت dirty tracked + staged/unstaged + untracked + غياب مقصود وCRLF وmode تنفيذي مع عدم تغيير index/diff؛ أجزاء متعددة واسترجاع جديد فقط.
- رفض tamper/missing part/duplicate path/path traversal/symlink archive أو source/restore destination موجود أو غير آمن؛ لا overwrite ملفات المستخدم.
- SQLite اصطناعي مفتوح بـWAL يحتوي صفوفاً ملتزمة ومنتجاً بسعر محفوظ وطلباً وإعداد CMS وBLOB/NULL/duplicates وsequence ومرفقاً خاصاً. backup API ثم restore وintegrity/FK ومقارنة row-multisets وbytes ورابط fixture وإعادة فتح مرتين، مع بقاء المصدر كما هو.
- رفض DB مفقودة أو تالفة أو FK مكسورة دون إصلاحها أو إنشاء المدخل المفقود، ورفض مرفق متغير/symlink ورفض output داخل roots أو restore فوق مصدر موجود.
- الجرد يميز literal/dynamic وcross-domain/type imports كمرشحات ويحترم ignored files ويمنع overwrite نتائج سابقة.

لم نشغل سكريبت backup القائم بمحيط env موروث؛ قد يرفع/ينظف retention ويزيل كاشاً مقصوداً من النسخة، ولا يشمل المرفقات وحده. الأدوات الجديدة مستقلة ولا تستبدل scheduler أو backup الحالي.

## 6. ما لم يثبت والبوابات

لا توجد محلياً data/ أو uploads/ أو DB أو node_modules؛ فحص وجودها فقط لا يكشف deployment config. لم تُقرأ credentials/env ولم يُفتح Render/خادم/مزود/بوابة دفع. لم يشغل server.ts أو constructor أو migrations أو npm tests، ولم تختبر نسخة application DB الحقيقية أو كل روابط مرفقاتها أو الإقلاع أو rollback نشر. لا نستخدم نجاح fixture لإغلاق هذا النقص.

| البوابة | الحالة | الدليل/المتبقي |
|---|---|---|
| G1-SOURCE | PASS_LOCAL | 4514 actual source files + 9 absences restored; 4518 pre-task paths preserved; old governance sealed. |
| G1-TOOLING | PASS_SYNTHETIC_TESTS | 25 Python stdlib tests; synthetic SQLite committed WAL, full row multiset incl BLOB/NULL/duplicates, file link fixture, two reopens; no app boot. |
| G1-INVENTORY | PARTIAL_REVIEW | 523 source files indexed; 56 sections mapped; literal route/SQL/import/function scans not runtime semantic graph; Catalogue critical paths targeted. |
| G1-RUNTIME | NOT_VERIFIED | No local data/uploads/DB/node_modules. No production access, backup or application restore performed. Synthetic recovery is not application recovery. |
| G2 | NOT_STARTED | Next: finalize pilot manifest, isolated dependency/test environment, read contracts without policy changes. No function relocation until critical dependencies verified. |
| G3-G8 | NOT_STARTED | Target approved; no new URL/session/UI/system independence implemented by G1. |
| RELEASE | NO_GO | No release authority or production recovery evidence; no production actions performed. |

**معنى المرحلة:** المرجع المحلي قابل للاسترجاع كـsource bytes فعلاً. G1 لم يُغلق كجرد شامل أو استرجاع تطبيق/إنتاج. G2–G8 لم تبدأ في هذه الدفعة. لا يوقف نقص نسخة الإنتاج إعداد عقود محلية آمنة مستقبلاً، لكنه يمنع أي ادعاء restore بياناتها أو الانتقال الحي. إتمام manifests الحرجة وبيئة التطبيق المعزولة شرط قبل نقل وظيفة أو تجربة تحرير.

## 7. الخطوة التقنية التالية دون طلب دراسة جديدة

1. استكمال trace لهوية/guards وصلاحيات كل مسار Catalogue والـlegacy/public consumers، وتحديد key/field/transaction/file boundaries المتبقية في manifest؛ لا regex كدليل منع.
2. تجهيز اعتماديات التطبيق المقفلة في بيئة اختبار معزولة لاحقاً وتشغيل الاختبارات المناسبة بDB مؤقتة ومزودين/jobs معطلين؛ لا تعديل lockfile أو إنفاق/provider حي. سبب عدم تشغيلها هنا واضح: dependencies غير مثبتة، وقد استعملت أدوات stdlib لتأمين البداية دون bootstrap عارض.
3. بناء contracts/read adapters الصغيرة في G2 بعد التحقق من critical paths، ثم G3 identity/audience/membership/CSRF وdirect API negative tests، ثم Catalogue read comparison في G4. لا تغيير سعر أو مخزون أو صلاحيات فعلية ضمن pilot القراءة.
4. التصميم التفصيلي يُعرض ضمن مجموعات التنفيذ؛ الخريطة والامتدادات معتمدة بالفعل فلا يعاد طلب اعتمادها. قرار مالي أو تغيير صلاحيات/مصدر حقيقة/سلوك قائم مختلف عن التوافق يُرفع بخيارات وأثر قبل التغيير.

**القيد المستمر:** لا إصدار أو حذف نهائي أو بيانات حية، ولا استرجاع قديم فوق عمليات جديدة؛ Release Manager/إذن الإصدار لا يخلقان من هذا التقرير. الفصل تأسيسي حتى يصبح نقاش العربون لاحقاً في Commerce/Finance، لكنه ليس مبرراً لتغيير العربون الآن.
