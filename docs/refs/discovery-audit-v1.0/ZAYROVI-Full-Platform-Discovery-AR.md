# ZAYROVI — تقرير اكتشاف المنصة وتقييم المعمارية الشامل
## Full Platform Discovery & Architecture Assessment — v1.0

**التاريخ:** 29 نوفمبر 2026 (UTC)  
**الحالة:** تقرير نتائج للفحص المحدد أدناه؛ للمراجعة والاعتماد، وليس أمراً بالتنفيذ.  
**وضع التنفيذ:** قراءة فقط للمشروع؛ المخرجات التوثيقية وحدها كُتبت داخل `build-out/`.  
**إعداد:** وكيل التدقيق في Arena، بناءً على موافقة المالك على حزمة Discovery v1.0.  
**مرجع التكليف:** `request/01_TECHNICAL_ORDER.md` و`request/02_REPORT_TEMPLATE.md`؛ الخريطة الأصلية تصورية وليست إثبات تنفيذ.

> **قاعدة قراءة حاسمة:** هذا تقييم شامل *للمستودع ونسخة العمل المفحوصين*، وليس شهادة اكتمال لكل مستودعات المالك أو الإنتاج. حدود الوصول، اختلاف Git، الاختبارات غير المنفذة والأنظمة الخارجية موضّحة صراحة. لا تستعمل التقرير كشهادة production-ready أو secure أو كإذن إصلاح.

## 1. الملخص التنفيذي

### ماذا تملك ZAYROVI فعلياً؟

تملك المنصة قاعدة تطبيق تجارة واكتشاف وتشغيل أوسع كثيراً من واجهة موبايل أو قائمة أنظمة مركزية ستة: تطبيق Expo/React Native، واجهة عميل React قديمة، إدارة وBack Office، موقع تعريف FR/AR، غلاف Android/Capacitor منفصل، وخادماً معيارياً جزئياً بـExpress/SQLite. توجد مجالات أعمال فعلية للكتالوج والمخزون والمشتريات وCRM 360 واستيعاب مستندات الوصول وERP/CMS/social commerce؛ توجد منتجات بحث مستقلة Lens وAYWEBS وSourcing، ومشترك AI Core ذو adapters وسياسات. هذه أوصاف للكود وحدوده وليست حكماً بأن كل رحلة تعمل في الإنتاج. [S01](evidence/source-excerpts.md#s01) [S03](evidence/source-excerpts.md#s03) [S31](evidence/source-excerpts.md#s31) [S35](evidence/source-excerpts.md#s35) [S40](evidence/source-excerpts.md#s40) [S42](evidence/source-excerpts.md#s42) [S44](evidence/source-excerpts.md#s44) [S67](evidence/source-excerpts.md#s67) [S69](evidence/source-excerpts.md#s69) [S71](evidence/source-excerpts.md#s71)

### الاستنتاجات الأساسية

1. **المعمارية الحالية modular monolith جزئي، لا ست خدمات مستقلة.** وحدات واضحة نسبياً تتشارك SQLite و`QatafoDatabase`، مع orchestration داخل routes وbootstrap وعمل خلفي في عملية الخادم. لا يبرر ذلك إعادة بناء أو microservices. [S01](evidence/source-excerpts.md#s01) [S02](evidence/source-excerpts.md#s02) [S03](evidence/source-excerpts.md#s03) [S32](evidence/source-excerpts.md#s32) [S74](evidence/source-excerpts.md#s74)
2. **Commerce موجود فعلاً لكن دورة الحياة الشاملة غير موحدة.** إعادة تسعير وحفظ snapshot ومخزون/وديعة/سجل حالات موجودة؛ دلالة PAID والعربون وردود الدفع المتأخرة تحتاج قرارات وضبطاً قبل بناء تبعيات مالية. جسر AYWEBS للسلة لا يثبت توحيد الطلب والتسليم والتسوية. adapters الشراء قد ترجع PENDING_INTEGRATION للمراجعة البشرية، لا شراءً آلياً ناجحاً. [S02](evidence/source-excerpts.md#s02) [S04](evidence/source-excerpts.md#s04) [S09](evidence/source-excerpts.md#s09) [S10](evidence/source-excerpts.md#s10) [S98](evidence/source-excerpts.md#s98)
3. **AI Core تنفيذ حقيقي جزئي.** Anthropic مسار Responses الفعّال في الكود؛ OpenAI candidate وRealtime المسجل غير مفعّل. تسجيل provider أو وجود secret لا يثبت جلسة أو routing حي. [S18](evidence/source-excerpts.md#s18) [S19](evidence/source-excerpts.md#s19) [S20](evidence/source-excerpts.md#s20)
4. **ZPIC ليس pipeline موحداً منفذاً في النطاق.** توجد وثائق وعناصر سابقة، منها budget guard داخل SBASE وسجل discovery وenrichment؛ لا تُحوَّل هذه تلقائياً إلى إثبات ZPIC. **ZDRE المستقل NOT FOUND** ضمن البحث، مع وجود ترتيب feed وتفضيلات وليس نموذج توصيات مثبت. [S75](evidence/source-excerpts.md#s75) [S17](evidence/source-excerpts.md#s17) [S26](evidence/source-excerpts.md#s26) [S50](evidence/source-excerpts.md#s50) [S51](evidence/source-excerpts.md#s51) و[evidence/bounded-search.json](evidence/bounded-search.json).
5. **Analytics وPlatform Services قدرات موزعة وجزئية، لا غائبة بالكامل.** funnel/metrics/auth/storage/mail/push/audit موجودة؛ لا يوجد إثبات لتغطية lifecycle أو موثوقية messaging/restore/multi-instance على مستوى المنصة. [S29](evidence/source-excerpts.md#s29) [S33](evidence/source-excerpts.md#s33) [S54](evidence/source-excerpts.md#s54) [S58](evidence/source-excerpts.md#s58) [S60](evidence/source-excerpts.md#s60) [S61](evidence/source-excerpts.md#s61) [S62](evidence/source-excerpts.md#s62) [S63](evidence/source-excerpts.md#s63) [S65](evidence/source-excerpts.md#s65)
6. **يجب عدم الخلط بين الشاشة والقدرة:** loyalty/gift previews ليست أرصدة قابلة للصرف، returns ليس RMA مغلق الدورة، AYWEBS warehouse/shipping مؤجلة 501. مرسل WHS موجود لكن تنفيذه المستقبل غير متاح للفحص. [S11](evidence/source-excerpts.md#s11) [S37](evidence/source-excerpts.md#s37) [S38](evidence/source-excerpts.md#s38) [S49](evidence/source-excerpts.md#s49) [S78](evidence/source-excerpts.md#s78) [S79](evidence/source-excerpts.md#s79) [S80](evidence/source-excerpts.md#s80)

### القرارات العاجلة

اعتماد snapshot والنطاق، تحديد active repositories وWHS، حسم دلالات العربون والرصيد وD4، تجميد/إزالة Stripe test-only، إذن خطة اختبارات DB/استرجاع معزولة، ثم أمر تطوير مستقل صغير بقبول واضح. **لا تصحيح أو ترحيل أو نشر نُفّذ في هذه المهمة.** [FP-01…FP-05، FP-19، FP-23، FP-28؛ سجل المخاطر أدناه].

## 2. نطاق الفحص والأدلة

### 2.1 الخط الأساسي الحقيقي وليس المفترض

| البند | المشاهدة | معنى الدليل |
|---|---|---|
| المستودع المحلي | `issamweldlatifa-gif/ayrovi_beta1` | المستودع الوحيد المفحوص دلالياً في الكود |
| الفرع الحالي | `arena/073fce74-ayrovi-beta1` | لم يجر تبديل/إنشاء/إعادة تسمية فروع |
| HEAD المحلي | `10cca7a34ff01e4982772a976744d856f1ac387c` | ليس وحده تعريف محتوى العمل المفحوص |
| حالة الشجرة أول المهمة | تعديلات وحذوفات وملفات غير متتبعة سابقة | محفوظة كما هي؛ لا reset أو merge أو commit/push |
| مرجع المحتوى المقارن | `227f38de481a2f71c39b9660ad0cbec9f75e2b34` | شجرة GitHub immutable سُحبت كبيانات metadata فقط، بلا checkout |
| المطابقة | **4345 ملفاً موجوداً مطابقاً blob-by-blob؛ 9 مسارات غائبة محلياً وغائبة بالمرجع** | جميع الملفات الموجودة في inventory تطابق شجرة المرجع؛ لا اختلافات/مسارات remote خارج الجرد وفق المقارنة |
| حالة الفرع البعيد | GitHub أعاد الفرع نفسه عند `227f38de…` | اختلاف عن HEAD المحلي؛ لا نخفيه ولا نصلحه |
| ملفات الجرد | 4354 مساراً، منها 9 حذوفات سابقة | metadata/hash لا تعني قراءة دلالية لكل سطر |
| مخرجات التدقيق | `build-out/zayrovi-platform-discovery-2026-11-29/` | مسار ignored موجود في سياسة المشروع؛ لا تغييرات تطبيق |

الأدلة القابلة لإعادة الفحص: [baseline.json](evidence/baseline.json)، [prior-commit-comparison.json](evidence/prior-commit-comparison.json)، [github-branches.json](evidence/github-branches.json)، [file-inventory.csv](evidence/file-inventory.csv)، [source-index.json](evidence/source-index.json). لم تُعامل ملخصات المحادثة كبديل عن التحقق من الملفات.

### 2.2 ما فُحص وكيف

- جرد آلي لكل tracked/untracked nonignored path؛ تغطية مجمعة في [directory-coverage.csv](evidence/directory-coverage.csv). assets/binaries تحققت مساراتها وبصماتها فقط؛ لم تُضمَّن محتوياتها أو قواعد/عملاء/أسرار في الحزمة.
- مراجعة دلالية للـentrypoints/route mounts والتهيئة والخدمات الحرجة والحدود والمخططات والـadapters والتصميم ذي الصلة؛ **99 مرجع مصدر مختار** مع مسارات وأرقام أسطر وبصمات وروابط commit immutable. [Evidence index](evidence/INDEX.md).
- رسم imports ساكن: 2994 حافة مرشحة تشمل type-only؛ مستودع المسارات يعرض 639 literal route/mount candidates، وليس 639 endpoint فريداً مثبتاً أو شاملاً؛ توليد dynamic/arrays قد لا يظهر، والتعليقات قد تُلتقط. [import-edges.csv](evidence/import-edges.csv)، [route-literals.csv](evidence/route-literals.csv).
- حصر DDL نصي فقط؛ **لا اتصال بSQLite ولا introspection أو migration**. عدد التعريفات ليس عدد جداول الإنتاج، وقد يشمل legacy/rebuild/temp. [schema-declarations.csv](evidence/schema-declarations.csv).
- مراجعة GitHub metadata/CI قراءة فقط؛ لا workflow dispatch أو تغيير permissions أو أسرار أو issue/PR/commit.

### 2.3 المستودعات والفروع والبيئات غير المثبتة

عُثر على **20 مستودعاً** مرئياً للحساب؛ حُفظ default SHA وأسماء عناصر الجذر لكل المتاح منها. لم نعتبر كل حساب GitHub مشروع ZAYROVI، ولم ندقق الكود في بقية المستودعات أو ندمجه. تظهر أسماء محتملة الصلة مثل `ayrovi` و`qatafo-project` و`admin-dashboard-v1`؛ صلتها الحالية **UNVERIFIED**، لا نجزم أنها متقاعدة من الاسم. أسماء repos الأخرى محفوظة أيضاً دون حذف صامت من النطاق. [repository-scope-register.json](evidence/repository-scope-register.json).

فُهرست الفروع البعيدة لكن محتواها لم يُستبدل به الفرع الحالي؛ `main` والفروع المتوازية ليست مصادر إثبات تنفيذ للنسخة المفحوصة. الإنتاج/Render console/DNS/certificates/DB dumps/backups/WHS receiver والأجهزة ومحتوى Figma وDrive خارج حزمة التكليف لم تُفحص. الوصول إلى موفري المنتجات/AI/الدفع والشحن ليس جزءاً من الفحص؛ outbound البيئة محدود ولم يُستخدم لتجاوز ذلك. عدم التحقق لا يعني الغياب. **اكتمال المؤسسة بالكامل غير معتمد حتى يحدد المالك repositories/environments authoritative.**

### 2.4 مفردات الحالة

- **IMPLEMENTED & VERIFIED:** كود + دليل اختبار مناسب للسلوك؛ لا يُمنح لمجال كامل بناءً على syntax/CI اسمية.
- **IMPLEMENTED, NOT FULLY VERIFIED:** تنفيذ موجود، لا إثبات سلوكي شامل مناسب.
- **PARTIALLY IMPLEMENTED:** أجزاء فعلية مع أجزاء ناقصة محددة.
- **DOCUMENTED / PLANNED:** تصميم/خطة لا تنفيذ موحد مثبت؛ قد توجد primitives سابقة موضحة.
- **LEGACY / DEPRECATED:** فقط بقرينة استبدال/تقاعد، لا بعمر الملف أو status سجل منفرد.
- **NOT FOUND:** بحث محدد النطاق بلا تنفيذ مطابق؛ لا حكم على كل ممتلكات المالك.
- **UNVERIFIED:** لا يكفي الدليل/الوصول للحسم.

`active/legacy/planned` في ERP registry وصف داخلي للمنظومة لا يعادل حالة الاختبار أعلاه؛ legacy قد يعني وحدة قائمة قديمة لا أنها معطلة. [S31](evidence/source-excerpts.md#s31)

## 3. الجرد الكامل للمشروع

الجرد الدلالي التالي وحدات ومنتجات وقدرات، لا قائمة خدمات منفصلة. **المالك مسؤولية مجال مستنتجة من الكود، وليس إسناداً لموظف لم يُعرف.** جرد كل ملف مستقل في evidence/file-inventory.csv؛ كل مجموعة/أصل مفهرس أو مستثنى من قراءة المحتوى بسبب نوعه. مخلفات dependencies/build/cache/الأسرار/البيانات ignored غير مستخدمة كدليل ولا مضمنة.

| ID | Component | Type | Location | Purpose | Suggested domain owner | Status | Evidence IDs | Dependencies / limits |
|---|---|---|---|---|---|---|---|---|
| C01 | Customer mobile | application | apps/mobile/ | Expo / React Native / Expo Router; native customer journeys | Mobile | IMPLEMENTED, NOT FULLY VERIFIED | S69 S70 S94 | HTTP API; native permissions; SecureStore/session |
| C02 | Legacy customer SPA | application | client/src/customer/; client/src/shop/; client/src/features/ | React/Vite browser shopping surface; UI work paused by owner | Client | IMPLEMENTED, NOT FULLY VERIFIED | S71 S74 S77 | same backend and shared contracts |
| C03 | Public landing | web surface | web/landing/ | FR/AR static marketing and optional share pages; not full commerce app | Web | IMPLEMENTED, NOT FULLY VERIFIED | S68 S77 | build assets; optional public share API |
| C04 | Admin web / Back Office | application | client/src/admin/; src/back-office/ | Resource framework, navigation and domain admin screens | Operations | IMPLEMENTED, NOT FULLY VERIFIED | S03 S53 S67 | admin auth; ERP permissions; SQL |
| C05 | Capacitor Android shell | native shell | android/; capacitor.config.ts | Separate older Android wrapper, not the Expo app | Client | IMPLEMENTED, NOT FULLY VERIFIED | S71 S73 | built web assets; Capacitor |
| C06 | API monolith | deployable unit | src/server.ts | Express composition, middleware, database and schedulers | Platform | IMPLEMENTED, NOT FULLY VERIFIED | S01 S66 | all mounted domains; SQLite; filesystem |
| C07 | Shared contracts | library | shared/ | Pure policies, shapes, URL/media/navigation and brand contracts | Cross-domain | IMPLEMENTED, NOT FULLY VERIFIED | S51 S71 S90 | consumed by backend/mobile/web |
| C08 | Commerce lifecycle | domain | src/api/routes.ts; src/db/database.ts; src/customer/routes.ts | Cart/checkout/orders/deposit/delivery orchestration | Commerce | PARTIALLY IMPLEMENTED | S02 S04 S08 | Pricing; Identity; Inventory; AYWEBS bridge |
| C09 | Pricing / FX / Promotions | domain services | src/services/{pricing,cartQuote,promotions,fxRates}.ts | Server price rules, FX, fees, customs estimates and discounts | Commerce | PARTIALLY IMPLEMENTED | S06 S07 S85 | pricing_config; customs_categories; promo_rules |
| C10 | Price trust | security boundary | src/services/cartPriceTrust.ts; src/{zayrovix/priceQuote,aywebs/quoteToken}.ts | Signed quotes and provenance validation; duplicate issuers | Commerce | PARTIALLY IMPLEMENTED | S08 S27 S28 | secrets; source price snapshots |
| C11 | Payments and refunds | domain/adapters | src/services/paymentGateway.ts; src/customer/routes.ts | Stripe test adapter; manual proof/deposit; refund record | Commerce/Finance | PARTIALLY IMPLEMENTED | S02 S04 S05 | provider HTTP; order/payment state; private proofs |
| C12 | Finance register | domain read model | src/finance/transactionRegister.ts | Paginated attempt register; not a double-entry ledger | Finance | IMPLEMENTED, NOT FULLY VERIFIED | S48 S87 | payment_transactions; orders; admin role |
| C13 | Gift card specimens | prototype/lab | src/finance/giftCardLab.ts | Admin-only rehearsal and second approval; no spendable balance | Finance | PARTIALLY IMPLEMENTED | S49 S79 | isolated specimens; no redemption integration |
| C14 | Z Lens | product/engine | src/zayrovix/; apps/mobile/src/features/lens/ | Visual/OCR/code discovery, search, enrichment and signed offers | Discovery | PARTIALLY IMPLEMENTED | S23 S24 S25 S26 S27 | AI Core; SerpApi; OCR; scraping; caches |
| C15 | OCR / OCEREX | supporting engine | src/ocerex/; src/services/vision.ts | Image/text extraction, validation, stored extraction/event results | Extraction | IMPLEMENTED, NOT FULLY VERIFIED | S81 S39 | Tesseract; image helpers; scraper; pricing |
| C16 | AYWEBS / Shopping Direct | product/domain | src/aywebs/; apps/mobile/src/features/aywebs/ | Store WebView capture, quote/cart/order and purchase workflow | AYWEBS | PARTIALLY IMPLEMENTED | S09 S10 S11 S86 S91 | store adapters; BrightData; shared-cart bridge |
| C17 | Z Sourcing | product/domain | src/zsourcing/; apps/mobile/src/features/zsourcing/ | Nexscope 1688 keyword/image/detail; local request draft | Sourcing | PARTIALLY IMPLEMENTED | S12 S14 S15 S95 S96 | provider key; reference FX; AsyncStorage |
| C18 | Z Sourcing MCP facade | integration API | src/zsourcing/mcp.ts | JSON-RPC initialize/tools/list/tools/call; not proof of all MCP compliance | Sourcing | IMPLEMENTED, NOT FULLY VERIFIED | S13 S01 | Nexscope; same provider services; shared limiter |
| C19 | S BASE / Apify | compatibility discovery adapter | src/sbase/ | Older independent sourcing API retained; mobile SBASE paths removed | Sourcing | PARTIALLY IMPLEMENTED | S16 S17 S94 | Apify gate; per-kind budget settings; scraper |
| C20 | ZPIC | candidate core | docs/design/zpim/ | Design and precursor capabilities; no unified ProductIntel runtime located | Product Intelligence | DOCUMENTED / PLANNED | S75 S17 S26 | future connectors/raw/normalization contract |
| C21 | AI Core | shared core | src/ai-core/ | Provider-neutral contracts/routing; active Anthropic; target OpenAI registered | AI | PARTIALLY IMPLEMENTED | S18 S19 S20 S82 | provider adapters; workload circuits; lane policy |
| C22 | Assistant / CLEAN / voice | product and tool orchestration | src/assistant/; client/src/features/sonim/; apps/mobile/src/features/sonim/ | Assistant conversations/tools plus legacy speech transports | AI/Assistant | PARTIALLY IMPLEMENTED | S21 S22 S88 | AI Core; tool gateway; commerce/search; speech providers |
| C23 | AI observability | adapter | src/ai-observability/; src/ai-core/shadow.ts | Sanitized shadow/probe records, not evidence of active candidate routing | AI/Platform | IMPLEMENTED, NOT FULLY VERIFIED | S82 S18 S99 | SQLite AI audit tables; sanitized contracts |
| C24 | Analytics | cross-domain instrumentation | src/analytics/; src/zayrovix/events.ts; src/aywebs/analytics.ts | Funnel and domain events/reports; fragmented, not centralized pipeline | Analytics | PARTIALLY IMPLEMENTED | S29 S30 S33 | SQLite tables; route emitters; admin reporting |
| C25 | ZDRE / recommendations | candidate core | bounded source search; docs/design/zpim/ | Independent named engine not located; feed heuristics exist | Recommendation | NOT FOUND | S51 S50 S75 | future analytics and structured product contracts |
| C26 | Catalogue | domain | src/catalogue/ | Canonical products/categories/variants/media/attributes and local sale gate | Catalogue | IMPLEMENTED, NOT FULLY VERIFIED | S44 S43 | products; catalogue_*; stock; content links |
| C27 | Inventory | domain | src/inventory/ | Locations, stock movements, stocktakes and transactional quantities | Inventory | IMPLEMENTED, NOT FULLY VERIFIED | S42 S45 S43 | catalogue identities; savepoints; audit |
| C28 | Purchasing | domain | src/purchasing/ | Suppliers, purchase orders/approval, partial receipts into inventory | Purchasing | IMPLEMENTED, NOT FULLY VERIFIED | S40 S41 S46 | Inventory; ERP sequences/permissions; supplier data |
| C29 | CRM 360 | domain | src/crm/ | Parties, contacts, relationships, tasks, notes, issues, communications | CRM | IMPLEMENTED, NOT FULLY VERIFIED | S35 S36 | crm360_*; ERP identity/audit; links to other entities |
| C30 | Arrival ingestion | domain | src/arrival-ingestion/ | Sources/documents, extraction jobs, classification, arrival/shipment cards | Arrivals | IMPLEMENTED, NOT FULLY VERIFIED | S37 S38 S39 | CRM tables; AI Core; private documents; WHS dispatch |
| C31 | WHS outbound adapter | external integration | src/arrival-ingestion/{warehouseDispatchService,shipmentDispatchService}.ts | HTTPS dispatch with stable idempotency headers; receiver unavailable | Arrivals/External WHS | PARTIALLY IMPLEMENTED | S37 S38 | WAREHOUSE_API_URL/API_KEY; remote API |
| C32 | AYWEBS warehouse/shipping | deferred capability | src/aywebs/routes.ts | Tables/states exist but warehouse/consolidation/shipping endpoints reject 501 | AYWEBS | DOCUMENTED / PLANNED | S10 S11 | future approved operations workflow |
| C33 | Carrier tracking | external adapter | src/shipping/ | Guarded DHL status lookup; not booking/label/customs clearance | Shipping | PARTIALLY IMPLEMENTED | S47 | stored tracking id; activation approval; API key; MFA/scope |
| C34 | ERP foundation | shared operations core | src/erp-core/ | Module registry, identity/org, permissions, sequences, audit, notifications/events | ERP/Platform | IMPLEMENTED, NOT FULLY VERIFIED | S31 S32 S33 S34 S89 | shared SQL; legacy admin roles |
| C35 | CMS / magazine | content domain | src/magazine/; src/admin/routes.ts | Editorial publishing, magazine agent, hero/story/news/reels and media | Content | IMPLEMENTED, NOT FULLY VERIFIED | S03 S50 S52 | Catalogue; AI Core; asset storage; admin rights |
| C36 | Social commerce | content-to-commerce domain | src/social-commerce/; src/magazine/; shared/socialCommerce.ts | Shoppable feed, interactions, follows/preferences and cart admission | Social/Content | PARTIALLY IMPLEMENTED | S50 S51 S90 | published content; account identity; catalogue; cart |
| C37 | Merchant/Ads full platform | candidate capability | publication sponsor fields; discovery source metadata | Sponsor metadata and publishers are not merchant onboarding/ads billing | Merchant/Marketing | PARTIALLY IMPLEMENTED | S50 S31 | full merchant ownership/payout system unverified |
| C38 | Customer identity | platform capability | src/customer/ | Account/password/OAuth/OTP, browser and native sessions, recovery | Identity | IMPLEMENTED, NOT FULLY VERIFIED | S54 S04 S63 | mail/SMS/social identity providers; SQLite |
| C39 | Admin identity/security | platform capability | src/admin/ | Password sessions, permissions and MFA-related guards | Identity/Operations | IMPLEMENTED, NOT FULLY VERIFIED | S55 S34 S47 | admin_users/sessions; ERP employee/role bridges |
| C40 | Private documents/storage | platform capability | src/documents/; src/erp-core/storage.ts | Private file root containment, route-owned authorization and download audit | Platform | IMPLEMENTED, NOT FULLY VERIFIED | S58 S59 S01 | local persistent filesystem; database paths |
| C41 | Media/image processing | platform capability | src/services/image*; src/services/diskCache.ts | Bounded image scheduler, composition/isolation/cache; process-local coordination | Media | IMPLEMENTED, NOT FULLY VERIFIED | S60 S01 | sharp; filesystem; optional Photoroom |
| C42 | Notifications | platform capability | src/services/{pushDispatch,push,mailer,orderNotification}.ts; src/customer/accountMail.ts | Durable mail jobs and notification polling; delivery semantics differ | Platform | PARTIALLY IMPLEMENTED | S62 S63 S01 | FCM/mail adapters; stored notifications and devices |
| C43 | Monitoring/health | platform capability | src/services/opsMetrics.ts; src/server.ts | Process metrics, hourly SQL history, health/readiness and protected scrape | Operations | IMPLEMENTED, NOT FULLY VERIFIED | S61 S01 | host resources; token; SQL; external alert sink unverified |
| C44 | Backup/recovery | operations scripts | scripts/{backup-sqlite,verify-sqlite-backup}.mjs | SQLite backup/check and optional S3 upload; restore drill script | Operations | PARTIALLY IMPLEMENTED | S64 S65 S66 | persistent disk; optional external backup credentials |
| C45 | Platform Services | candidate umbrella | src/{customer,admin,erp-core,services,documents}/ | Real shared capabilities distributed across modules, not one complete product | Platform | PARTIALLY IMPLEMENTED | S01 S54 S58 S60 S61 | SQLite/files/process state; independent service contracts not universal |
| C46 | Loyalty | UI demo | apps/mobile/src/features/loyalty/ | Preview points/missions; no account rewards posting | Customer experience | DOCUMENTED / PLANNED | S78 | local demo state, no authoritative reward ledger found |
| C47 | Returns | partial user journey | apps/mobile/src/features/returns/ | Reads delivered orders and opens support; not full RMA processing | Commerce/Support | PARTIALLY IMPLEMENTED | S80 S02 | account orders; support; manual refund recording |
| C48 | Team connections | supporting domain | src/connections/ | Team requests and membership management | Operations | IMPLEMENTED, NOT FULLY VERIFIED | S83 | admin/ERP permission and team schema |
| C49 | CI/test tooling | engineering | tests/; verify/; .github/workflows/; apps/mobile/tests/ | Root/mobile/unit/UI/security/native and probe workflows | Engineering | PARTIALLY IMPLEMENTED | S72 S73 | GitHub runners; no local dependency install performed |
| C50 | Infrastructure declaration | configuration | render.yaml; web/runtime/ | Single Render Node service/persistent disk; separate web runtimes available | Operations | IMPLEMENTED, NOT FULLY VERIFIED | S66 S67 S77 | actual provider setup/routing/deployment not inspected |
| C51 | Accounting / automation | planned modules | src/erp-core/modules.ts | Accounting and generic automation declared planned; not full ledger/workflow runtime | Finance/Operations | DOCUMENTED / PLANNED | S31 | future approved domain design |
| C52 | Shared merchant acquisition / scraper | supporting engine | src/scraper/ | Shared SmartLinkScraper/parser/safe URL/BrightData transport; store-specific AYWEBS adapters consume it | Acquisition/Discovery | IMPLEMENTED, NOT FULLY VERIFIED | S86 S97 S98 | provider key gates; shared helper usage is current code, not proof of exclusive ownership by AYWEBS |


## 4. سجل الأنظمة المركزية

الستة مرشحون للتحقق، لا معمارية مفروضة. أضيفت مجالات مركزية فعلية خارجهم. يشير Components إلى جرد القسم السابق ويحمل مراجع الأدلة والاعتماديات.

| ID | System | Components | Status | Actual responsibility | Current data ownership | Missing / unverified |
|---|---|---|---|---|---|---|
| CORE01 | Commerce Core | C08 C09 C10 C11 | PARTIALLY IMPLEMENTED | cart → pricing → checkout → deposit/orders | cart_items/orders/order_items/payments/transactions/proofs/refunds | unified lifecycle; stale callback guards; split fulfillment; settlement/recovery |
| CORE02 | ZPIC | C20 | DOCUMENTED / PLANNED | planned product-intelligence contract; precursor modules remain in their own systems | no independent unified ZPIC store located; discovery registry is existing shared SQL | ProductIntel/raw/provenance/connectors pipeline and consuming contract |
| CORE03 | Analytics | C24 | PARTIALLY IMPLEMENTED | funnel and per-domain event/report collection | funnel_events/zayrovix_events/aywebs_events/hero_events etc. | paid/fulfilled/refund funnel; unified semantics, retention and durable delivery |
| CORE04 | AI Core | C21 C23 | PARTIALLY IMPLEMENTED | provider-neutral responses/policy/readiness/lanes | AI audit/shadow records; business state remains domain-owned | candidate realtime intentionally inactive; routing evaluation/approved canary |
| CORE05 | ZDRE | C25 | NOT FOUND | no named independent runtime found; editorial/feed ordering exists | preferences/social events are inputs, not proof of recommendation models | ranking contract, evaluated recommendations and honest Best Sellers sales basis |
| CORE06 | Platform Services | C38 C39 C40 C41 C42 C43 C44 | PARTIALLY IMPLEMENTED | identity/storage/media/notifications/config/monitoring/backup | distributed customer/admin/ERP tables + filesystem | common operational contracts; real recovery/alerting evidence; multi-instance boundaries |
| CORE07 | ERP / Operations foundation | C34 C04 | IMPLEMENTED, NOT FULLY VERIFIED | module/identity/permissions/sequences/audit/events + admin resource framework | erp_* and audit_logs | persistent event delivery/replay is not provided by in-process bus |
| CORE08 | Catalogue + Inventory + Purchasing | C26 C27 C28 | IMPLEMENTED, NOT FULLY VERIFIED | canonical product identities; stock; approved purchase/receipt flow | products/catalogue_*/inventory_*/purchase_orders/goods_receipts | complete commerce/WHS reconciliation and scale characterization unverified |
| CORE09 | CRM 360 | C29 | IMPLEMENTED, NOT FULLY VERIFIED | relationship management distinct from arrival ingestion | crm360_* | authoritative links to account/contact/supplier identities need policy |
| CORE10 | Arrival ingestion and WHS adapters | C30 C31 | PARTIALLY IMPLEMENTED | document extraction/classification/arrival and shipment dispatch | crm_arrival*/crm_extracted_products/crm_shipment* | remote WHS implementation/reception/ack integration unverified |
| CORE11 | Content / Social commerce | C35 C36 | PARTIALLY IMPLEMENTED | published content, feed, interaction, shoppable mapping | publications/reels/stories/content_products/social_* | not proof of live streaming, full merchant platform, ads attribution/billing |
| CORE12 | AYWEBS | C16 C32 | PARTIALLY IMPLEMENTED | independent store capture/quote/cart/order orchestration | ayweb_* | warehouse/consolidation/shipping 501; order link orchestration incomplete |
| CORE13 | Discovery products | C14 C15 C17 C19 | PARTIALLY IMPLEMENTED | Lens/OCEREX/SBASE/Z Sourcing independent data paths | Lens caches/history; OCEREX results; Z Sourcing local drafts | do not collapse engines into ZPIC; server sourcing request workflow missing |


## 5. المنتجات والتجارب والمجالات التشغيلية

### 5.1 العميل والاكتشاف

الموبايل هو النطاق الحالي لتطوير واجهة العميل حسب AGENTS؛ الموقع التجاري القديم محفوظ والتعريف الجديد مستقل في build/runtime. وجود Expo Web/Capacitor/React لا يعني أن كلها منشورة أو أن أصل API الافتراضي نشط حالياً. الموبايل يمرر نسخة client ويعتمد إعداد API origin وقت البناء؛ لا فحص DNS أو مزعم اتصال فعلي. [S69](evidence/source-excerpts.md#s69) [S70](evidence/source-excerpts.md#s70) [S74](evidence/source-excerpts.md#s74) [S77](evidence/source-excerpts.md#s77)

Lens ينسق recognition مع OCR/code/AI والبحث البصري والكاش والـdeadlines؛ النتائج enrich/variant/source/price trust ليست كلها product master موحداً. SBASE القديم يحتفظ API مستقل وflag/budget؛ Z Sourcing الجديد عبر Nexscope ليس مجرد rename إلى ZPIC. `translation.ts` يمرر البحث بلا AI translation وفق التعليق والعقد الحالي، وFX مرجعي ليس checkout landed price موحداً. لا شراء فعلي عبر الواجهة أو المورد أُثبت. [S16](evidence/source-excerpts.md#s16) [S17](evidence/source-excerpts.md#s17) [S23](evidence/source-excerpts.md#s23) [S24](evidence/source-excerpts.md#s24) [S25](evidence/source-excerpts.md#s25) [S26](evidence/source-excerpts.md#s26) [S95](evidence/source-excerpts.md#s95) [S96](evidence/source-excerpts.md#s96)

**ملكية الاكتساب الحالية:** `src/scraper/brightData.ts` و`SmartLinkScraper` helpers مشتركة؛ AYWEBS adapters تستهلكها. التوصية باستقلال engine/provider semantics ليست ادعاء أن transport BrightData داخل مجلد AYWEBS أو حصري لها الآن. [S86](evidence/source-excerpts.md#s86) [S97](evidence/source-excerpts.md#s97) [S98](evidence/source-excerpts.md#s98)

### 5.2 رحلة التجارة الفعلية وحدودها

من cart/session/account وsigned quote/catalogue إلى server trust ثم `createOrderFromCart`: تُقرأ الأصناف قبل transaction، وبعدها يعاد احتساب أسعار السطور وتُحفظ snapshots، يُربط contact بهاتف التوصيل، يُنشأ الطلب AWAITING_DEPOSIT ويُحجز stock المحلي وتُنشأ بيانات الطلب/الدفع/التوصيل/التاريخ وتُفرّغ السلة. العربون نسبة من الإجمالي بما فيه التوصيل في التنفيذ المفحوص. paid-deposit confirmation يضع CONFIRMED/PAID ولا يثبت سداد بقية السعر. [S02](evidence/source-excerpts.md#s02) [S06](evidence/source-excerpts.md#s06) [S07](evidence/source-excerpts.md#s07) [S08](evidence/source-excerpts.md#s08) [S43](evidence/source-excerpts.md#s43)

AYWEBS يحافظ على store capture/variants/quote/cart/orders/payment نموذجاً مستقلاً مع bridge وروابط سلة؛ دالة order linker موجودة ولا نساوي وجودها بتشغيل orchestration موحد. mixed-cart test المفحوص يحتوي سياق catalogue/Lens/raw source؛ لا نعتبره وحده اختبار AYWEBS أو تحققاً من التكامل المالي. [S09](evidence/source-excerpts.md#s09) [S10](evidence/source-excerpts.md#s10) [S84](evidence/source-excerpts.md#s84)

### 5.3 التشغيل والشراء والمخزون والشحن

Catalogue canonical attributes/variants مع localSale admission؛ Inventory يملك stock update/movement/savepoint؛ Purchasing يربط supplier/PO approval/partial receipts بالمخزون. CRM 360 مستقل بالمسميات والجداول `crm360_*` عن arrivals `crm_*`. استيعاب الوصول يضم source extraction/classification وdispatch cards/shipment إلى WHS؛ لا يدعي المرسل أن البضاعة استُلمت. DHL lookup ليس شركة fulfillment ولا label booking أو customs clearance. [S35](evidence/source-excerpts.md#s35) [S37](evidence/source-excerpts.md#s37) [S38](evidence/source-excerpts.md#s38) [S39](evidence/source-excerpts.md#s39) [S40](evidence/source-excerpts.md#s40) [S41](evidence/source-excerpts.md#s41) [S42](evidence/source-excerpts.md#s42) [S43](evidence/source-excerpts.md#s43) [S44](evidence/source-excerpts.md#s44) [S47](evidence/source-excerpts.md#s47)

### 5.4 المحتوى والاجتماعي والتاجر

CMS/مجلة/أخبار/stories/reels/publishers والربط بمنتجات والتفاعلات/follows/preferences موجودة. feed bounded/paginated وله ترتيب تحريري/تنويع؛ لا يثبت ذلك ZDRE أو توصيات شخصية مدربة. sponsor fields أو discovery source merchant ليست دليلاً على merchant onboarding/KYB أو ads auction/attribution/billing/payout. لم يُحدد تنفيذ broadcasting live متكامل بالنطاق المفحوص؛ voice realtime وLens Live Stock ليسا live streaming marketplace. هذه **فجوات/مجهولات محدودة بالنطاق** وليست إعلان غياب كل احتمال. [S31](evidence/source-excerpts.md#s31) [S50](evidence/source-excerpts.md#s50) [S51](evidence/source-excerpts.md#s51) [S52](evidence/source-excerpts.md#s52)

### 5.5 المالية وما بعد البيع والمعاينات

Finance transaction register يقرأ محاولات الدفع بallowlist وpagination ولا يثبت دفتر محاسبة. refund داخل DB سجل يدوي بسقف محصل ناقص مسجل، لا تحويل provider؛ accounting في سجل ERP planned. Gift specimens مختبر منفصل بموافقة ثانية، loyalty demo points، وreturns contact-assisted بعد قراءة orders؛ لا اعتماد مالي/تشغيلي لهذه الـpreviews كشحنات أو محفظة أو RMA. [S02](evidence/source-excerpts.md#s02) [S31](evidence/source-excerpts.md#s31) [S48](evidence/source-excerpts.md#s48) [S49](evidence/source-excerpts.md#s49) [S78](evidence/source-excerpts.md#s78) [S79](evidence/source-excerpts.md#s79) [S80](evidence/source-excerpts.md#s80) [S87](evidence/source-excerpts.md#s87)

## 6. مصفوفة الأنظمة والقدرات

التصنيف لا يرفع أي مجال كاملاً إلى IMPLEMENTED & VERIFIED بناءً على مجرد وجود الكود. أسماء الاختبارات مفهرسة في evidence/test-register.csv؛ حالات runtime محدودة صراحة في القسم 11. لا استعمال لعدد الملفات كعدد حالات اختبار ناجحة.

| ID | Capability | Responsible system | Status | Tests | Test evidence (filename candidates, not verified coverage) | Partial / missing work | Evidence IDs | Confidence |
|---|---|---|---|---|---|---|---|---|
| CAP-01 | Customer mobile | Mobile | IMPLEMENTED, NOT FULLY VERIFIED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | HTTP API; native permissions; SecureStore/session | S69 S70 S94 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-02 | Legacy customer SPA | Client | IMPLEMENTED, NOT FULLY VERIFIED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | same backend and shared contracts | S71 S74 S77 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-03 | Public landing | Web | IMPLEMENTED, NOT FULLY VERIFIED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | build assets; optional public share API | S68 S77 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-04 | Admin web / Back Office | Operations | IMPLEMENTED, NOT FULLY VERIFIED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | admin auth; ERP permissions; SQL | S03 S53 S67 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-05 | Capacitor Android shell | Client | IMPLEMENTED, NOT FULLY VERIFIED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | built web assets; Capacitor | S71 S73 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-06 | API monolith | Platform | IMPLEMENTED, NOT FULLY VERIFIED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | all mounted domains; SQLite; filesystem | S01 S66 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-07 | Shared contracts | Cross-domain | IMPLEMENTED, NOT FULLY VERIFIED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | consumed by backend/mobile/web | S51 S71 S90 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-08 | Commerce lifecycle | Commerce | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | apps/mobile/tests/checkout.test.ts; apps/mobile/tests/ui/checkoutDelivery.ui.test.tsx; tests/checkout-flow-responsive.test.tsx | Pricing; Identity; Inventory; AYWEBS bridge | S02 S04 S08 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-09 | Pricing / FX / Promotions | Commerce | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | apps/mobile/tests/pricing.test.ts; tests/pricing-config-repair.test.ts; tests/pricing.test.ts | pricing_config; customs_categories; promo_rules | S06 S07 S85 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-10 | Price trust | Commerce | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | tests/quote-security.test.ts | secrets; source price snapshots | S08 S27 S28 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-11 | Payments and refunds | Commerce/Finance | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | tests/stripe-diagnostics.test.ts; tests/stripe-gateway.test.ts; tests/stripe-webhook-signature.test.ts | provider HTTP; order/payment state; private proofs | S02 S04 S05 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-12 | Finance register | Finance | IMPLEMENTED, NOT FULLY VERIFIED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | payment_transactions; orders; admin role | S48 S87 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-13 | Gift card specimens | Finance | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | apps/mobile/tests/gift-card-preview.test.ts; apps/mobile/tests/ui/giftCards.ui.test.tsx; tests/finance-gift-card-lab.test.ts | isolated specimens; no redemption integration | S49 S79 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-14 | Z Lens | Discovery | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | apps/mobile/tests/lens-abort.test.ts; apps/mobile/tests/lens-api.test.ts; apps/mobile/tests/lens-camera-contract.test.ts | AI Core; SerpApi; OCR; scraping; caches | S23 S24 S25 S26 S27 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-15 | OCR / OCEREX | Extraction | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | apps/mobile/tests/ocerex-api.test.ts; apps/mobile/tests/ocerex-events.test.ts; apps/mobile/tests/ocerex-flow.test.ts | Tesseract; image helpers; scraper; pricing | S81 S39 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-16 | AYWEBS / Shopping Direct | AYWEBS | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | apps/mobile/tests/aywebs-add-error-2026-10-25.test.ts; apps/mobile/tests/aywebs-add-to-cart-budget-2026-10-20.test.ts; apps/mobile/tests/aywebs-add-to-cart-flow-2026-10-20.test.ts | store adapters; BrightData; shared-cart bridge | S09 S10 S11 S86 S91 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-17 | Z Sourcing | Sourcing | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | apps/mobile/tests/ui/zsourcing.ui.test.tsx; tests/zsourcing.test.ts | provider key; reference FX; AsyncStorage | S12 S14 S15 S95 S96 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-18 | Z Sourcing MCP facade | Sourcing | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | apps/mobile/tests/ui/zsourcing.ui.test.tsx; tests/zsourcing.test.ts | Nexscope; same provider services; shared limiter | S13 S01 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-19 | S BASE / Apify | Sourcing | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | tests/sbase-apify-flag.test.ts; tests/sbase-budget.test.ts; tests/sbase.test.ts | Apify gate; per-kind budget settings; scraper | S16 S17 S94 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-20 | ZPIC | Product Intelligence | DOCUMENTED / PLANNED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | future connectors/raw/normalization contract | S75 S17 S26 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-21 | AI Core | AI | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | tests/ai-core.test.ts | provider adapters; workload circuits; lane policy | S18 S19 S20 S82 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-22 | Assistant / CLEAN / voice | AI/Assistant | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | tests/assistant-tool-security.test.ts | AI Core; tool gateway; commerce/search; speech providers | S21 S22 S88 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-23 | AI observability | AI/Platform | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | tests/ai-shadow-readiness.test.ts | SQLite AI audit tables; sanitized contracts | S82 S18 S99 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-24 | Analytics | Analytics | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | tests/funnel-analytics.test.ts | SQLite tables; route emitters; admin reporting | S29 S30 S33 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-25 | ZDRE / recommendations | Recommendation | NOT FOUND | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | future analytics and structured product contracts | S51 S50 S75 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-26 | Catalogue | Catalogue | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | tests/aywebs-catalogue-precise-rejection-2026-10-25.test.ts; tests/aywebs-catalogue-wave.test.ts; tests/catalogue-foundation.test.ts | products; catalogue_*; stock; content links | S44 S43 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-27 | Inventory | Inventory | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | tests/inventory-foundation.test.ts | catalogue identities; savepoints; audit | S42 S45 S43 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-28 | Purchasing | Purchasing | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | tests/purchasing-foundation.test.ts | Inventory; ERP sequences/permissions; supplier data | S40 S41 S46 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-29 | CRM 360 | CRM | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | tests/crm-foundation.test.ts | crm360_*; ERP identity/audit; links to other entities | S35 S36 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-30 | Arrival ingestion | Arrivals | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | tests/arrival-ai-compatibility.test.ts; tests/arrival-category-classification.test.ts; tests/arrival-ingestion.test.ts | CRM tables; AI Core; private documents; WHS dispatch | S37 S38 S39 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-31 | WHS outbound adapter | Arrivals/External WHS | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | tests/arrival-warehouse-dispatch.test.ts | WAREHOUSE_API_URL/API_KEY; remote API | S37 S38 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-32 | AYWEBS warehouse/shipping | AYWEBS | DOCUMENTED / PLANNED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | future approved operations workflow | S10 S11 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-33 | Carrier tracking | Shipping | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | tests/dhl-tracking.test.ts | stored tracking id; activation approval; API key; MFA/scope | S47 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-34 | ERP foundation | ERP/Platform | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | tests/erp-core-foundation.test.ts | shared SQL; legacy admin roles | S31 S32 S33 S34 S89 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-35 | CMS / magazine | Content | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | tests/magazine-agent.test.ts | Catalogue; AI Core; asset storage; admin rights | S03 S50 S52 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-36 | Social commerce | Social/Content | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | apps/mobile/tests/social-commerce-cache.test.ts; tests/social-commerce-cart.test.ts; tests/social-commerce-feed.test.ts | published content; account identity; catalogue; cart | S50 S51 S90 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-37 | Merchant/Ads full platform | Merchant/Marketing | PARTIALLY IMPLEMENTED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | full merchant ownership/payout system unverified | S50 S31 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-38 | Customer identity | Identity | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | tests/adversarial-customer-isolation.test.ts; tests/arrival-inline-customer-ui.test.tsx; tests/crm-customer-integration.test.ts | mail/SMS/social identity providers; SQLite | S54 S04 S63 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-39 | Admin identity/security | Identity/Operations | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | tests/admin-bootstrap-security.test.ts; tests/admin-console-upgrade.test.tsx; tests/admin-desk.test.ts | admin_users/sessions; ERP employee/role bridges | S55 S34 S47 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-40 | Private documents/storage | Platform | IMPLEMENTED, NOT FULLY VERIFIED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | local persistent filesystem; database paths | S58 S59 S01 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-41 | Media/image processing | Media | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | apps/mobile/tests/aywebs-variant-image-2026-10-26.test.ts; tests/assistant-image-preparation.test.ts; tests/aywebs-optional-image.test.ts | sharp; filesystem; optional Photoroom | S60 S01 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-42 | Notifications | Platform | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | tests/push.test.ts | FCM/mail adapters; stored notifications and devices | S62 S63 S01 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-43 | Monitoring/health | Operations | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | tests/ops-metrics-2026-11-12.test.ts | host resources; token; SQL; external alert sink unverified | S61 S01 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-44 | Backup/recovery | Operations | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | tests/sqlite-backup-restore.test.ts | persistent disk; optional external backup credentials | S64 S65 S66 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-45 | Platform Services | Platform | PARTIALLY IMPLEMENTED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | SQLite/files/process state; independent service contracts not universal | S01 S54 S58 S60 S61 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-46 | Loyalty | Customer experience | DOCUMENTED / PLANNED | Test Exists but Not Verified | apps/mobile/tests/loyalty-demo.test.ts; apps/mobile/tests/ui/loyalty.ui.test.tsx | local demo state, no authoritative reward ledger found | S78 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-47 | Returns | Commerce/Support | PARTIALLY IMPLEMENTED | Test Exists but Not Verified | apps/mobile/tests/ui/returns.ui.test.tsx | account orders; support; manual refund recording | S80 S02 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-48 | Team connections | Operations | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | tests/team-connections.test.ts | admin/ERP permission and team schema | S83 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-49 | CI/test tooling | Engineering | PARTIALLY IMPLEMENTED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | GitHub runners; no local dependency install performed | S72 S73 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-50 | Infrastructure declaration | Operations | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | apps/mobile/tests/aywebs-add-error-2026-10-25.test.ts; apps/mobile/tests/aywebs-add-to-cart-budget-2026-10-20.test.ts; apps/mobile/tests/aywebs-add-to-cart-flow-2026-10-20.test.ts | actual provider setup/routing/deployment not inspected | S66 S67 S77 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-51 | Accounting / automation | Finance/Operations | DOCUMENTED / PLANNED | Not Tested — no scenario coverage established; do not infer global absence | evidence/test-register.csv; not sufficient to claim a system behavior test | future approved domain design | S31 | high for cited code structure; medium for capability boundary; runtime unverified |
| CAP-52 | Shared merchant acquisition / scraper | Acquisition/Discovery | IMPLEMENTED, NOT FULLY VERIFIED | Test Exists but Not Verified | tests/scraper-extended-fields.test.ts; tests/scraper-money-integrity.test.ts; tests/scraper-probe-race.test.ts | provider key gates; shared helper usage is current code, not proof of exclusive ownership by AYWEBS | S86 S97 S98 | high for cited code structure; medium for capability boundary; runtime unverified |


## 7. المخطط المعماري

### 7.1 المنظومة الحالية

![Current ecosystem](diagrams/01-current-ecosystem.png)

[SVG قابل للتكبير](diagrams/01-current-ecosystem.svg). الأسهم الرئيسية تشير لاستدعاءات/اعتماديات كود مثبتة، لا تكامل إنتاجي مختبر. البنية ليست قائمة خدمات مستقلة؛ مجالات التطبيق داخل process API تشترك SQL/helpers. المستطيل الخارجي للمزوّد **تنفيذ adapter موجود، فعالية الإنتاج UNVERIFIED**. [S01](evidence/source-excerpts.md#s01) [S03](evidence/source-excerpts.md#s03) [S09](evidence/source-excerpts.md#s09) [S18](evidence/source-excerpts.md#s18) [S37](evidence/source-excerpts.md#s37) [S38](evidence/source-excerpts.md#s38) [S66](evidence/source-excerpts.md#s66)

### 7.2 ملكية البيانات والتدفق

![Data ownership and flow](diagrams/02-data-and-events.png)

[SVG](diagrams/02-data-and-events.svg). shared SQLite تعني مشاركة مخزن لا ملكية الجميع لكل entity. AYWEBS له order/payment namespace مستقل، وCRM parties ≠ legacy customer ≠ auth account، وlocal sourcing draft ليس استلام خادمي. ERP bus يمكنه إشعار callbacks بعد محاولة التسجيل، ليس outbox مع ack/replay. [S02](evidence/source-excerpts.md#s02) [S09](evidence/source-excerpts.md#s09) [S10](evidence/source-excerpts.md#s10) [S15](evidence/source-excerpts.md#s15) [S33](evidence/source-excerpts.md#s33) [S35](evidence/source-excerpts.md#s35) [S54](evidence/source-excerpts.md#s54)

### 7.3 البناء والنشر والعمليات

![Deployment view](diagrams/03-deployment.png)

[SVG](diagrams/03-deployment.svg). `render.yaml` إعلان Node service واحد starter/Frankfurt/disk 1GB، لا قراءة لوضع الاشتراك أو السعة أو region الفعلية في الإنتاج. website/admin runtimes موجودة وقابلة للبناء لكن cutover مستقل غير مُثبت؛ jobs/backups/FX/price-watch/push تنطلق من server process. وصف متعدد instances يحتاج قراراً وقياساً وتنسيقاً، لا تعديل config تلقائي. [S01](evidence/source-excerpts.md#s01) [S60](evidence/source-excerpts.md#s60) [S66](evidence/source-excerpts.md#s66) [S67](evidence/source-excerpts.md#s67) [S77](evidence/source-excerpts.md#s77)

### 7.4 الاقتران والدورات

ملفات hotspot: `src/db/database.ts` 4319 سطراً، `src/admin/routes.ts` 2916، `src/customer/routes.ts` 2011، `src/server.ts` 851. استخراج imports يشير إلى مكوّنين strongly-connected candidates: مجموعة backend 38 ملفاً تقريباً حول database/bootstrap/auth/domain helpers، وزوج shared AYWEBS catalogue/stores. **يشمل type-only imports، لذلك لا يثبت دورة runtime أو عطل تهيئة.** الهدف containment تدريجي واختبار الحدود، لا نقل الملفات أو تفكيك الخدمات الآن. [import-cycle-candidates.json](evidence/import-cycle-candidates.json)، [import-edges.csv](evidence/import-edges.csv). [S74](evidence/source-excerpts.md#s74) [S93](evidence/source-excerpts.md#s93)

## 8. سجل الاعتماديات والتكاملات

كل صف يحدد مصدر الدليل وحدود البرهان. **Integrated statically** يعني وجود caller/adapter/contract، لا proof من production. لم نجر مكالمات للمزوّدين أو HTTP محلية للخادم. أمثلة العقود الساكنة في [API-CONTRACTS.md](evidence/API-CONTRACTS.md).

| ID | Source | Destination | Interface | Direction | Contract / guards | Evidence IDs | Criticality | Risk / verification limit |
|---|---|---|---|---|---|---|---|---|
| INT01 | Mobile / legacy SPA | Commerce | HTTP /api/cart*, /api/checkout; customer account APIs | client → API | JSON + account/session/quote ownership; signed trust gates | S01 S02 S04 S08 | critical | not HTTP-tested; checkout response recovery/idempotency not established |
| INT02 | AYWEBS mobile/shared cart | Commerce cart | bridge + ayweb_cart_zayrovi_links | AYWEBS → shared cart; quantity/removal sync | durable cart mapping; separate AYWEBs order model still exists | S09 S10 S91 | critical | cart integration ≠ unified master/suborder or payment lifecycle |
| INT03 | Z Lens | Commerce | quote token + cart admission | Lens → cart | signed offer/product/variant/source values; server trust check | S08 S27 | critical | duplicate quote issuers; product-intelligence ownership not unified |
| INT04 | Z Sourcing | Nexscope | POST provider keyword/image/detail HTTPS | Sourcing → external | provider-neutral service interface; key/config/timeouts/error normalization | S12 S14 | high | paid external calls not performed; raw/provider data exposed in REST response |
| INT05 | Z Sourcing MCP client | Z Sourcing services | POST /api/zsourcing/mcp JSON-RPC 2.0 | client → sourcing → Nexscope | initialize/tools/list/tools/call; three read tools | S13 S01 | high | rate-limited public facade; no proof CLEAN actually invokes it; full MCP compliance not verified |
| INT06 | Z Sourcing local draft | Operations | AsyncStorage only | device → local storage | DRAFT/PENDING_REVIEW request object | S15 | critical | no server acknowledgement; local status not a received purchase request |
| INT07 | S BASE | Apify | HTTPS adapters with optional persisted budget guard | SBASE → provider | legacy independent data path; flag can disable it | S16 S17 | high | guard is per-kind counter, not summed daily ceiling; absent cap disables guard |
| INT08 | Z Lens | SerpApi + AI Core + OCR | image upload/search + adapter calls + local extraction | Lens → providers/helpers | bounded cached recognition, deadlines and image signals | S23 S24 S25 | high | provider uptime/quality/real cost and device pipeline unverified |
| INT09 | AYWEBS | stores / BrightData | WebView capture + server adapters + HTTP provider | AYWEBS → own adapters/providers | merchant-specific capture and observed variants; configured gates | S09 S86 | high | no live merchant session or purchase; preserve independent provider ownership |
| INT10 | Assistant/Lens/Magazine/Arrival AI | AI Core responses | in-process provider-neutral adapter | workload → AI Core → Anthropic | active routing; candidate OpenAI not automatically promoted | S18 S22 S23 S39 | high | provider credentials/readiness not checked; legacy voice separate |
| INT11 | Assistant | business domain tools | server-owned Tool Gateway | assistant → gateway → domain | effect/approval/idempotency/lane policy and audit tables | S21 S88 | critical | tool security inspected statically; no injection/exfiltration exploit asserted |
| INT12 | Payments | Stripe test adapter | checkout initiation + verify + signed webhook | API ↔ provider | amount/currency/order/transaction reread; manual proof separate | S04 S05 | critical | 1:1 currency numeric conversion is test-only; webhook ack/retry gaps |
| INT13 | Arrival CRM | external WHS | POST /api/v1/integrations/arrivals/customer-cards and /shipments | CRM → WHS | x-api-key + stable Idempotency-Key + persisted dispatch status/attempts | S37 S38 | high | receiver repo/config and actual idempotent acknowledgement unverified |
| INT14 | Purchasing receipts | Inventory | in-process stock savepoint/API | receipt → stock | approved PO, line remaining quantity and stock update/audit | S40 S42 | critical | not executed against SQLite under this order |
| INT15 | Catalogue/social selection | Commerce / Inventory | catalogue admission/reserve/release | content → product → cart → order → stock | authoritative active product/variant stock rechecks | S43 S90 | critical | unknown-stock policies differ by source; unpaid expiry not established |
| INT16 | Domain audit | ERP event consumers | shared SQL erp_events + process-local callbacks | writer → event store/handlers | best effort event insert and callbacks; no replay/ack mechanism here | S33 S89 | high | not a durable outbox; delivery can be lost while business write succeeds |
| INT17 | Checkout | Analytics | route middleware + SQL event recorder | commerce → funnel | four declared steps; visitor keyed hash | S29 S01 | medium | no paid step; fragmented event semantics and lifecycle coverage |
| INT18 | Notifications | FCM / mail providers | polling SQL notifications / durable mail jobs | jobs → external | batch/recipient checks; sent/failed delivery records | S62 S63 | high | not a universal queue; multi-worker exactly-once not proved |
| INT19 | Admin shipping | DHL | guarded status lookup | authorized admin → carrier | stored tracking number; approval/key/MFA/scope and rate/cooldown guards | S47 | medium | tracking only; no booking/labels/clearance proven |
| INT20 | Runtime ops | Prometheus-compatible consumer | GET /api/ops/metrics + admin snapshot | monitor → runtime | 404 unless token length + timing safe bearer check | S01 S61 | medium | external scrape/alerts/dashboards and alert response unverified |
| INT21 | SQLite backups | optional S3-compatible destination | backup API + signed HTTPS PUT | script → filesystem → external store | quick/FK check; retention; external upload optional | S64 S65 S66 | critical | no backup artifacts or successful restore observed; uploads outside restore drill |
| INT22 | Web landing/share pages | public API | GET /api/public/share/:kind/:id | web runtime → API | 3.5s timeout, optional feature gate and sanitized rendered metadata | S67 S77 | medium | separate web runtime deployment/cutover not evidenced by render.yaml |
| INT23 | ZPIC/Analytics/ZDRE future | product/discovery consumers | planned contracts only | PROPOSED | no unified runtime ProductIntel integration located | S75 | future | do not render this edge as implemented |


## 9. خريطة ملكية البيانات

`schema-declarations.csv` حصر نصي لا قياس live schema، و`source-excerpts.md` يضم DDL مختاراً غير منفذ. الجداول الديناميكية/الترقيات القديمة تعني أن counts النصية ليست authoritative runtime count. لم نفتح أي قاعدة أو نقرأ records أو dumps. مفاتيح FK/CHECK/UNIQUE وtransactions/savepoints تشكل ضوابط فعلية بالكود، لا بديل عن preservation/reopen/rollback tests عند الإذن. [S02](evidence/source-excerpts.md#s02) [S35](evidence/source-excerpts.md#s35) [S40](evidence/source-excerpts.md#s40) [S42](evidence/source-excerpts.md#s42) [S44](evidence/source-excerpts.md#s44) [S45](evidence/source-excerpts.md#s45) [S46](evidence/source-excerpts.md#s46) [S92](evidence/source-excerpts.md#s92)

| Data domain | Current storage | Authoritative owner (code/domain, not named person) | Writers | Readers | Consistency / boundary risks | Evidence IDs |
|---|---|---|---|---|---|---|
| Accounts/auth | customer_accounts/customer_sessions/customer_auth_*/customer_otp* | Customer identity | customer auth/routes/recovery/mail | mobile/web/account routes; commerce | Do not merge account identity with shipping contact | S54 S04 S63 |
| Recipient/customer contacts | customers + order recipient fields | Legacy Commerce contacts | createOrderFromCart + admin | orders/CRM support | phone-based upsert may update contact on verified account; identity mapping policy needed | S02 |
| CRM relationships | crm360_* | CRM 360 | CRM services | CRM admin/dashboard/timeline | links to customer/supplier not automatic identity equivalence | S35 S36 |
| Products/discovery metadata | products/catalogue_*; discovery_sources/markets | Catalogue; Discovery registry | catalogue admin + legacy DB bootstrap paths | public reads/social/localSale/inventory | shared table ownership; registry existence ≠ ZPIC pipeline | S02 S44 S50 |
| Cart/pricing | cart_items/pricing_config/customs_categories/promo_rules | Commerce/Pricing | cart routes; pricing config/FX/admin | checkout/Lens/AYWEBS adapters | quote issuers ×2; shared SQL readers; REAL amounts | S06 S07 S08 S85 |
| Orders/payments | orders/order_items/payments/payment_transactions/order_refunds | Commerce/Finance | DB methods + customer/admin routes | account views/register/invoices | one aggregate payment/delivery row per order; PAID deposit ambiguity | S02 S04 S48 |
| AYWEBS | ayweb_* including carts/order/payment/links/events | AYWEBS | AYWEBS services; bridge | AYWEBS mobile/admin; shared cart trust | separate lifecycle and deferred warehouse/shipping tables | S09 S10 S11 |
| Sourcing requests | AsyncStorage zayrovi.zsourcing.cart/requests | Device-local Sourcing draft | mobile sourcingCart helpers | mobile sourcing screens | not authoritative server data; persistence errors suppressed | S15 |
| Source spend budget | settings/sbase_budget_v1 | SBASE adapter operational control | SBASE budget guard transaction | diagnostics/SBASE provider admission | per-kind totals; cannot label as global daily cap without decision | S17 |
| Stock/purchasing | inventory_*; suppliers/purchase_orders/goods_receipts* | Inventory and Purchasing respectively | stock service; receipt posting; catalogue reserve/release | admin/catalogue/commerce | savepoint consistency is code-level; no runtime proof in this audit | S40 S42 S43 S45 S46 |
| Arrivals/logistics | crm_arrival*/crm_extraction*/crm_shipments/crm_warehouse_dispatches | Arrival ingestion | arrival/extraction/classification/dispatch services | operations/WHS adapter | WHS receiver owns physical expected/reception records, unavailable here | S37 S38 S39 |
| Content/social | stories/publications/reels/content_products/social_*/publication_* | CMS/Social | admin CMS/public social guarded writes | feed/mobile/web/assistant context | published projections and account preferences; not a recommendation model | S50 S51 S52 S90 |
| AI execution/audit | assistant_tool_*; ai_shadow_run_records; ai_learning_events | Assistant/AI observability | gateway and sanitized audit adapter | AI diagnostics/admin | business mutations remain business-domain owned; raw prompts not universal audit data | S21 S82 |
| Events/analytics | erp_events/funnel_events/zayrovix_events/aywebs_events/hero_events | Domain emitters; Analytics semantics fragmented | domain event helpers/middleware | reports/ops/admin | no durable all-domain delivery/ordering/replay promise | S29 S33 |
| Operations identity/audit | admin_users/admin_sessions/erp_*; audit_logs | Admin identity/ERP foundation | admin auth; ERP services; audit helper | domain permission/audit consumers | legacy roles and ERP grant resolution coexist | S31 S34 S55 S89 |
| Notifications and mail | customer_notifications/customer_push_*/customer_auth_mail_jobs | Notification platform/customer auth mail | domain emitters + polling workers | FCM/mail delivery adapters | per-feature delivery semantics; not blanket exactly-once | S62 S63 |
| Private/public media | data/private, data/uploads, data/media-originals; DB path refs | owning domain + storage boundary | authorized upload/document generators/CMS | guarded documents vs public assets | filesystem backup/retention must be paired with SQL references | S58 S59 S64 S65 |
| Caches/metrics | cache roots + lens_* + ops_metrics_hourly | Media/Lens/Operations | bounded media/caches and metrics middleware | read projections/ops UI | local disk/process-local state; not configuration-only horizontal scale | S23 S60 S61 S66 |
| Gift/loyalty demo | finance_gift_card_specimens / device preview state | Finance lab / experience preview | specimen router / local demo reducer | preview screens only | not wallet ledger/redeemable gift balance/reward posting | S49 S78 S79 |


### علاقات حرجة

- `customer_accounts → orders(account_id)` مقابل `customers → orders(customer_id)`؛ `orders → order_items/payment_transactions/refunds`، مع `payments.order_id UNIQUE` و`deliveries.order_id UNIQUE`. لا توجد هنا fulfillment groups أو deposit allocation مؤكدة في الكود المفحوص. [S02](evidence/source-excerpts.md#s02)
- Catalogue product/variant → stock item/movement ← purchase receipt lines. إنفاذ المصدر والـvariant والكمية يتكرر عبر public catalogue/social/cart؛ يُحافظ عليه عند أي فصل مسؤوليات. [S40](evidence/source-excerpts.md#s40) [S42](evidence/source-excerpts.md#s42) [S43](evidence/source-excerpts.md#s43) [S44](evidence/source-excerpts.md#s44) [S45](evidence/source-excerpts.md#s45) [S90](evidence/source-excerpts.md#s90)
- `ayweb_cart_zayrovi_links` تربط سياق المصدر بسطر shared cart؛ `ayweb_orders/payments/order_links` لا تزال مجالاً منفصلاً. الجداول المستقبلية في AYWEBS لا تلغي 501 في التطبيق. [S09](evidence/source-excerpts.md#s09) [S10](evidence/source-excerpts.md#s10) [S11](evidence/source-excerpts.md#s11)
- الخصوصية/الاحتفاظ متفاوتة: auth mail له تنظيف، metrics history له retention، image queues/cache bounded؛ لا سياسة موحدة مثبتة لكل PII/audit/raw source data. لا نصرح بعدم وجود أي تنظيف. [S60](evidence/source-excerpts.md#s60) [S61](evidence/source-excerpts.md#s61) [S63](evidence/source-excerpts.md#s63) [S64](evidence/source-excerpts.md#s64) [S82](evidence/source-excerpts.md#s82)

## 10. سجل المشاكل والمخاطر والفجوات

**Severity** أثر محتمل، و**Priority** ترتيب القرار/العمل. L0 لا يعني بالضرورة exploit مثبتاً أو incident إنتاجياً: قد يكون شرط حسم مالي/نطاق/استرجاع قبل اعتماديات أخرى. كل المخاطر هنا ساكنة أو عدم إثبات تشغيلي ما لم تُسمَّ CI failure صراحة؛ لا سيناريو استغلال أو خسارة حقيقية أُجري أو ادُّعي.

| ID | Finding | Type | Evidence / location | Affected systems | Impact / precise scope | Severity | Priority | Confidence | Suggested owner |
|---|---|---|---|---|---|---|---|---|---|
| FP-01 | مرجعية Git المحلية لا تساوي محتوى نسخة العمل | baseline/provenance | evidence/baseline.json; evidence/prior-commit-comparison.json; evidence/github-branches.json | كل المنصة | HEAD=10cca… مع overlay سابق؛ 4345 ملفاً موجوداً يطابق 227f38… و9 مسارات محذوفة غائبة أيضاً هناك. لا تنسب اختبارات HEAD لمحتوى آخر. | High | L0 | High | Owner / Release Engineering |
| FP-02 | تأكيد العربون يكتب payment_status=PAID | financial state risk | S02 | Commerce/Finance/Analytics | يُخزّن مبلغ الطلب والوديعة منفصلين، لكن النجاح يضع PAID؛ لا يثبت ذلك تحصيل كامل الرصيد. يلزم قرار دلالي قبل أي تقارير/تكامل تابع. | High | L0 | High static; runtime not tested | Commerce + Finance |
| FP-03 | نتائج دفع قديمة قد تتجاوز حالة الطلب الحالية | code-level transition risk | S02 S04 | Commerce/Inventory | confirmCardTransaction لا يرفض CANCELLED/current-attempt صراحة؛ markCardTransactionFailed يعيد AWAITING_DEPOSIT دون شرط الحالة الحالية. سيناريو تعارض/إحياء طلب لم يُنفّذ. | High | L0 | High code; scenario unverified | Commerce/Payments |
| FP-04 | Stripe يحافظ على الرقم بين TND وEUR؛ test-only ليست قاعدة key-mode في ready | configuration/financial risk | S05 S56 S74 | Payments | التحويل العددي 1:1 معلن بالكود؛ ready يفحص المفتاح والأصل لا test key. لا مفاتيح حقيقية فُحصت ولا معاملات أُجريت. قرار الإزالة/التجميد شرط قبل ربط أموال حقيقية. | High | L0 | High static | Owner + Payments |
| FP-05 | استلام webhook لا يساوي تسوية قابلة للاسترداد | reliability/security-boundary risk | S04 S05 | Payments/Operations | مع secret: فشل إعادة القراءة قد يعود 200؛ بدونه fallback غير موقع بلا NODE_ENV guard صريح. إعادة قراءة المزود تمنع اعتماد body مزور كإثبات دفع؛ لا ندّعي اختراقاً. | High | L0 | High static | Payments/Platform |
| FP-06 | دورة التجارة موزعة مع نموذج AYWEBS مستقل | architecture gap | S02 S09 S10 S11 | Commerce/AYWEBS/Shipping | الجسر يثبت تكامل السلة لا Master/Sub orders أو fulfillment groups؛ UNIQUE order_id في payments/deliveries يقيد التعدد. | High | L1 | High | Commerce architect + AYWEBS |
| FP-07 | PENDING_REVIEW في التوريد حالة محلية بلا استلام خادمي | workflow gap | S15 S12 | Sourcing/Operations | AsyncStorage يحتفظ بطلب؛ لا يثبت تسليمه لفريق أو مورد. writeJson يبتلع أخطاء التخزين؛ يلزم acknowledgement وخطة استرداد. | High | L1 | High | Sourcing + Operations |
| FP-08 | وجود جداول AYWEBS للمستودع والشحن لا يثبت تنفيذ الوظيفة | confirmed deferred implementation | S10 S11 | AYWEBS/Fulfillment | المسارات /warehouse و/shipping وconsolidate ترجع NOT_IMPLEMENTED/501؛ لا تُعرض هذه القدرات كمنفذة. | Medium | L1 | High | AYWEBS + Fulfillment |
| FP-09 | تنفيذ مستقبل WHS وتكامل التشغيل غير متحقق | access/integration unknown | S37 S38; evidence/repository-scope-register.json | Arrival/WHS | يوجد مرسل HTTP وسجل محاولات وIdempotency-Key؛ لا وصول هنا لإثبات المستلم/الاستلام المادي/المطابقة أو إعداد الإنتاج. | High | L1 | High on sender; receiver unverified | Owner + WHS |
| FP-10 | حارس SBASE يقارن سقفاً لكل نوع لا مجموع اليوم | code/contract mismatch | S17 | SBASE/Provider spend | state[kind]+cost يُقارن capUsd دون جمع search/detail/image. إذا المقصود سقف يومي موحد فقد يسمح المزيج بما يقارب ثلاثة أسقف؛ قراءة ساكنة لا فاتورة فعلية. غياب cap يعطّل الحارس. | Medium | L1 | High static; intent needs owner decision | Sourcing/Platform cost control |
| FP-11 | ضبط الإنفاق والقبول موزع بين محركات ومزوّدين | operational risk | S01 S13 S14 S17 S19 S25 | Discovery/AI/Platform | rate limits/circuits ليست ميزانية مالية مركزية. MCP facade لا يثبت اتصال CLEAN الفعلي أو quota durable عالمي لـNexscope. لا يُدّعى غياب جميع حدود المعدل. | Medium | L1 | Medium | Platform + engine owners |
| FP-12 | ZPIC تصميم مع قدرات سابقة لا نظام موحد منفذ | architecture/capability gap | S75 S17 S26 S27 S28; evidence/bounded-search.json | Product intelligence/all discovery | لم يوجد runtime موحد ProductIntel/raw/provenance/connector registry consumption. حارس في SBASE أو تعليقات system:zpic-budget لا يثبت ترحيل المزوّد إلى ZPIC. | Medium | L1 | High bounded scope | Product Intelligence owner |
| FP-13 | Analytics مجزأة وfunnel لا يتتبع الدفع المكتمل | measurement gap | S29 S30 S33 | Analytics/Commerce | FUNNEL_STEPS أربع مراحل تنتهي order_created؛ الإيراد والتحويل إلى دفع/تسليم/استرداد يحتاجان عقوداً إضافية ولا يُستنتجان من إنشاء الطلب. | Medium | L1 | High | Analytics + Finance |
| FP-14 | ZDRE مستقل غير موجود في نطاق البحث؛ feed ليس توصية مثبتة | capability gap | S50 S51 S75; evidence/bounded-search.json | Recommendation/Experience | الترتيب التحريري والتفضيلات ليست نموذج ترتيب شخصي مقاساً؛ Best Sellers يتطلب مبيعات فعلية وتعريف تسوية. NOT FOUND محصور بالنطاق لا بجميع أملاك المالك. | Medium | L2 | Medium-high bounded | Recommendation + Analytics |
| FP-15 | ERP events ليست outbox موثوقة للتكامل المالي | architecture reliability risk | S33 S89 | ERP/Analytics/Commerce | كتابة event best effort وقد تفشل بصمت؛ callbacks ذاكرية بلا ack/replay هنا. سجل متين إن نجحت الكتابة لا يضمن توصيل المستهلك. | High | L1 | High static | Platform/ERP |
| FP-16 | Bootstrap/migrations مقرونة باستيراد وتشغيل الخادم | test/recovery boundary | S01 S02 S32 S72 | Database/Engineering | new Database يستدعي تهيئة/تغييرات؛ حتى :memory: ليست قراءة محضة. لم تُشغّل اختبارات الخادم/DB تحت هذا الأمر. | High | L1 | High | Database/Engineering |
| FP-17 | الخادم والمخطط والتوجيه نقاط اقتران كبيرة | maintainability risk | S01 S02 S03 S04; evidence/import-cycle-candidates.json | Cross-domain | DB 4319 سطراً؛ admin routes 2916؛ customer routes 2011. SCC يتضمن imports نوعية؛ مؤشر مراجعة لا إثبات دورة تهيئة runtime أو انهيار. | Medium | L2 | High counts; runtime cycles unverified | Domain maintainers |
| FP-18 | Single-instance assumptions وملفات محلية تمنع وعد scale بالإعداد فقط | operational architecture risk | S01 S60 S66 S74 | Platform/Media/AI | SQLite/local files/process maps/image queues/schedulers قائمة؛ فصل خدمة jobs أو زيادة instances يحتاج تنسيقاً/claims وقياساً، لا ترحيل استباقي. | High | L1 | High static | Platform/Operations |
| FP-19 | نسخ احتياطي واسترجاع كامل المنظومة غير مثبت تشغيلياً | recovery evidence gap | S64 S65 S66 | Data/Media/Operations | يوجد backup API وفحوص وS3 اختياري؛ BACKUP_REQUIRE_EXTERNAL=false في manifest. restore script يصرح uploadsVerified=false/applicationBootTested=false. لا دليل فشل أو نجاح إنتاجي. | High | L0 | High code; actual backups unverified | Operations owner |
| FP-20 | هويات account/contact/CRM party متعددة بلا سياسة ملكية موحدة مثبتة | identity/data risk | S02 S35 S54 | Commerce/CRM/Support | التواصل بهاتف المستلم لا يثبت هوية صاحب الحساب؛ يلزم توثيق الربط والصلاحيات. لا دليل تسرب بيانات مثبت بهذا التدقيق. | High | L1 | High structural | Identity + CRM + Commerce |
| FP-21 | لا ledger محاسبي كامل أو gift/loyalty spend ledger مثبت | functional gap/demo classification | S31 S48 S49 S78 S79 | Finance/Experience | سجل المحاولات ليس double-entry؛ accounting مصرح planned؛ specimens والمعاينة المحلية ليست بطاقة قابلة للصرف أو نقاط حساب حقيقية. | Medium | L2 | High | Finance + Product |
| FP-22 | رحلة الإرجاع ليست نظام RMA وإعادة مخزون/استرداد متكاملاً | workflow gap | S80 S02 S42 | Support/Commerce/Inventory | عرض الطلبات المسلمة وتحديد أصناف وفتح دعم لا يثبت طلب إرجاع خادمي/فحص/استلام/عكس مخزون وتسوية. refund record موجود ولا ينفذ تحويل المزود. | Medium | L2 | High | Support + Commerce |
| FP-23 | نجاح mobile/native لا يمحو فشل CI العام | verification failure | evidence/github-head-checks.json; evidence/github-content-checks.json; evidence/github-head-failed-annotations.json | Engineering/Release | في SHA الرأس ومحتوى العمل: mobile وandroid success، general failure؛ annotations للرأس تشمل refund account FK review وعقود تصميم/هوية وAmazon version وrequire. لا تعميم لكل اختبار أو للجهاز الحقيقي. | High | L0 | High remote CI evidence | Engineering |
| FP-24 | الانتقال إلى واجهات ويب مستقلة متاح بالكود لا مثبت بالنشر | deployment unknown | S66 S67 S68 S77 | Web/Operations/Auth | manifest يبني المسار القديم، runtimes landing/admin منفصلة موجودة. routing/cookies/OAuth/payment returns/canonical origin تحتاج خطة cutover دون تعديل الاستضافة الآن. | Medium | L1 | High static; deployed topology unverified | Web/Operations |
| FP-25 | تكرار توقيع quote وprecision money بين المسارات | contract drift risk | S06 S07 S27 S28 S10 | Commerce/AYWEBS/Intelligence | REAL ومقاييس تقريب مختلفة؛ توحيد ثقة السعر ملكية Commerce لا ZPIC. يلزم contract tests وحفظ دلالات كل تجربة. | Medium | L1 | High static | Commerce/Pricing |
| FP-26 | merchant/ads/live/import capabilities لا تستنتج من أسماء وحقول | bounded discovery unknown | S31 S50 S51 S47; evidence/bounded-search.json | Marketing/Merchant/Logistics | publishers/sponsored metadata وcustoms estimate وtracking ليست KYB/ads billing/payout/live broadcasting/customs clearance. لم يوجد تدفق متكامل لهذه القدرات ضمن العينة والنطاق؛ تأكيد الباقي مع المالك. | Medium | L2 | Medium | Owner + relevant business domains |
| FP-27 | اختبارات الوصول والهوية والحماية لم تُعاد محلياً | verification limit | S54 S55 S56 S57 S58 S72; evidence/test-register.csv | Security/Engineering | توجد ضوابط وحالات اختبار، لكن لا تشغيل HTTP/DB/device/provider أو إثبات أمان شامل؛ لا production-ready أو secure claims. | High | L1 | High on limitation | Security/Engineering |
| FP-28 | اكتمال جرد المؤسسة خارج المستودع الحالي غير متحقق | scope/access gap | evidence/repository-scope-register.json; evidence/github-branches.json | Whole ecosystem | 20 repository metadata/root trees مفهرسة؛ بقية الفروع والمستودعات لم تُدقق دلالياً، relevance غير محسومة. الإنتاج وWHS وFigma/Drive الإضافيان غير مفحوصة. | High | L0 | High | Owner/Architecture governance |


## 11. التقييم الأمني والتشغيلي والاختبارات

### 11.1 ضوابط موجودة يجب الحفاظ عليها

| المجال | الدليل الفعلي في المصدر | حدود الحكم |
|---|---|---|
| Identity/session | hashed opaque sessions؛ customer cookie HttpOnly/SameSite وnative bearer؛ CSRF لطرق التعديل حسب مسار auth | ليس اختبار اختراق أو إثبات tenant isolation لكل endpoint؛ [S54](evidence/source-excerpts.md#s54) [S55](evidence/source-excerpts.md#s55) |
| Admin/permissions | session/roles وERP grants؛ MFA-related scope guards، مثال DHL | لا نحكم بتكافؤ صلاحيات كل route دون اختبارات policy شاملة؛ [S34](evidence/source-excerpts.md#s34) [S47](evidence/source-excerpts.md#s47) [S55](evidence/source-excerpts.md#s55) |
| Startup config | fail-closed production secrets/origin/absolute DB path وRender NODE_ENV | لم نفحص actual env أو المفاتيح؛ gate لا يفرض Stripe test key/webhookSecret؛ [S56](evidence/source-excerpts.md#s56) [S05](evidence/source-excerpts.md#s05) |
| URL/security | safe URL private/reserved ranges وDNS pinning؛ HTTP headers/rate limits/request IDs | هذا يثبت helper/مواقع تركيب لا أن كل external fetch يستعملها؛ [S01](evidence/source-excerpts.md#s01) [S57](evidence/source-excerpts.md#s57) |
| Private documents | allowed roots ومسار من DB وroute-owned authorization/no-store/audit | helper ليس بديلاً عن account/role ownership في المستدعي؛ [S58](evidence/source-excerpts.md#s58) [S59](evidence/source-excerpts.md#s59) |
| AI tools | policies مصنفة، write approval/idempotency/audit وallowed active lane | لا نفترض أمان كل prompt أو full MCP auth equivalence؛ [S21](evidence/source-excerpts.md#s21) [S13](evidence/source-excerpts.md#s13) [S82](evidence/source-excerpts.md#s82) |
| Financial verification | provider reread يقارن مبلغاً/عملة/مرجعاً، proof upload ليس confirmation | FP-02…05 تظل قائمة؛ لا real payment؛ [S02](evidence/source-excerpts.md#s02) [S04](evidence/source-excerpts.md#s04) [S05](evidence/source-excerpts.md#s05) |
| Data integrity | WAL/FK/busy timeout، UNIQUE/CHECK، savepoints/stock movement، backups قبل بعض migrations | لم تُختبر preservation أو runtime DB؛ لا claims live row counts؛ [S02](evidence/source-excerpts.md#s02) [S40](evidence/source-excerpts.md#s40) [S42](evidence/source-excerpts.md#s42) [S45](evidence/source-excerpts.md#s45) |
| Availability | bounded images/cache/rate maps؛ AI circuits/deadlines؛ health/metrics | لا throughput/SLO/real-device latency معتمدة؛ [S01](evidence/source-excerpts.md#s01) [S19](evidence/source-excerpts.md#s19) [S24](evidence/source-excerpts.md#s24) [S60](evidence/source-excerpts.md#s60) [S61](evidence/source-excerpts.md#s61) |

لم تُقرأ ملفات `.env` أو keystore/private data للإفصاح عن أسرار؛ metadata-path inventory لا يحوّلها إلى محتوى ZIP. `debug.p12` اسم artifact مفهرس وليس برهان مفتاح release مسرب. لم يحدث تغيير safeguards أو test bypass.

### 11.2 ما اختُبر فعلاً وما لم يُختبر

| Scope | Status | Evidence | Result |
|---|---|---|---|
| Local JavaScript syntax checks | Tested Successfully | evidence/safe-syntax-checks.json | 8/8 node --check exit 0; syntax only, no execution/import/DB |
| Local application behavioral tests | Not Tested | evidence/baseline.json; evidence/test-register.csv | 577 test/spec files indexed (not test-case count); no node_modules; install forbidden; no Vitest/tsc/device execution |
| Existing root/mobile suites | Test Exists but Not Verified | evidence/test-register.csv | File inventory with risk markers; each file not newly executed |
| Remote CI local HEAD 10cca7a… | Test Failed / partial successes | evidence/github-head-checks.json; evidence/github-head-failed-annotations.json | general typecheck-test FAILURE; mobile check SUCCESS; android-shell SUCCESS; no claim all individual tests passed |
| Remote CI content snapshot 227f38de… | Test Failed / partial successes | evidence/github-content-checks.json | general FAILURE; mobile SUCCESS; android-shell SUCCESS; code snapshot matches present source files |
| Prior Commerce audit local 123 cases / 18 probes / 2 tsc | UNVERIFIED historical execution artifacts in this checkout | conversation handoff summary only; original report/evidence files absent locally | Not rerun; do not add to new pass count; source content comparison is independently verified |
| DB/HTTP/provider/payment/WHS/device/production | Not Tested | read-only execution boundary; S01 S02 S72 | No DB opened, migration, server start, provider request, purchase/shipping/payment, device build or live scan |
| New cross-system full lifecycle/recovery/load acceptance | Not Tested | 07-Master-Development-Roadmap.csv | No new application test written or executed; No Test Exists must not be inferred globally from an unsearched scenario |


**CI ليس إثبات نشر:** check names conclusions مباشرة من GitHub على SHA محدد؛ لا deployment logs أو health provider inspected. إخفاق refund FK-index review قرينة اختبار/مراجعة بالمصدر لا إثبات فساد قاعدة بيانات إنتاجية. Android compile success لا يعني قبولاً على جهاز. لم تشغّل `npm ci` أو `npm install` أو `tsc` أو Vitest في المهمة الحالية، ولم يُشغّل تطبيق أو DB حتى in-memory. `node --check` يقرأ syntax فقط ولا يستورد الوحدات. [S72](evidence/source-excerpts.md#s72) [S73](evidence/source-excerpts.md#s73) [S02](evidence/source-excerpts.md#s02)

### 11.3 recovery والعمليات

الـbackup يستخدم SQLite backup API مع فحوص، وS3-compatible اختيارية. restore drill script معزول لكنه يصرح بأنه لا يختبر app boot أو uploads. لا RPO/RTO مقاس ولا دليل alert notifications أو وصول object storage أو استعادة production media؛ تُطلب خطة مصرح بها. جهوزية config لا تعني نسخة قابلة للاستعادة أو host plan فعلي. [S64](evidence/source-excerpts.md#s64) [S65](evidence/source-excerpts.md#s65) [S66](evidence/source-excerpts.md#s66)

## 12. توصيات المعمارية المستهدفة — مقترحة لا منفّذة

![Proposed target](diagrams/04-proposed-target.png)

[SVG](diagrams/04-proposed-target.svg). **كل عنصر/خط في هذا الرسم توصية حدود أو عقد مستقبلي، لا claim implementation.**

1. **الإبقاء على modular monolith** مع domains قابلة للفحص، لا إعادة كتابة/شراء/ترحيل قواعد أو S3/microservices. business commands تدريجياً خارج HTTP، وdomain-owned repositories/SQL boundaries عند لمس الوظيفة فقط؛ preserve behavior/pricing/auth/backwards compatibility. [S74](evidence/source-excerpts.md#s74) [S93](evidence/source-excerpts.md#s93)
2. **Commerce مالك transaction/pricing/quote trust/order/payment/refund invariants.** لا تضع توقيع السعر/الثقة أو المال في ZPIC. Catalogue/Inventory/Purchasing owners واضحون، وAYWEBS يحتفظ capture/merchant adapters الخاصة به. الحاجة إلى Master/Sub/fulfillment ليست إذناً بschema change؛ تبدأ بقرار domain contract. [S02](evidence/source-excerpts.md#s02) [S08](evidence/source-excerpts.md#s08) [S09](evidence/source-excerpts.md#s09) [S40](evidence/source-excerpts.md#s40) [S42](evidence/source-excerpts.md#s42) [S75](evidence/source-excerpts.md#s75)
3. **ZPIC طبقة ProductIntel/provenance/normalization مقترحة** بعقود مستهلكين، لا مديراً لمحركات Lens/AYWEBS/Sourcing. مزود كل engine يبقى في حدوده حتى خطوة ترحيل مُعتمدة ذات characterization tests؛ AI Core مزود AI محايد اختياري عبر interface، وليس product intelligence نفسه. [S18](evidence/source-excerpts.md#s18) [S23](evidence/source-excerpts.md#s23) [S75](evidence/source-excerpts.md#s75)
4. **Analytics مالك event semantics/read models** وZDRE مستهلك بيانات/تفاعل بعقد مستقل وتقييم؛ Best Sellers يعتمد مبيعات وتسوية مثبتة. لا تخلط editorial selection أو sponsor flag بالترتيب الذكي. [S29](evidence/source-excerpts.md#s29) [S50](evidence/source-excerpts.md#s50) [S51](evidence/source-excerpts.md#s51) [S75](evidence/source-excerpts.md#s75)
5. **Platform Services أساس مشترك** للهوية والتخزين الخاص/العام والإشعارات/observability/runtime boundaries؛ ميّز durable mail الموجود عن best-effort events. durable outbox/retry/claims اقتراح لحالات الأعمال الحرجة فقط، ليس منصة عامة تستبدل القائم بلا حاجة. [S33](evidence/source-excerpts.md#s33) [S54](evidence/source-excerpts.md#s54) [S58](evidence/source-excerpts.md#s58) [S60](evidence/source-excerpts.md#s60) [S62](evidence/source-excerpts.md#s62) [S63](evidence/source-excerpts.md#s63)
6. **WHS/CRM/fulfillment** عقود expected/reception/dispatch/ack منفصلة عن التسوق، مع ownership/contact mapping ومطابقة purchasing/stock. receiver UNVERIFIED يُرسم كحد خارجي، لا يُختلق مشروعه. [S35](evidence/source-excerpts.md#s35) [S37](evidence/source-excerpts.md#s37) [S38](evidence/source-excerpts.md#s38) [S40](evidence/source-excerpts.md#s40)
7. **Preserve:** pricing engine/trust enforcement، catalogue/variant/stock gates، savepoints، AYWEBS capture/store adapters، AI provider contracts/tool gateway، private documents/audit، resource registry، tests والتصميم النافع. توحيد الواجهات ليس توحيد كل منطق المحركات ولا نقل كودها عبر ZPIC. [S06](evidence/source-excerpts.md#s06) [S08](evidence/source-excerpts.md#s08) [S09](evidence/source-excerpts.md#s09) [S18](evidence/source-excerpts.md#s18) [S21](evidence/source-excerpts.md#s21) [S42](evidence/source-excerpts.md#s42) [S43](evidence/source-excerpts.md#s43) [S53](evidence/source-excerpts.md#s53) [S58](evidence/source-excerpts.md#s58)

لا architecture rebuild قبل فهم الواقع؛ هذه توصية تطور incremental مبنية على المعروض، ولا تغيير تلقائي لحدود مهام موازية أو استضافة/بيانات.

## 13. خارطة التطوير الرئيسية — توصيات فقط

لا تقديرات زمنية أو تكلفة أو سعة مخترعة. كل حزمة تحتاج أمراً مستقلاً وموافقة وحدود تغييرات واختبارات. L0 حسم/ضبط أساس قبل work تابع؛ L1 تأسيس workflow/تكامل آمن؛ L2 قدرة/موثوقية/صيانة؛ L3 توسع مبرر بالقياس.

| Work package | Domain / system | Outcome | Priority | Dependencies | Acceptance criteria | Validation approach | Not before / constraint |
|---|---|---|---|---|---|---|---|
| WP00 | Owner/Release | تثبيت authoritative snapshot، scope للمستودعات والبيئات ومراجعة هذا التقرير | L0 | none | اعتماد source SHA 227f38…/overlay policy؛ تعيين مستودعات المنتج/WHS؛ مالك لكل domain | مطابقة fingerprints + توقيع قرار النطاق | لا تطوير قبل اعتماد التقرير وأمر مستقل |
| WP01 | Commerce/Finance | قرار تعريف PAID/العربون/الرصيد وreview-first/deposit base | L0 | WP00 | جدول حالات مع أمثلة جزئية/كاملة/ملغاة؛ حسم D4 بدون افتراض اعتمادها | مراجعة مالية وأمثلة حسابية ثم tests معزولة بإذن | قبل Analytics/reconciliation/منظومة ledger |
| WP02 | Payments | تقييد test adapter وخطة إزالة/بديل + منع stale callback transitions | L0 | WP00 WP01 | cancelled/old-attempt/duplicate/out-of-order لا يغير الحالة المعتمدة؛ fail-closed webhooks واسترداد موثق | fake-provider deterministic tests + DB sandbox separately approved | قبل أموال حقيقية/تكامل تابع |
| WP03 | Operations/Database | إذن خطة اختبار DB/restore معزول بلا إنتاج | L0 | WP00 | بيانات اصطناعية ومسارات منفصلة ومنع مفاتيح/شبكة خارجية؛ لا migration إنتاجية؛ restore SQL+uploads+app checks | restore drill/rollback evidence وفق إذن جديد | قبل تشغيل DB/server suites؛ لا تنفذ بهذا الأمر |
| WP04 | Engineering | معالجة سبب فشل CI وتثبيت عقود التصميم/schema review | L0 | WP00 WP03 | general CI أخضر لنفس content SHA؛ لا تعطيل assertions أو safeguards | اختبارات suite متأثرة + full isolated CI | لا تستبدل mobile success بإثبات شامل |
| WP05 | Sourcing/Platform | تحديد سقف المزود الكلي وواجهة server request acknowledgement | L1 | WP00 WP01 WP03 | ميزانية mixed-kind مستمرة ومعرّفة؛ requestId خادمي وحالة استلام/رفض قابلة للاسترجاع؛ لا وهم PENDING_REVIEW | mixed cost tests; local storage failure; offline/retry/duplicate; provider fake | لا إطلاق تسليم طلبات فعلية قبل عقد Operations |
| WP06 | Commerce/AYWEBS/Inventory | عقد cart/order/fulfillment/payment ownership المشترك | L1 | WP01 WP02 WP03 | مصدر الحقيقة وروابط الطلبات ومجموع المبالغ وتجزئة fulfillment/stock recovery موثقة؛ حفظ AYWEBS engines مستقلة | cross-source contract scenarios + cancellation/reservation expiry tests | migration/schema proposals تحتاج موافقة منفصلة |
| WP07 | CRM/WHS/Purchasing | خريطة account/contact/party وWHS receiver/reconciliation | L1 | WP00 WP03 WP06 | عقود idempotency/ack/auth وتسمية المالك؛ expected≠received؛ استلام جزئي يطابق مخزون الشراء | طرفا العقد بمزود fake أولاً ثم sandbox مصرح | لا تفعيل WAREHOUSE/شحن أو إرسال وثائق حقيقية |
| WP08 | Platform/ERP | عقود durable event/outbox وjobs coordination/retention | L1 | WP03 WP06 | تعريف ack/retry/replay/idempotent consumers؛ حدود معاملات واضحة؛ لا claim exactly-once بلا دليل | crash-before/after commit, retry, poison-message tests | لا broker/microservice مفروض؛ تطور تدريجي |
| WP09 | Analytics | تعريف lifecycle event schema وpaid/fulfilled/refund metrics | L1 | WP01 WP06 WP08 | event version/entity/time/amount/currency/consent/retention ودلالة conversion؛ فصل order-created عن revenue | replay synthetic lifecycle + reconciliation checks | لا dashboard وعد إنتاجي قبل دليل بيانات |
| WP10 | Product Intelligence | ZPIC increment يحافظ على استقلال Lens/AYWEBS/Sourcing | L1 | WP00 + validated consumer contracts | ProductIntel/provenance/raw-retention/budget interfaces؛ مصدر/provider مملوك لكل engine حتى ترحيل مصرح | contract tests + golden fixtures + no forbidden import directions | لا نقل providers أو quote trust تحت هذا التدقيق |
| WP11 | Platform/Media/Web | توثيق capacity/alerts/restore وواجهة النشر المتدرج | L1 | WP03 WP08 | قياس workload representative؛ scheduler/queue ownership؛ تنبيهات قابلة للتجربة؛ cutover يحفظ OAuth/payments/admin routes | isolated growth/load + routing/cookie contract tests; production measurements only authorized | لا تغيير hosting/storage أو purchases |
| WP12 | Recommendation | ZDRE minimal contract وتقييم offline قبل تخصيص النتائج | L2 | WP09 WP10 | تعريف ranking inputs/outputs، cold-start/consent، baseline/evaluation؛ Best Sellers من مبيعات معتمدة | offline synthetic/approved dataset; controlled review | لا inference أن For You = personalization |
| WP13 | Finance/Support/Product | RMA/ledger/gift/loyalty/merchant gaps بتكليفات منفصلة | L2 | WP01 WP06 WP07 WP09 | نطاق محاسبي وقانوني معتمد؛ ledgers/reversals/settlement أو RMA closed loop حسب ترتيب المالك | domain invariants + fake providers + human approval gates | لا تحويل demo إلى مال حقيقي تلقائياً |
| WP14 | All domains | تحسين modular monolith بقياس وتصغير نقاط الاقتران | L2 | WP00 + كل تغيير مرتبط بنطاقه | business commands خارج HTTP تدريجياً؛ SQL containment؛ typed contracts؛ tests لا يتغير behavior | characterization/regression and import-boundary checks | لا rewrite شامل/نقل SQLite أو S3/microservices دون قرار |
| WP15 | Future scale/automation | تقسيم workers/services أو منصة إعلانات/live عند الحاجة المثبتة | L3 | WP11 WP14 + owner business case | قياس bottleneck وعقد ownership + migration/rollback/cost justification | benchmarks/device/provider sandbox and architecture decision record | لا شراء/نشر/تكامل حي في هذا الأمر |


**التسلسل المقترح:** WP00 → القرارات المالية/خطة الاختبار/CI (WP01…04) → عقود التجارة والتوريد/WHS (WP05…07) → موثوقية الأحداث وAnalytics وoperational validation (WP08…11) → توصيات وما بعد البيع/القدرات الموسعة (WP12…15). ZPIC يمكن بحث عقده بالتوازي بعد النطاق؛ لا يجمد تصحيح خطر مالي معتمد ولا يبتلع ملكية محركات الاكتشاف.

## 14. العلاقة بتدقيق Commerce Core السابق

### 14.1 ما أمكن التحقق منه مستقلاً

ملف التقرير السابق وZIP أدلته المذكوران في handoff **غير موجودين في مساحة العمل الحالية**؛ لم أعد إنتاجهما أو أنسب لنفسي تشغيلهما. المرجع السابق `227f38de…` تحقق عبر شجرة GitHub؛ كل 4345 ملفاً موجوداً بالجرد يطابقه. لذلك لا يوجد تغير محتوى مثبت بالمسارات المقارنة، رغم اختلاف HEAD المحلي. **المقارنة لا تعادل امتلاك سجل أو تقرير الاختبارات السابق.** [prior-commit-comparison.json](evidence/prior-commit-comparison.json).

أعيد التحقق الساكن من النقاط الحرجة: PAID عند تأكيد العربون؛ guards نتائج الدفع؛ Stripe numeric currency/test policy؛ AYWEBS cart bridge مقابل orders المستقلة؛ local sourcing requests؛ funnel four steps؛ SQL/shared bootstrap/outbox limitations؛ manual refund/register لا ledger. هذه تؤكد تمييز أن functionality commerce حقيقية لكن unified lifecycle غير ثابت. [S02](evidence/source-excerpts.md#s02) [S04](evidence/source-excerpts.md#s04) [S05](evidence/source-excerpts.md#s05) [S09](evidence/source-excerpts.md#s09) [S10](evidence/source-excerpts.md#s10) [S15](evidence/source-excerpts.md#s15) [S29](evidence/source-excerpts.md#s29) [S33](evidence/source-excerpts.md#s33) [S48](evidence/source-excerpts.md#s48)

### 14.2 ما لا نعيد احتسابه نجاحاً جديداً

ملخص التسليم التاريخي يذكر 123 حالة/18 probes ونجاح فحصي TypeScript؛ لم تُشغّل الآن، ولم تتوافر logs/manifest السابقة للتحقق المحلي، فلا تُجمع مع 8 syntax checks أو CI الجديدة. لا ادعاء أن اختبارات DB المختلطة أو provider/device E2E نجحت. الفشل العام في CI متحقق الآن لكلا SHAين ومذكور مستقلاً.

### 14.3 التوسع الجديد خارج تدقيق Commerce

جرد التطبيقات والموقع/admin/Capacitor/Expo؛ core register المكتشف بدلاً من افتراض الستة؛ AI Core وcandidate routing؛ CRM/ERP/catalogue/inventory/purchasing/arrival/WHS؛ social/CMS/previews؛ backup/deployment boundaries؛ source import candidates؛ metadata لجميع repos المرئية؛ roadmap عبر المنظومة. أعيد استعمال Commerce كدليل سابق مع إعادة تثبيت النتائج، لا كخريطة مؤسسة كاملة.

### 14.4 قرارات تصميم غير مفترضة

وثائق D20/D4 والخرائط تصف أهدافاً/مراحل وقد تسجل نتائج تاريخية؛ لا نستنتج الاعتماد من عبارة design أو status. D4 review-first وdeposit-base قرار مالك لم يثبت اعتماده في هذه المهمة؛ التنفيذ ينشئ AWAITING_DEPOSIT ويحسب من الإجمالي. scope approval للتدقيق لا يوافق تلقائياً على أي قرار تطوير قديم. [S02](evidence/source-excerpts.md#s02) [S75](evidence/source-excerpts.md#s75) [S76](evidence/source-excerpts.md#s76)

## 15. الاستنتاجات والقرارات المطلوبة

1. هل يعتمد المالك **نطاق نسخة العمل المطابقة لـ227f38de…** مع توثيق HEAD=10cca… أم يصدر snapshot authoritative جديداً في مهمة منفصلة؟ لم نغير Git لحسمه.
2. ما المستودعات/الفروع والبيئات الفعلية ومالك WHS الخارجي؟ هل repos الأخرى legacy أم لا تزال ضمن المنتج؟ نحتاج تأكيداً لا تخميناً من الاسم.
3. ما تعريف PAID/partial/balance/deposit/refund، وقاعدة توقيت المراجعة وقاعدة العربون؟ ما مصير D4؟
4. هل Stripe يجمّد test-only ثم يزال، أم يصدر قرار adapter بديل مستقبلي؟ لا real-money expansion بهذا الأمر.
5. هل تُعتمد خطة اختبار DB/restore اصطناعية معزولة حتى نثبت behavior بدلاً من الاكتفاء بالقراءة؟ لا إذن ضمني بالإنتاج أو migrations.
6. ما حزمة correction الأولى الصغيرة بعد الاعتماد؟ التوصية: قرار مالي/transition safety/CI قبل توسع dependent features.
7. هل تُعتمد حدود استقلال Lens/AYWEBS/Sourcing وZPIC ≠ AI Core وAnalytics ≠ ZDRE؟ هذا توصيف مسؤوليات لا إذن نقل providers.
8. من يعتمد سياسة البيانات/الاحتفاظ/النسخ الخارجية والـalerts والmerchant/finance/RMA business scope؟ لا أسماء موظفين مفترضة.

**توقف التنفيذ:** يسلَّم التقرير وZIP للمراجعة. لم يبدأ إصلاح Commerce أو ZPIC أو أي تطوير آخر. لا push/commit، ولا modification للتطبيق/schema/data/env/deployment/dependencies، ولا معاملات مورد/AI/دفع/شراء/شحن أو تشغيل migrations.

## 16. ملحق الأدلة وكيفية استخدام الحزمة

- `README-AR.md`: دليل المحتويات وحدود الفحص.
- `ZAYROVI-Full-Platform-Discovery-AR.md`: هذا التقرير الكامل.
- `01…08-*.csv`: الجرد/الأنظمة/القدرات/التكاملات/الملكية/المخاطر/خارطة الطريق/الاختبارات، UTF-8 BOM لتسهيل فتحها في spreadsheets.
- `diagrams/`: أربع خرائط *نتائج/توصيات* SVG وPNG؛ `request/` يحوي أمر المالك والقالب والخريطة التصورية الأصلية، مفصولة عن النتائج.
- `evidence/INDEX.md` و`source-index.json` و`source-excerpts.md`: 99 مرجعاً ببصمات وأرقام أسطر وروابط المحتوى immutable، لا full-source dump.
- `evidence/file-inventory.csv` و`directory-coverage.csv`: كل مسار مفهرس ونوع تغطيته/استثناء المحتوى؛ `test-register.csv` عدد ملفات لا حالات اختبار.
- `evidence/schema-declarations.csv`: static DDL candidates فقط؛ `route-literals.csv` routes/mounts حرفية مرشحة؛ `import-edges.csv` وSCC تشمل type imports.
- `evidence/baseline.json` و`prior-commit-comparison.json` وGitHub metadata/CI: نطاق/commit/reference/حدود الوصول.
- `evidence/safe-syntax-checks.json` و`execution-record.md` و`final-integrity.json`: النتائج الفعلية والقيود وعدم تغير ملفات المشروع.
- `SHA256SUMS`: manifest للتحقق؛ SHA الخارجي للZIP يذكر في التسليم.

**قابلية التتبع:** المعرفات Sxx في CSV تقابل evidence/INDEX.md؛ كل نتيجة رئيسية تشير إليها أو لملف دليل مسمى. [كل المراجع](evidence/INDEX.md). الروابط داخل ZIP نسبية؛ فك الضغط في مجلد واحد. هذه الحزمة لا تتضمن المشروع الكامل أو قواعد بيانات أو سجلات عملاء أو أسرار/API keys أو keystores.
