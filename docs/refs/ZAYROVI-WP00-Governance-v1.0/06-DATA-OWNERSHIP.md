# ZAYROVI — خريطة ملكية البيانات ومصدر الحقيقة

**WP00 · إصدار 1.0 · 2026-11-29 · النطاق الوحيد: ayrovi_beta1**

**حالة الوثيقة:** PREPARED / PENDING OWNER APPROVAL AND SIGNATURE — DEC-016. مبدأ مصدر الحقيقة الواحد معتمد، أما هذه التفاصيل فمقدمة للتوقيع. لا صلاحيات تشغيل جديدة ولا تغيير جداول أو APIs أو SQL في WP00.

السجل الكامل القابل للتصفية [registers/data-ownership.json](registers/data-ownership.json) وCSV. كل صف يبين نظاماً سلطوياً واحداً، موقع البيانات الملاحظ، المسؤولية والقراءة والكتابة والمستهلك والعقد والتعارض والحدود ومرجع المصدر. أسماء العقود التي لا تقابل عقداً مثبتاً توصف documented candidate؛ لا تدعي endpoints منفذة. الحقوق المذكورة حدود حوكمة مقترحة، وليست إثبات أن كل ACL قائم يطابقها.

## قواعد مشتركة

1. المجال مالك الحقيقة، لا المجلد أو الشاشة. الاشتراك في SQLite لا ينقل الملكية.
2. المصدر يكتب عبر أوامره المخولة؛ المستهلك يقرأ بعقد وصلاحية، ولا يكتب حقيقة الآخر مباشرة. المسارات الحالية المخالفة/المتداخلة فجوات تنفيذ لاحقة لا تصلحها الوثيقة وحدها.
3. الاستقلالية ليست عزلة: معرفات وروابط وعقود واضحة؛ لا نقل قسري لمحركات Lens/Sourcing/AYWEBS إلى ZPIC ولا توحيد كل بياناتها الخام.
4. تعارض هوية أو مال أو stock يرفع لمراجعة مخولة ويحتفظ بأثره؛ لا last-write-wins عام. تستخدم version/idempotency/وقت ومصدر حيث يعتمد العقد، دون افتراض أنها منفذة الآن.
5. الملف له owning domain واحد على مستوى المحتوى، وخدمة التخزين تملك مفاتيحه وإتاحته كـmetadata مختلفة؛ الحدث يملك معناه مصدره والناقل يملك delivery metadata؛ التحليلات تملك مشتقات لا حقائق أصلية. هذا فصل أصول بيانات لا ملكية مزدوجة للأصل نفسه.
6. raw وcache واللقطة المعتمدة والمنتج canonical وquote التجاري أصول مختلفة. هوية العميل ليست جهة CRM أو المستلم أو التاجر تلقائياً. لا يحسم الربط بالهاتف وحده.
7. بيانات مستقبلية (ZPIC/ZDRE/Merchant/Ads) لها مالك منطقي مرشح لا مخزن/تكامل مختلق. DATA-27..30 لا تنشئ قدرة أو ترخيصاً، والأرقام المرجعية في CSV هي الحاكمة.
8. كل قراءات تبادل تخضع للخصوصية والحد الأدنى والاحتفاظ، مع احترام استثناءات سجل مالي/تدقيق بسياسة معتمدة؛ لا حذف إنتاج في WP00.
9. مرجع WHS الخارجي ليس نظام ZAYROVI تابعاً. ملكيتنا هنا فقط محاولات وسجلات الإرسال الداخلية؛ لا ننسب ملكية بيانات الطرف الخارجي أو نعتمد استلامه.

| ID | المجال | المالك المنطقي المقترح | مرجع |
|---|---|---|---|
| DATA-01 | Customer Identity | Customer Identity | S54 S04 S63 |
| DATA-02 | Admin & ERP Access | Admin/ERP Identity | S31 S34 S55 |
| DATA-03 | Recipient Contacts | Commerce Contacts | S02 |
| DATA-04 | CRM Relationships | CRM 360 | S35 S36 |
| DATA-05 | Canonical Products | Catalogue | S43 S44 S50 |
| DATA-06 | Discovery Registry | Discovery Registry | S02 S26 S75 |
| DATA-07 | Lens Results & Cache | Lens | S23 S24 S25 |
| DATA-08 | OCEREX Results | OCEREX | S81 |
| DATA-09 | SBASE Operational Spend | SBASE | S17 |
| DATA-10 | Sourcing Requests | Z Sourcing | S12 S15 S96 |
| DATA-11 | AYWEBS Acquisition | AYWEBS | S09 S10 S11 S91 S98 |
| DATA-12 | Pricing & Quotes | Commerce Pricing | S06 S07 S08 S27 S28 S85 |
| DATA-13 | Cart & Orders | Commerce Orders | S02 S04 S84 |
| DATA-14 | Payments & Refund Facts | Commerce Payments / Finance | S02 S04 S05 S48 S87 |
| DATA-15 | Stock & Reservations | Inventory | S40 S42 S43 S45 |
| DATA-16 | Suppliers & Purchase Orders | Purchasing | S40 S41 S46 |
| DATA-17 | Arrival Documents & Extraction | Arrival Ingestion | S37 S38 S39 |
| DATA-18 | Shipment & Dispatch Records | Internal Fulfillment / Arrival | S37 S38 S47 |
| DATA-19 | Content & Product Links | Content / Magazine | S50 S51 S52 |
| DATA-20 | Social Engagement & Preferences | Social Commerce | S50 S51 S90 |
| DATA-21 | AI Execution & Observability | AI Core / AI Observability | S18 S19 S21 S82 S99 |
| DATA-22 | Business Event Delivery | ERP / Platform Events | S33 S89 |
| DATA-23 | Analytics Read Models | Analytics | S29 S30 S33 |
| DATA-24 | Notifications & Mail | Platform Notifications | S62 S63 |
| DATA-25 | Files & Documents | Platform Storage Metadata | S58 S59 S64 S65 |
| DATA-26 | Runtime Metrics & Caches | Platform Operations | S23 S60 S61 S66 |
| DATA-27 | Product Intelligence (candidate) | ZPIC — proposed | S75 S26 S17 |
| DATA-28 | Recommendations (candidate) | ZDRE — proposed | S50 S51 S75 |
| DATA-29 | Merchant Operations (candidate) | Merchant Domain — proposed | S31 S44 S50 |
| DATA-30 | Ads Commercial Data (candidate) | Ads Domain — proposed | S50 S51 S52 |
| DATA-31 | Gift & Loyalty Specimens | Finance Lab / Experience Preview | S49 S78 S79 |

## صفحة الموافقة

المالك: ZAYROVI Owner — الاسم الشخصي غير مقدم. الإصدار: WP00 v1.0 مع بصمة manifest.sha256. القرار: DEC-016. الحالة: **PENDING**. التوقيع: **NOT PROVIDED**. التاريخ: **NOT PROVIDED**. التحفظات/التعديلات: يسجلها المالك عند المراجعة. لا تملأ خانات التوقيع باسم المالك تلقائياً. توقيع الخريطة لا يمنح إذن تنفيذ WP01..WP23.
