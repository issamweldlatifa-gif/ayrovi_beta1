# 4. ملكية البيانات ومصادر الحقيقة

سجل 03 يعيد ربط **31 مجال بيانات** بالخريطة المستهدفة مع حفظ حالات الاعتماد، لا يعتمد جداول/ACL غير مراجعة. كل مجال له canonical writer واحد؛ الأنظمة المستهلكة تقرأ بعقد أو إسقاط مرخص، ولا تكتب SQL إلى جداول غيرها. الجداول المشتركة مؤقتاً يجب أن تملك key/column partitions واضحة لا عدة ملاك لنفس field. لا تحذف أو تعيد تسمية جداول في هذه الدراسة.

| البيانات | المجال | النظام المستهدف | حد الملكية |
|---|---|---|---|
| DATA-01 | Customer Identity | IS15 | Isolated Customer Identity context; not staff membership or CRM contacts. |
| DATA-02 | Admin & ERP Access | IS15 | Staff IAM authority plus system-specific membership and role policies. |
| DATA-03 | Recipient Contacts | IS02 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-04 | CRM Relationships | IS08 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-05 | Canonical Products | IS04 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-06 | Discovery Registry | IS09 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-07 | Lens Results & Cache | IS09 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-08 | OCEREX Results | IS09 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-09 | SBASE Operational Spend | IS09 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-10 | Sourcing Requests | IS09 | Mobile drafts stay device-owned until explicit server ack contract; no invented incoming work queue. |
| DATA-11 | AYWEBS Acquisition | IS10 | Native acquisition state preserved. ayweb_payments vs shared payments requires reconciliation ledger before any financial authority transfer. |
| DATA-12 | Pricing & Quotes | IS02 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-13 | Cart & Orders | IS02 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-14 | Payments & Refund Facts | IS03 | Proposed target; order/payment/fulfillment group approval still pending; no change of financial formula or PAID semantics. |
| DATA-15 | Stock & Reservations | IS05 | Current stock does not prove complete reservation workflow. Separate quantity/historical movements from source availability. |
| DATA-16 | Suppliers & Purchase Orders | IS06 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-17 | Arrival Documents & Extraction | IS07 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-18 | Shipment & Dispatch Records | IS07 | Internal logistics only; no external WHS dependency inferred. |
| DATA-19 | Content & Product Links | IS11 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-20 | Social Engagement & Preferences | IS11 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-21 | AI Execution & Observability | IS14 | One canonical domain writer; consumers use explicit queries/commands or authorized projections. |
| DATA-22 | Business Event Delivery | IS16 | IS16 owns transport/delivery receipts only. Every producer owns its fact and logical outbox, consumer owns idempotency/inbox. Existing erp_events not a guaranteed outbox. |
| DATA-23 | Analytics Read Models | IS01 | IS01 owns executive projections and metric definitions; source domains own facts; IS14 owns evaluation datasets only. |
| DATA-24 | Notifications & Mail | IS16 | Transport and mail jobs in IS16; domain owns notification intent, customer IAM owns auth mail content/purpose. |
| DATA-25 | Files & Documents | IS16 | IS16 owns object metadata/bytes operations; domain owns document purpose, classification, retention rules and resource ACL. No blanket file access. |
| DATA-26 | Runtime Metrics & Caches | IS16 | IS16 owns runtime metrics; domain-specific cache policy and sensitive data remain domain-bound. |
| DATA-27 | Product Intelligence (candidate) | IS14 | ZPIC design/candidate; no completed ProductIntel runtime established. |
| DATA-28 | Recommendations (candidate) | IS14 | ZDRE not found by bounded prior audit; candidate only. |
| DATA-29 | Merchant Operations (candidate) | IS12 | New candidate lifecycle; not a verified merchant product. |
| DATA-30 | Ads Commercial Data (candidate) | IS13 | Candidate campaign/measurement; Finance owns actual receivable/payment facts. |
| DATA-31 | Gift & Loyalty Specimens | IS03 | Specimen laboratory only, no funded gift ledger or live loyalty liability. |

### كيفية بلوغ الحد دون فقد بيانات

1. إعداد جرد table/column/index/FK/trigger/implicit links وwriters/readers وfile keys وjobs وcache قبل أي نقل؛ snapshot/history الحالية ليست نسخة DB/ملفات إنتاج قابلة للاسترجاع.
2. wrapper/adapters حول الوصول الحالي، preserve IDs/audit/order snapshots والذرية؛ تحديد writers القديمة التي لا تزال استثناء مؤقتاً بمالك ونهاية وشروط اختبار، لا زعم حظر فوري من مجرد architecture.
3. في SQLite واحدة لا DB roles تعزل كل نظام تلقائياً؛ module-only access مع منع imports/SQL tests وتدقيق، وconnection/root حصري للتكوين. في مرحلة انتقالية exception inventory صريح. الفصل الحقيقي المنطقي هنا تحقق enforced code boundary لا database privilege wall.
4. إعدادات settings تُفصل بالkey-owner: IAM→IS15، CMS/appearance→IS11، Pricing/FX→IS02، engine budget→IS09، AI policy→IS14، runtime→IS16. لا نقل settings كلها لأحدهم أو بناء endpoints عامة تتيح تعديل keys الغير.
5. النسخ المشتقة تحمل ownerRef/revision/asOf/purpose/privacy وتُعاد توليدها؛ Control لا يصحح رصيداً بتعديل read-model. النقد مبلغ بالوحدة الصغرى والعملة والدقة حسب العقد لا float مبهم، دون تغيير سياسة الحساب القائمة.
6. Customer Identity يبقى منفصلاً سياقياً عن Staff IAM داخل IS15؛ حسابات موظفين وتجّار/زبائن audiences وأدوار مختلفة، لا تحويل customer token إلى session موظف. بيانات مستلم الطلب للتجارة، وعلاقة CRM لا password vault.
7. في ayweb_payments/payments/payment_transactions ومراجع الربط يلزم fact-level reconciliation قبل اعتماد أي مصدر موحد. لا دمج سطحي أو حذف السجل الأصلي؛ المدفوع والمتبقي وحقيقة محاولة مزود أشياء مختلفة.

حدود DEC-020/021 المعتمدة محفوظة. الاستضافة الحالية لا تعني طمأنة بلا قفل أو test؛ جرد SQLite القديم وثيقة تاريخية لقاعدة تجريبية لا قياس إنتاج جديد ولا دليل أن كل schema الحالي يطابقها.
