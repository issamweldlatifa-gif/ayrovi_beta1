# 5. التكاملات والاعتماديات

الرسم diagrams/02-contract-dependencies.svg يقسم الروابط إلى أعمال وخدمات مشتركة. سجل 04 يعرّف 20 عائلة عقد مقترحة بأقل fields وحدود وفشل؛ لا يعني إضافة كل endpoint الآن.

| العقد | من → إلى | الوظيفة | الذرية والفشل |
|---|---|---|---|
| CT01 | IS15 → ALL | Identity/session & membership | Fail closed for missing/revoked grants; local validated session with bounded lifetime; admin control-plane outage never becomes allow-all |
| CT02 | IS02 → IS04 | Read approved product revision | Fail quote safely on unknown identity; historical order snapshot remains readable |
| CT03 | IS02 → IS03 | Payment intent and confirmed fact | Idempotency; verify amount/currency/intent before state transition; no blind paid=true |
| CT04 | IS02 → IS05 | Reserve/release available stock | Atomic concurrency gate; bounded reservation lifetime by policy; no shared stock SQL |
| CT05 | IS06 → IS05 | Post goods receipt / stock movements | Preserve current SAVEPOINT behavior; future extraction needs pending/confirmed workflow and reconciliation before remote adapter |
| CT06 | IS07 → IS06 | Link reviewed arrival to receipt | Human review; do not count OCR as received stock |
| CT07 | IS02 → IS07 | Fulfillment request / tracking fact | Eligibility policy approved first; no delivery claim from queue ack; compensate/cancel explicitly |
| CT08 | IS10 → IS02 | Acquisition/cart/order bridge | Stable links, idempotency and reconciliation; do not invent common PAID truth |
| CT09 | IS10 → IS03 | Link acquisition funding/payment reference | One reconciliation rule per fact; conflict goes exception queue |
| CT10 | IS08 → IS02 | Authorized order context | Mask PII, deny by scope, unavailable context does not destroy CRM tasks |
| CT11 | IS11 → IS04 | Published product link | Missing product shown unavailable; no automatic publication |
| CT12 | IS09 → IS02 | Source snapshot to trusted quote | Stale/absent evidence requires refresh/review not fabricated stock |
| CT13 | IS09 → IS14 | ProductIntel / evaluation input | Versioned candidate interface; engines retain provider implementations |
| CT14 | IS12 → IS04 | Merchant offer review / catalogue link | Future contract: no offer self-approval or owner overwrite |
| CT15 | IS13 → IS11 | Sponsored placement request | Future contract: consent and policy; fail closed on missing approval |
| CT16 | IS13 → IS03 | Campaign receivable / settlement reference | Future financial policy and reconciliation first |
| CT17 | ALL → IS01 | Executive read projection feed | Last-updated + stale indicator; replay idempotent; no cross-domain SQL joins in final target |
| CT18 | ALL → IS15 | Security/business audit append | Critical writes need atomic local audit intent or fail; replicate centrally with reconciliation |
| CT19 | ALL → IS16 | Job/file/notification delivery | Bounded retries/DLQ; domain-signed authorization context; no blanket service-user permissions |
| CT20 | IS16 → ALL | Transport delivery / retry receipt | At-least-once delivery + consumer deduplication, no exactly-once claim |

### بروتوكول العقود المقترح

- الأمر/query له schema version وactor/system audience/scope/resourceRef/requestId/correlationId/expectedVersion عند التنازع؛ idempotencyKey للكتابات ذات الأثر، timeout محدد وpagination وحد أعلى. responder لا يثق في actor JSON عادي قادم من browser.
- status errors ثابتة: UNAUTHENTICATED / FORBIDDEN / CONFLICT / STALE_REFERENCE / VALIDATION / TEMPORARY_UNAVAILABLE / NOT_IMPLEMENTED. مثال مخطط وليس API حالياً: ConfirmPayment(orderRef, attemptRef, evidenceRef, amountMinor, currency, idempotencyKey) يعيد paymentFactRef/version/outcome؛ Commerce يقرر انتقاله بعقده، لا دفع أو PAID من جهة العرض.
- Event envelope: eventId/producerSystem/type/schemaVersion/aggregateId/aggregateVersion/occurredAt/correlationId/minimalPayload. المنتج يملك الحقيقة وoutbox intent داخل نفس commit، المستهلك يملك inbox/dedup والoffset وإصلاح إسقاطه؛ IS16 dispatcher لا يغيّر payload ليصنع حقيقة. at-least-once لا exactly-once.
- في المرحلة المحلية استدعاءات typed ports لا HTTP loopback بين كل موديول؛ بنود transport/auth/timeouts تُختبر عبر adapter شبكة لاحقاً. الأنواع وحدها لا تتحقق من payload خارج العملية؛ runtime validation لازمة عند الحدود.
- لا chains متزامنة طويلة ولا دورات مطلوبة وقت boot: اكتب في المالك، وافصل side effects. shared IAM والسياسة والتخزين تبعيات معروفة لا استقلال وهمي. IS01/IS14 لا يكونان شرط تشغيل لكل طلب/محرك لمجرد التقارير والذكاء.
- topology لا يعني نشر جميع الروابط أو الاعتماد على provider مدفوع. Secrets خادمية فقط؛ ضوابط الكلفة القائمة لا ترفع، Stripe يبقى test-only.

### الاستلام والمخزون حالة مانعة للاستخراج السريع

E13 يثبت savepoint يجمع تحديث receipt وحركات Inventory. محلياً نحفظ وحدة transaction/context عبر خدمات المالكين من composition root؛ لا foreign SQL بالواجهة الجديدة. النقل إلى خادمين يحتاج إعادة تصميم workflow إلى receipt PENDING_STOCK ثم stock operation idempotent وack وإقفال POSTED، مع reconciliation/compensation مدروسة وعدم إتاحة كمية مرتين. **هذا التغيير غير معتمد** ويحتاج سياسة حالات واختبارات fault injection قبل الاستخراج؛ لا ندعي إمكان النقل بتبديل URL وحده.
