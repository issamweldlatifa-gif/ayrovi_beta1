# ZAYROVI Works — دراسة شاشات الأدمِن: عقد المحافظة على الوظائف

**الهدف:** تبديل التصميم الكامل للوجهات **مع المحافظة الحرفية على الوظائف** — هذا الملف هو العقد المرجعي: كل سطر يصف شاشة حقيقية، وظائفها، أفعالها، حالاتها، وحارسها الذي يجب أن يبقى موجوداً في الوجه الجديد (الشكل يتغيّر، الوظيفة لا).

**المنهج:** قراءة المصدر الفعلي (client/src/admin + src/back-office/resources.ts) + عقود الاختبارات المجمدة. الأساس البصري: docs/design/zayrovi-works/prototype/ (المرجع المعتمد: داشبورد Behance/Dribbble — قوقعة عائمة، سايدبار كحلي، KPI ملونة).

## القواعد الثابتة للتبديل (تحصل في كل شاشة)

1. **كل زر/فعل في الإنتاج يبقى موجوداً** بنفس الدلالة في الوجه الجديد — لا حذف ولا إضافة فعل وهمي.
2. **الأعمدة القابلة للفرز** (ResourceWorkspace sortable) تبقى قابلة للفرز.
3. **⌘K Command Palette + الاختصارات** (Ctrl/metaKey في BackOfficeShell) تبقى بالعقدة نفسها في القوقعة الجديدة.
4. **التبويبات الحقيقية** (Finance: reports/register/gifts · CRM: parties/contacts/activities/tasks/issues) تبقى بنفس المجموعات.
5. **الحراسات الصادقة** (D01 قراءة · D05 بلا نسبة عربون · D07/D08 حدود · DEC-020 بلا دمج آلي) تظهر في الوجه الجديد بنفس القوة.
6. **الصلاحيات لا تتغير** — canWrite/canPay/canManageStores تتحكم في الظهور كما هي.
7. **اللغة:** FR افتراضية + EN — بلا عربية في الوجه الجديد (قرار المالك).

## خريطة الشاشات (62 قسم → 16 مساحة)

### المساحة 1 — Vue d'ensemble (dashboard, control)
| شاشة | الوظائف المحفوظة | الحارس |
|---|---|---|
| dashboard | مؤشرات مشتقة · WorkbenchQueues (queueTotal حي) · روابط مباشرة | مؤشر عرض لا مالك |
| control | ملامخ اليوم (5 عدّادات) · وصول للأنظمة الـ16 | D01: بلا كتابة، كل قرط ينقل لشاشة المالك |

### المساحة 2 — Commerce & commandes (orders, pricing, promos)
| شاشة | الوظائف المحفوظة | الحارس |
|---|---|---|
| orders | قائمة بالفلاتر/بحث/فرز · صفحة أمر: إثبات الدفع **تتحقق** (canPay) · حالات AWAITING_DEPOSIT/…VERIFICATION/SHIPPED/IN_TRANSIT/OUT_FOR_DELIVERY · ركز حسب request/focus · تتبع DHL/carriers | القسط ≠ سداد كامل · الفصل Order/Payment/Fulfillment |
| pricing | قواعد الأسعار والصرف (canWrite pricing) | ملكية السعر التجارية DEC-021 |
| promos | محرك العروض: قاعدة يومية + قواعد موجهة (canWrite pricing) | لا تصبح منصة Ads |

### المساحة 3 — Finance (reports)
FinanceWorkspace بتبويبات: **reports** (تقارير مالية بcanWrite) · **register** (السجل) · **gifts** (بطاقات الهدايا). الحارس: لا ledger/settlement مكتمل مُدّعى. order_refunds.account_id قرار مفتوح يظهر عند مساسه.

### المساحة 4 — Catalogue (catalogue-products/categories/brands + products/brands legacy)
استوديو التعريفات: قوائم + محرر المنتج (ProductFicheEditor) + الوسائط · legacy محفوظ كـdeep link بعلم «maître: catalogue-products». الحارس: تعريف المنتج بلا سعر نهائي ولا مخزون مملوك (عروض مرتبطة فقط).

### المساحة 5 — Inventory (inventory, inventory-movements, inventory-stocktakes)
سجل الكميات (detenu/réservé/dispo) · الحركات بمصدرها · الجرد DRAFT→COUNTING→CLOSED. الحارس: التوفر ليس مخزوناً · لا كميات مكررة في AYWEBS.

### المساحة 6 — Purchasing (purchasing, purchasing-orders, purchasing-receipts)
الموردون · أوامر الشراء · **الاستلام الجزئي** بنسبه · تنسيق Inventory مستقل. الحارس: الاستلام ≠ حركة مخزون معتمدة تلقائياً · فصل عن طلب العميل.

### المساحة 7 — Logistics (logistics, arrival-ingestion)
arrival-ingestion: مستندات الوصول، التصنيف، الشحنات/الكارتونات (canWrite orders, canManageStores) · لوحة التسليم: حالات النقل الحقيقية + تتبع الناقلين. الحارس: الوصول ليس استلاماً آلياً · حالة التسليم لا تثبت الدفع.

### المساحة 8 — CRM & support (customers, crm-dashboard, crm-parties, crm-contacts, crm-activities, crm-tasks, crm-issues, assistant-support)
CRM 360: الأطراف بتفصيلها (CrmPartyHistory) · جهات الاتصال بالربط الصريح · الأنشطة · المهام (تأخر محسوب لا مُخمَّن) · الشكاوى حتى الإغلاق المُتتبّع · assistant-support بطلب PENDING وطلبية canWrite orders. الحارس DEC-020: بلا دمج آلي بالهاتف · وصول CRM ≠ علاقات.

### المساحة 9 — Discovery (discovery-sources, discovery-markets, lens-lab, lens-requests, ai-discovery)
سجل المصادر والأسواق · مختبر Lens · طلبات Lens بطلبية الـid · مشاهد اكتشاف جزئية. الحارس: توفر المصدر ليس مخزوناً · سعر المصدر ليس عرضاً موثوقاً.

### المساحة 10 — AYWEBS Ops (aywebs-purchases)
طابور المشتريات المدفوعة · مراجعة الشراء · الفواتير والمتجر · الاستثناءات والنتائج غير المؤكدة. الحارس: API أوسع من UI — الفجوة تُعلن · الشحن/التجميع مؤجّلان صراحة (notImplemented يُعرض غير متاح).

### المساحة 11 — CMS (zayrovi-news, zayrovi-highlights, news, magazine-agent, social, stories, hero, home-featured, home-sections, public-nav, lens-section, arrivals, promotions, interface, design)
المجلة وZayrovi News والهايلايتس · وكيل المجلة بفتح المسودات · القصص الرسمية · Hero الموحّد · غلاف الواجهة (HomeFeatured + BlackFriday بcanPrice) · أقسام الواجهة السابقة محفوظة · nav العام · قسم Lens (محتوى) ≠ lens-lab (مختبر) · arrivals/promotions المنشورة · واجهتي/التصميم بcanWrite settings. الحارس D10: النشر الكامل للطقم وcutover المستهلكين القداما غير محلولان — يُعلن.

### المساحة 12/13 — Merchant / Ads (merchant-ops, ads-ops)
لوحتا حدود: القرارات المفتوحة معروضة، مقدمات حقيقية فقط (الكتالوج/CRM للتجار · promotions للمحتوى الإعلاني)، صفر زر تنفيذ. D07/D08.

### المساحة 14 — Intelligence (intelligence, assistant)
المظلة: روابط Lens Lab · ai-discovery · assistant · reports (رابط، الملكية للمالية). الحارس: الإسقاطات ليست الحقيقة · ZPIC مخطط · ZDRE غير موجود — يُعلن حرفياً.

### المساحة 15 — Administration (users, erp-permissions, erp-employees, erp-organization, erp-audit, audit, erp-environment)
حسابات الأدمين + TOTP · الأدوار/الصلاحيات (canManage users:write · إضافة الحقوق بيانات في erp_role_permissions) · الموظفون · المؤسسة · التدقيق ERP + legacy · مركز الوحدات بcanInspect settings:read. الحارس: توسيع الصلاحيات قرار مالك · OPERATIONAL gates (settings:read/audit:read) كما هي.

### المساحة 16 — Platform Ops (platform-ops, erp-events, settings)
/ops/metrics قراءة · الأحداث (best effort وليس outbox — يُعلن) · الإعدادات العامة. الحارس: الوصول التقني ليس سلطة مالية · multi-instance غير مفعّل افتراضياً.

## الوجه الجديد — التزامات القوقعة (من البروتوتايب المعتمد)

- قوقعة عائمة بيضاء على خلفية لافندر متدرجة + سايدبار كحلي بأيقونات خطية، الوضع الليلي الكامل، FR/EN.
- الـ16 مساحة في السايدبار + شارة «Bientôt/Soon» على WS12/WS13.
- ⌘K palette: قفز للأنظمة + أفعال سريعة (نفس وظيفة الإنتاج).
- KPI بأشرطة ملونة + رسم مبيعات مزدوج + دونات + جداول بأرقام جدولية وفرز + Drawers للتفصيل + Toasts للأفعال المحاكاة.
- أسلوب الشاشة: صف العنوان + breadcrumb + أفعال رئيسية ← شرائح فلترة ← الجدول ← بطاقات جانبية، والحارس كبلوك «Garde-fou» أسفل كل شاشة تحكم.

## قواعد القبول لكل دفعة تبديل

- [ ] كل فعل في الجدول أعلاه موجود ومسمّى بنفس الدلالة في الشاشة الجديدة.
- [ ] الفرز والفلاتر والتبويبات تخدم كما قبل.
- [ ] الحراسات ظاهرة بنفس النص الدلالي (FR/EN).
- [ ] الصلاحيات تتحكم كما هي (لا شاشة جديدة تتجاوز gate).
- [ ] اختبارات العقد (foundation + per-domain) خضراء بعد التبديل بوعي.
