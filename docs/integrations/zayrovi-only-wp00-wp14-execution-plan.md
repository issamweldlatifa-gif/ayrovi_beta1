# ZAYROVI-only execution plan — WP00–WP14

Updated: 2026-12-11. This document defines the remaining implementation **owned by ZAYROVI only**, following the work-package closure criteria in the prior PDF. WHS work is not included here except as an external contract/dependency. No ZAYROVI source is pushed, merged, or deployed by this plan.

## Branch and current copy

- Exact ZAYROVI branch: `arena/continuation-20261211`.
- Current local HEAD at this update: `17a3b00e docs(zayrovi): scope WP00-WP14 execution plan`.
- WP02 code commit on this branch: `00079778 feat(commerce): add order fulfillment group snapshots`.
- This branch contains the current ZAYROVI working copy, **not a completed WP00–WP14 release**. There is no complete qualified branch yet.
- Existing uncommitted ZAYROVI Outbox/ACK work is retained in this worktree. Do not reset, clean, rebase, switch branch, or replace existing flows.

## ZAYROVI-owned work by WP

| WP | ZAYROVI responsibility | Current state and next execution |
|---|---|---|
| WP00 | Preserve branch, baseline and prior commits. | Branch recorded above. Keep unrelated local work intact; commit each ZAYROVI unit only after its criteria pass. No Push/Merge/Production. |
| WP01 | Own CRM boundary contract, stable IDs, event/correlation identity, allowed states/errors, privacy-safe customer reference, ACK validation fixtures. | Purchase Card v1 is documented and implemented in sender/receiver-adjacent contract code. Next: share executable request/ACK fixtures with the WHS-side implementation and test negative/positive cases over HTTP. |
| WP02 | Commerce master order and fulfillment groups; provenance and customer/admin read model. | Local implementation committed as `00079778`; in-process HTTP mixed cart test covers STOCK, PROCUREMENT, UNRESOLVED, customer detail and safe replay. ZAYROVI target tests passed 50/50. |
| WP03 | Payment/deposit eligibility and single Purchase Card creation. | Existing sourcing handoff is present. Next: exercise webhook retry/out-of-order/manual approval, one-card idempotency, non-eligible and mixed exclusions, and ensure dispatch failure never rolls back payment. Preserve current payment/deposit/cancellation/refund semantics. |
| WP04 | No WHS receiver ownership. ZAYROVI responsibilities: build a privacy-safe Purchase Card payload and validate projection ACK. | Sender/ACK validation is in local code; WHS receiver implementation and DB migration belong to WHS. ZAYROVI must not claim receiver persistence until the other service has passed read-after-write. |
| WP05 | Durable Purchase Card dispatch Outbox, stable idempotency, bounded retry, dead-letter and operator replay. | Local changes exist in `src/commerce-cycle/{bootstrap,routes,whsDispatch}.ts` and `src/server.ts`, with test updates. Latest targeted ZAYROVI run passed 46/46 across `commerce-cycle` and `checkout-order-rules`; client/server/landing build and `git diff --check` passed. Cross-service HTTP/DB gates are still open, so WP05 is not closed or committed as a completed unit. |
| WP06 | Accept authenticated WHS milestones through CRM; match parcels/cards without guessing and preserve unknown events honestly. | ZAYROVI inbound HMAC endpoint exists in `src/commerce-cycle/inbound.ts`. Next: align WHS event fixtures, test signature/duplicate/unmatched/partial/damaged/completed events over HTTP, persist CRM event history, and make handling replay-safe. |
| WP07 | CRM Timeline, customer-scoped status, notification preferences and dedupe. | Existing customer and notification surfaces are present. Next: map approved WHS milestones, dedupe events, honor channel preference/opt-out, test customer isolation and failures; never expose WHS-only photo URLs or PII. |
| WP08 | Consume WHS availability as a read-only physical-stock fact. | No qualified shared availability API contract/evidence yet. First agree versioned API/identity/freshness semantics; then add ZAYROVI read/UX behavior without maintaining a competing physical ledger. |
| WP09 | Request/release reservations through WHS contract; retain only CRM order/group references and operation status. | No qualified ZAYROVI↔WHS reservation API contract yet. Do not call a speculative endpoint. After contract freeze, add sender/client, retries, correlation and compensation behavior; WHS remains owner of physical reservations. |
| WP10 | Route STOCK fulfillment groups to WHS; roll up pick/pack/dispatch/tracking milestones to the master order. | Not E2E qualified. Build against approved WHS APIs/events, keep one ZAYROVI master order, and test customer isolation, pick short and state ownership. |
| WP11 | Map France→Tunisia transfer events into CRM/customer milestones. | ZAYROVI mapping not complete. WHS owns physical transfer and inventory handoff; implement only after agreed event/state contract. Do not infer transfer price, fees, cancellation or refund rules. |
| WP12 | Hybrid roll-up across independent STOCK and PROCUREMENT groups under one master order. | WP02 groundwork exists. Next: connect both group results and partial completion without creating a second master order; test aggregate status and customer display over service boundaries. |
| WP13 | ZAYROVI integration auth, secret handling, correlated audit, dead-letter operator controls and privacy review. | HMAC/API-key handling and audit foundations exist. Next: auth-negative/key-rotation/replay tests, log redaction, operator DLQ/replay permissions and PII review. Never place server secrets in browser code. |
| WP14 | ZAYROVI evidence and release record for the end-to-end journey. | Not qualified. Preserve redacted requests/responses, event/correlation IDs, WHS row IDs supplied by authorized read-after-write, test logs and commit refs. Render tests are separate from local tests. |

## Execution order from the ZAYROVI side

1. **Finish WP05 local Outbox unit now**: rerun `tests/commerce-cycle.test.ts`, checkout/payment eligibility tests, server/client build and `git diff --check`; fix failures; commit the Outbox unit separately if all local gates pass.
2. **Close WP03 locally**: add the missing eligibility/retry/idempotency cases and tests; preserve existing money and cancellation policy; commit only after its gates pass.
3. **Complete WP06 inbound event processing**: contract fixture parity first; add event dedupe and state-transition tests in ZAYROVI; then run a local HTTP test when the actual WHS test service can be started.
4. **Implement WP07 CRM timeline/notification mapping** on top of approved, sanitized event identities; test idempotency, preferences and customer isolation.
5. **Implement WP08–WP12 integration clients/roll-ups** only after the WHS-owned availability, reservation, fulfillment and transfer contracts are versioned. ZAYROVI remains the sole owner of Commerce/CRM/master order; WHS remains sole owner of physical inventory and warehouse operations.
6. **WP13 security and WP14 qualification** after the above units; record evidence level separately for local unit tests, in-process HTTP, cross-service HTTP, WHS DB read-after-write and Render test service.

## ZAYROVI environment/configuration (source-derived; no values guessed)

- `WAREHOUSE_API_URL`: base URL used by the existing Arrival/Shipment dispatchers.
- `WAREHOUSE_API_KEY`: server-side legacy integration credential; must match the WHS-side configured secret or an approved registered API client.
- `WHS_FRANCE_API_KEY`, `WHS_TUNISIA_API_KEY`: server-side per-warehouse secrets referenced by name from ZAYROVI warehouse rows; never store their values in the database or frontend.
- `DATABASE_PATH`: ZAYROVI SQLite persistence path; Render disk path/backup settings must come from the actual service configuration.
- `PORT`, `NODE_ENV`, `PUBLIC_BASE_URL`, `CORS_ORIGINS`: set from verified ZAYROVI Render service/domain values.

Actual Render hostnames, database paths, secrets and service names are not available from the checked-in source and must not be fabricated. No Render setting is changed by this document.
