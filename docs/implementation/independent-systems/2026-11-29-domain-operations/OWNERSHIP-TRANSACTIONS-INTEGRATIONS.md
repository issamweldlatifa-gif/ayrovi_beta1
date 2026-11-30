# Implemented domain contracts — Catalogue, CRM, CMS

## Status and authority

Continuation of the owner-authorized Independent Systems implementation. These are contracts enforced by running source and synthetic HTTP tests, not a proposed replacement system or an assertion that all G2–G8 gates are closed. No deployment, infrastructure change, real-data migration or business-policy replacement is included.

`shared/systemOwnership.ts` is the executable field-ownership declaration. Application ports are `src/catalogue/systemOperations.ts`, `src/crm/systemOperations.ts`, `src/cms/news.ts`. HTTP authorization is separate in `src/independent-systems/operationalRoutes.ts`; command transaction/retry mechanics are in `commands.ts`. The old Catalogue/CRM/Admin routers are NOT remounted as independent systems, no Admin cookie is fabricated and no role/grant bootstrap occurs on these ports.

## Data ownership enforced in this increment

| Owner | Authoritative writes | Explicitly excluded |
|---|---|---|
| Catalogue | Product definition; immutable generated product identity/code; SKU/variant definition; categories; brands; attribute definitions/values; media references; compatibility mirrors (`products.category`, `brand_name`, primary `image`) | Selling/source/compare-at prices, currency, pricing inputs/results, quantities, reservations, payments, fulfillment, visibility conversion, order snapshots |
| Commerce | Existing price/quote/order/contact logic and agreed snapshots remain at their current authority | No new commercial policy or Group3 lifecycle is supplied by Catalogue |
| Inventory | Existing stock and movement/reservation transaction | Catalogue may reference product/variant IDs but cannot mutate these records |
| CRM | `crm360_*` relationships, contacts, explicit reference links, activities, notes, tasks/follow-ups and timeline events exposed by the port | `customer_accounts` identity/security/verification, Commerce recipients/contacts/orders, supplier master writes, payment/stock mutation; no phone-based merge |
| CMS | News editorial row and publication state/date, existing product/arrival reference IDs | No product/stock/price changes or asset deletion. Stories/Reels/Hero and content-product creation remain in their current legacy path pending their separate integration contracts |
| Administration | Existing shared identity governance and explicit system memberships | Membership never creates a domain role grant, a customer identity, or another system's session |

A new Catalogue draft uses the existing service/database defaults for unpriced fields; the port cannot set a price. Publication is a separately authorized action; it is NOT a trusted commercial quote. Existing cart/checkout price/stock checks remain mandatory. No fee, deposit, refund percentage, commercial state or major responsibility is invented.

Product update rejects fields outside `DEFINITION_FIELDS`. Product `status` is excluded from ordinary create/edit payloads: new definitions are drafts; transitions require `catalogue:approve`, and archive requires `catalogue:archive`. Variant/category archive cannot be smuggled through ordinary status updates. Brand archive requires `catalogue:archive` plus its existing brand-update authority (the legacy brand contract has no separate delete route). Category rename through the new port updates its legacy display mirror in the same transaction. Brand and primary-media mirrors reuse the existing services.

## Actual callable boundary

Enabled only under `ZAYROVI_INDEPENDENT_SYSTEMS=on`, same approved host/process and existing DB instance:

- `/api/systems/catalogue/operations`
- `/api/systems/crm/operations`
- `/api/systems/cms/operations`

Common endpoints:

- `GET /contracts`: implemented ownership and exact command/action/resource/field/capability declarations; requires that system's read authority.
- `GET /:resource`: bounded list, `{success:true,data:{items,pagination}}`.
- `GET /:resource/:id`: detail plus opaque `revision`, or 404. Catalogue product detail includes variants/media/attributes; CRM party detail includes only its relationship/contact/link aggregate, NOT the legacy Commerce/customer360 projection.
- `POST /commands/:command`: explicit allowlisted command and field vocabulary; unknown commands/resources return 404 (including prototype-property names).
- CRM additionally `GET /parties/:id/timeline`: existing timeline and next-action read, independently gated by timeline permission.

Supported lists: Catalogue products/categories/brands/attributes; CRM parties/tasks/activities/contacts/notes; CMS news. Detail currently implemented for Catalogue's four resources, CRM parties/tasks/activities, and CMS news; CRM contact/note individual detail remains unported (list/create are implemented).

Runtime contract evidence from a successful run records every command actually exercised. Current command set:

- Catalogue: product create/update/status/archive; variant create/update/archive; media add/primary/remove; category create/update/archive; brand create/update/archive; attribute create.
- CRM: party create/update/archive/link; contact create; task create/update/transition; activity create; note create.
- CMS: news create/update/publish/schedule/draft/archive.

These are 33 implemented commands, not 33 invented domain capabilities or claims that every legacy operation has moved.

## Authorization and isolation contract

Every request requires a valid session for that exact system and an explicit active membership. Writes require strict origin and the current system's CSRF token. Commands require BOTH the named write/approve/archive capability and the explicit system read capability; write does not implicitly grant read. Existing ERP action/resource permission is also required for both verbs. No automatic conversion of old memberships occurs; existing read-only memberships stay read-only.

The initial port supports only existing `scope='all'` authority because its lists are global. Narrow-scope grants are refused, not widened into unfiltered lists. Existing legacy role behavior remains in the existing permission engine; no global-policy rewrite is made. This is containment, NOT completed branch/tenant/row-scope support.

The current session/membership/password/MFA/CSRF and current role authority are rechecked inside the command transaction, including on retry/replay. Live CMS edits additionally require `cms:publish`; ordinary editorial write cannot bypass the publication capability by updating an already published/scheduled row. Denials use the central access audit and never bootstrap missing grants or sequences.

## Transaction and retry contract

Request body:

```json
{"input":{"name":"Example definition"},"targetId":"existing-id","expectedRevision":"opaque-revision-from-detail"}
```

Create commands omit target/revision. Targeted commands require a fresh detail revision; absent revision is 428, changed snapshot is 409, unknown target is 404. Product child commands target the product aggregate and validate that the variant/media actually belongs to that product. Legacy writes affecting the aggregate invalidate the revision too. The client must reload and reconcile rather than blindly overwrite a newer edit.

Every command requires an `Idempotency-Key` (8–128 URL-safe identifier characters). Successful response is `{success:true,data:...,replayed:false}`; a committed same-key/same-input retry by the same authorized user/system returns the recorded result with `replayed:true`. Key reuse with different command/input/revision is 409. Keys are isolated by `(system_key,user_id,key)`; the original session token is not an ownership key. Authority is checked before any replayed result is returned.

The outer SQLite transaction encloses domain numbering, nested service writes, attribute values, definition/display mirrors, central audit/derived events, local CRM notification/outbox intentions and the success receipt. A domain validation failure, thrown SQL/audit error or receipt failure rolls back the whole command, including sequence consumption. Nested legacy service transactions remain savepoints; errors returned as `{ok:false}` become rollback-causing command failures. No asynchronous/network operation is permitted in this local transaction.

No receipt is stored for failure. Retry after an uncertain outcome is safe: either the original receipt exists, or all its writes rolled back. The staff UI retains a pending key in memory on transport/server uncertainty and offers reconfirmation; it blocks a different command while that outcome remains unresolved. The test suite simulates losing an HTTP response AFTER commit, then presses the actual retry control and checks one product/one create audit.

This guarantees retry safety for the local DB effects, NOT exactly-once external delivery or arbitrary distributed transactions. There is no new network decomposition of purchasing/stock/financial effects.

## Integration contracts and evidence obligations

| ID | Producer → consumer | Preserved contract / mechanism |
|---|---|---|
| CAT-COM-01 | Catalogue → Commerce | Same product/variant IDs; no reprice of existing order items or price snapshots. A synthetic real Catalogue cart/order reserves stock through existing code, then definition editing must leave nonempty order/payment/movement rows unchanged. |
| CAT-INV-01 | Catalogue ↔ Inventory | Definition IDs and variant ownership only; all quantities/reservations/movements stay Inventory/existing order transaction. No network split. |
| CAT-COMPAT-01 | Canonical definition → old consumers | Existing tables retained; category/brand/primary-image display mirrors updated atomically by their named adapters; no duplicate product store. Legacy writers remain a compatibility exception until reconciliation/cutover. |
| CRM-ID-01 | Identity → CRM | Employee identity is resolved from the shared staff account for audit/timeline; customer-account links are explicit references only. Phone/contact input cannot create account verification or merge identities. |
| CRM-COM-01 | CRM → Commerce/Identity/Suppliers | Explicit validated reference IDs may be linked; no target row is modified. New relationship detail intentionally excludes the legacy joined financial/order projection and its broader data exposure. |
| CRM-NOTIFY-01 | CRM → existing notification channel | Existing in-app notification/outbox intentions only; same transaction and receipt prevent duplicate enqueue on retry. Existing delivery failure semantics are not replaced. |
| CMS-CAT-01 | Catalogue → CMS | Existing `product_id` reference, checked for existence; no new product/price/stock write from News. Public reader sees the same news identity and existing publication semantics. |
| CMS-LIFE-01 | Shared lifecycle → legacy/new CMS | `normalizeTimestamp` and `normalizePublicationLifecycle` extracted verbatim from Admin into `src/cms/publicationLifecycle.ts`. Both old and new paths call those rules; extraction parity hashes and HTTP lifecycle tests are retained. |
| CMS-PRICE-01 | Legacy temporary content products → Commerce pricing | NOT migrated. Existing legacy path calls a pricing side effect; it cannot be moved to Catalogue by remounting its router. A protected Commerce pricing adapter and atomic integration tests are still required. |
| FILES-01 | Catalogue/CMS → storage | Validate public media references with existing policy; never fetch arbitrary URLs or delete underlying files. Private proof/invoice/document paths remain inaccessible here and existing file guards stay unchanged. |
| RECEIVE-01 | Purchasing → Inventory | Existing receipt/movement atomicity remains untouched; dependency regression suite includes current Purchasing/Inventory tests. No command here implements receiving or material policy. |

## Bounds and scaling/extraction limits

- Lists validate integer pages 1–100000 and page sizes 1–100. Queries are parameterized and resource/table names are closed mappings, never caller-controlled SQL.
- Product child snapshots and relationship link/contact aggregates cap at 1000 each (read at most 1001 to detect overflow). Larger aggregates return 413 and require a paginated migration path; no unbounded in-memory promise is made.
- Command envelopes are <=64 KiB; stored response <=256 KiB. Receipt child FK uses its composite primary-key prefix as a covering lookup index. Tests check integrity and two real-file reopens with a persisted command retry.
- Receipts are private local application data, including domain response contents. They are not exposed by a public lookup endpoint. No auto-deletion/retention policy is invented: retention, disk-growth measurements and externalized delivery/extraction remain release/extraction work.
- Same SQLite/process and direct typed domain calls are intentional now. Independent physical DBs, remote ports, distributed locks/throttles or independently deployed services are NOT verified.
- The old Admin can still write mixed fields for compatibility. The new boundary is real and enforced on its ports, but exclusive table-write ownership and retirement of all old operations are NOT complete.

## Readiness and rollback

No production publication has occurred. Existing feature-off behavior remains available. Disabling the feature removes new entry/operation routes but does not delete its tables, command receipts or audit. Any successful new definition/news/CRM writes remain in the shared canonical tables and are visible to legacy readers; rollback is not an excuse to erase them or restore an old database over later transactions.

Before an affected release: authorized representative DB/files capture and recovery; exact deployed revision/runtime identification; current business/financial/file compatibility; UI/browser/mobile/CSP/proxy verification; representative growth and latency; rollback/reconciliation drill. Existing `order_refunds.account_id` remains specifically recorded for review before Finance/account-affecting migration, not fixed by this increment.

The 56-screen transition ledger separates this increment's actual command coverage from legacy fallback. It is not a falsely completed runtime manifest for all 56 workflows. Full remaining action/SQL/job/private-file/transaction ownership for unported screens remains a G2 gate, to be closed with those migrations rather than replaced by static routing labels.
