# Continuation 01 — تنفيذ واختبار، موش إعادة تأسيس

**المرجع:** `ZAYROVI-Independent-Systems-Domain-Operations-20261129` يبقى مختوم وبلا تعديل. الفرع: `arena/073fce74-ayrovi-beta1`، الأصل `10cca7a34ff01e4982772a976744d856f1ac387c`.

**الوضع:** هذا increment فيه كود وتشغيل اختبارات فعلية، موش إكمال للـ16 نظام. بناء candidate محلي ناجح؛ **ما صار حتى نشر على beta1/production ولا ترحيل بيانات حقيقية**. تفويض النشر قائم؛ الحجز الحالي تقني، موش طلب صلاحيات من جديد.

## شنوّة تنفّذ

- **Catalogue:** توسيع البحث والصفحات وتعريف السمات، تعديل بيانات السمة من غير تغيير نوع/هوية مستخدمة، تحسين المحرّر والـSKU/الأصناف والماركات/الميديا والمرايا القديمة. إصلاح مفاتيح السمات من نوع `__proto__` و`toString` باش تترفض كمدخلات مجهولة بلا crash أو كتابة. السعر والعملة والتسعير يبقاو Commerce؛ الكميات والحجوزات والحركات Inventory. الكتابة ≠ الموافقة/التفعيل ≠ الأرشفة.
- **CRM:** إتمام منافذ العلاقات/جهات الاتصال/الأنشطة/الملاحظات والمهام والمتابعة وروابطها الصريحة. حارس إضافي يمنع تبديل علاقة النشاط مع الاحتفاظ بجهة اتصال تابعة لعلاقة أخرى، حتى مع fallback الـnull القديم. ما ثماش دمج هوية بالهاتف، تعديل login/verification، أو كشف بيانات مالية من timeline هذا المنفذ. نوايا التنبيه المحلية تبقى مع مسار الـoutbox الحالي، موش ادعاء وصول إشعار خارجي فعلي.
- **CMS:** فوق منافذ News السابقة، إضافة Reel create/update/publish/schedule/draft/archive، قائمة الناشرين، روابط المنتجات والتحقق منها، ومحرّر Reel فعلي. الجدولة تبقى الحالة القديمة `publie` مع `publish_at` في المستقبل. التفاعل/views/likes موش حقول تحرير، وما يبدلوش editorial revision. تعديل Reel منشور يتطلب `cms:publish` زادة. الـpublic reader القديم والـlifecycle محفوظين.
- **Administration:** مراجعة بالصفحات للمستخدمين والعضويات والجلسات وسجل الوصول؛ إنشاء/تعديل العضوية وإلغاء جلسة محددة مع reason/revision/idempotency/audit. المحرّر ما عادش يحمّل قائمة مستخدمين/عضويات قديمة غير محدودة وقت الدخول، وما يختارش مستخدم ولا جميع القدرات آليًا. اختيار المستخدم يكون صريحًا من البحث/المراجعة. read-only ما يعرضش أدوات التعديل.
- **تجميع محدود ومثبت:** استخراج مساعد قراءة بيانات المنتج إلى `src/services/shoppableProductLookup.ts` وإعادة استعماله من المسار القديم ومن Reel، من غير remount للـmixed router أو حذف workflow قديم.
- **الاختبارات:** قفل حصري لكل copied worktree يمنع تداخل fixtures متاع الـSPA؛ حزم نتائج جديدة من غير مسح نتائج الفشل. Chromium حقيقي، proxy TLS اصطناعي، وتجربة backup/reopen/reconciliation وcontention على SQLite ملفّي.

## نتيجة البوابات النهائية

كل الاختبارات هاذي اصطناعية ومعزولة، بلا أسرار خدمات موروثة وبلا قاعدة بيانات حقيقية. المجموعات تتقاطع؛ **ما نجمعوهاش كعدد اختبارات فريدة**.

| البوابة | النتيجة | الدليل تحت `build-out/independent-systems-continuation-01/` |
|---|---:|---|
| العمليات + حماية المجالات | 278/278، 17 ملف | `run-08/` |
| المستهلكون والتوافق | 138/138، 15 ملف | `consumers-05/` |
| Catalogue + الأساسات المعتمدة | 328/328، 19 ملف | `catalogue-05/` |
| Chromium desktop + mobile viewport + إعادة تأكيد ردّ ضايع | 3/3 | `browser-08/` |
| backup/WAL/files/reopen + contention | 2/2 | `recovery-03/` |
| Python architecture/recovery/runner | 27/27 | `python-final-03.log` |
| TypeScript server/tests وclient | exit 0 | `typecheck-final-04.log`, `typecheck-client-final.log` |
| بناء client + landing FR/AR + server | exit 0 | `build-full-final.log` |
| الـbundle المبني نفسه: feature off وon | الزوز PASS | `bundle/bundle-off.json`, `bundle/bundle-on.json` |

اختبار الـbundle تأكّد من 16 حد وصول، الـSPA المبني الحقيقي، `/admin?section=products`، قراءات CMS العامة، منع الإدارة بلا جلسة، ومنع المستندات الخاصة. feature-off ما ينشئش `system_memberships`؛ feature-on ما يمنح حتى عضوية. الإقلاع هذا **test/in-memory**، ويستعمل bootstrap التطوير القديم الموجود أصلًا؛ موش محاكاة قبول production ولا دليل أن bootstrap الإنتاج تم تشغيله.

**المتصفح:** Chromium 158، 1365×900 و390×844 touch emulation، Secure/HttpOnly/Strict/path-scoped cookie، CSP بلا تعطيل web security، رفض origin أجنبي عبر proxy، تنقل بالـkeyboard، ومن غير horizontal overflow أو page errors. موش هاتف حقيقي ولا TLS/proxy متاع المضيف المنشور.

**الاسترجاع:** تشغيل سكريبت backup الفعلي ثم verify، نقل نسخة إلى **مسار جديد فقط** مع ملف ميديا اصطناعي وبصمته، reopen مرتين، وإعادة نفس command key بلا duplication. معاملة أحدث بقات في القاعدة المصدر، وتعلّمت كعنصر reconciliation؛ ما استرجعناش DB قديمة فوق معاملات أحدث.

**التزامن/الموارد:** 12 طلبًا بنفس المفتاح ⇒ كتابة واحدة؛ 12 كاتبًا بنفس revision ⇒ نجاح واحد و11 رفض stale. 160 قراءة عبر 8 عملاء، page size 10، p95 محلي ≈22.49ms، RSS من 188,923,904 إلى 190,410,752 bytes. هاذي نفس العملية وSQLite متسلسل؛ **موش capacity/SLO ولا اختبار تعدد processes**.

## الحفاظ والملكية

الـbaseline فيه 4773 اسم: **4750 ملفًا موجودًا بقاو كيف ما هما، 14 تعديلًا مقصودًا مع نسخ أصلية قابلة للاسترجاع، و9 ملفات كانت محذوفة من قبل وبقات كيف ما هي**. ما ثماش حذف/نقل ملف جديد في هالاستكمال، وما تبدّلش Git index أو الفرع. `preservation-ledger.json` فيه البصمات والتصنيف والإضافات. تغييرات الموبايل/Z Sourcing وباقي العمل السابق ما تلمستش. البيانات المالية و`docs/architecture/database-index-review.json` ما تبدلوش من baseline هذا الاستكمال.

المصدر التنفيذي للملكية: `shared/systemOwnership.ts`؛ عقود الأوامر والحقول تتقرا من `/api/systems/{catalogue|crm|cms}/operations/contracts`، وحوكمة الوصول من `/api/systems/admin/access/governance/contracts` بصلاحية حالية. membership/session/CSRF/action/resource يتعاود التثبت منهم عند التنفيذ وإعادة الطلب؛ mutation/audit/receipt في معاملة محلية واحدة. النظام ما يدّعيش distributed transactions ولا خدمات/قواعد مستقلة ماديًا.

## شنوّة مازال، وقرار النشر

- Stories، Hero، layouts، publisher administration وhistorical experiments يبقاو على workflow القديم. `CMS-REMAINING-CONTRACTS.md` فيه تقييم الاعتمادات والـwriters والشرط اللازم قبل النقل؛ وجود Reel port ما يسدّش هالمجال.
- بقية Inventory/Purchasing/Logistics ثم Commerce/Finance، AYWEBS/Discovery/Intelligence/Control/Platform وباقي الإدارة: ما تمّش إعلان عملياتهم المستقلة مكتملة. Merchant/Ads يبقاو حدودًا مستقبلية، من غير اختراع تشغيل.
- الـlegacy writers لـCatalogue/CRM/News/Reels مازالوا موجودين؛ stale revisions تكشف تعديلهم، لكن ما ثماش exclusive-writer cutover.
- **قبل أي rollout:** snapshot مصرح به وممثل من DB والملفات، إثبات restore/reopen وعدم تغيير الحقائق التجارية، قياسات حمل/قفل/قرص ممثلة، هوية النسخة المنشورة فعلًا وإعدادات proxy/cookies/MFA/CSRF الحالية، وتجربة rollback بقبول معاملات أحدث وإعادة توفيقها. ما توفر حتى snapshot ممثل من المضيف في هالعمل. GitHub deployments رجّعت قائمة فارغة؛ هذا **موش** إثبات لهوية Render.
- مراجعة `order_refunds.account_id` تبقى مفتوحة قبل migration Finance/account المتأثرة؛ لا schema green-only ولا تبديل سياسة refunds/deposit/fees.

**القرار الحالي: NO-GO للنشر الحي، مع PASS للبوابات المحلية المذكورة فقط.** ما ثماش إعادة طلب تفويض روتيني. ما ثماش تشغيل payments أو providers أو بيانات حقيقية. الخطوة الجاية: نقل CMS الباقي حسب عقوده، ثم Inventory→Purchasing→Logistics حسب الاعتماد، بالتوازي مع استكمال أدلة release الممثلة، موش إعادة تأسيس ولا حذف legacy.

خطة التراجع: أوقف التأثيرات الحساسة؛ احتفظ بقاعدة/ملفات/receipts الحالية؛ عطّل `ZAYROVI_INDEPENDENT_SYSTEMS` أو ارجع **كودًا متوافقًا فقط**؛ لا ترجع DB قديمة. طابق command keys وaudit/outbox والمرايا وحدّد committed/failed/uncertain قبل أي retry. التفاصيل القابلة لإعادة التنفيذ في `REPRODUCE-AND-RELEASE.md`، والتاريخ بما فيه الفشل محفوظ في `validation-summary.json`.
