# ZAYROVI × WHS — WP00–WP14 execution status and continuation plan

Updated: 2026-12-11. This is the working execution plan, not a release qualification. It follows the WP00–WP14 goals and closure gates in `ZAYROVI_WHS_COMPREHENSIVE_IMPLEMENTATION_STATUS_AND_FINAL_GAP_ASSESSMENT.pdf` (11 Dec 2026); it does not redefine them.

## Branch / preservation

- ZAYROVI branch: `arena/continuation-20261211`.
- ZAYROVI latest local commit: `00079778 feat(commerce): add order fulfillment group snapshots`.
- WHS branch: `arena/continuation-20261211-whs`.
- WHS latest committed baseline: `bd336f9 feat(whs): expose authorized purchase card projections`.
- Worktrees contain earlier uncommitted work. Preserve it; do not clean, reset, rebase, switch branches, or replace existing systems.
- No Push, Merge, production migration, or production configuration change is authorized.
- There is no branch that contains a completed, WP00–WP14-qualified ZAYROVI × WHS implementation. The ZAYROVI branch above contains the current working copy and committed WP02 groundwork only; use that exact branch name to locate it.

## Evidence levels used below

- **Local implementation**: source exists in the worktree/commit.
- **Local tests/build**: unit, mocked, or in-process HTTP tests; these do not prove cross-service transport or database durability.
- **Cross-service HTTP**: not established unless both actual service applications were running and the test crossed the network boundary.
- **WHS persistence**: not established unless exact rows were queried from a disposable WHS PostgreSQL database/read API after the request.
- **Render**: not established unless a separately configured test service and database were used.

## WP status

| WP | Status from current workspace evidence | Remaining closure work |
|---|---|---|
| WP00 Evidence freeze & branch safety | **In progress / maintained**. Current branch names and HEADs recorded above; earlier work preserved. | Keep branch/worktree evidence current. No destructive Git operations. Commit only independently completed units. |
| WP01 Cross-system contract v1 | **Drafted, not cross-system qualified**. Contract file: `docs/integrations/zayrovi-whs-purchase-card-v1.md`; sender, receiver DTO and ACK guards are in both projects. | Contract fixture parity across repos; positive/negative HTTP, ACK mismatch, auth, replay/conflict and version-compatibility tests against both running services. |
| WP02 Commerce order & fulfillment groups | **Local unit delivered and committed** as `00079778`. Mixed STOCK/PROCUREMENT/UNRESOLVED snapshots are created under the master order and summarized in customer/admin detail. ZAYROVI target tests passed 50/50. | Add remaining source-provenance/partial-snapshot cases as needed under the PDF gates; do not call full cross-system order-to-stock fulfillment complete. |
| WP03 Payment/deposit idempotency & eligibility | **Partial existing ZAYROVI implementation**; prior focused commerce-cycle tests passed. | Verify webhook retry/out-of-order/manual approval, single-card eligibility, mixed exclusions and no rollback on dispatch failure against the complete acceptance matrix. Keep existing payment policy unchanged. |
| WP04 WHS Purchase Card receiver projection | **Local implementation in WHS worktree**: versioned DTO, idempotent Purchase Card, Expected Arrival and parcel/shipment/carton projection, ACK identifiers, authorized read projection. Prisma validation/generation/build and receiver/controller tests passed locally (8/8). | Apply/review migration only in disposable DB; real authenticated HTTP, DB read-after-write, duplicate, changed-content conflict and authorized visibility. No production migration. |
| WP05 Outbox/ACK/retry | **Partial local implementation in both projects**. ZAYROVI outbox has bounded retry, dead-letter and strict ACK validation; earlier commerce-cycle suite passed 20/20. | Actual local HTTP between ZAYROVI and WHS; outage, timeout-after-commit, duplicate, mismatch and retry with WHS DB verification. |
| WP06 WHS Receiving/identity/photos/discrepancies | **Substantial existing WHS implementation**. Receiving/shipments/carton/expected-arrival target suites passed 118/118. | Complete evidence that actual received/damage/shortage/photo metadata events reach CRM; verify photo authorization and event read-after-write. |
| WP07 Customer CRM timeline/notifications | **Partial**. ZAYROVI inbound WHS event gateway and customer-scoped CRM surfaces exist; WHS-side event delivery through a durable outbound queue is not qualified. | Define/version the event contract, durable dispatch and dedupe; verify timeline, customer isolation, preferences, retries and media access end-to-end. |
| WP08 WHS inventory ledger/availability | **Partial existing ArticleUnit ledger**; ArticleUnits are created from physical scan/receiving flows. | Add/qualify authoritative availability query, reconciliation/freshness rules and tests proving only actual receiving creates stock; agree API contract before CRM consumes it. |
| WP09 Physical reservations | **Active local development, not complete**. Additive Prisma reservation schema/migration and an initial service/API are in WHS worktree; reservation-to-pick consumption guard is being integrated. | Finish tests (idempotency, contention, expiry/release, no oversell, fulfillment consumption), audit trail, migration review and availability linkage. Validate against a disposable PostgreSQL DB before closing. |
| WP10 Stock fulfillment | **Partial existing WHS fulfillment flows**; not yet linked to confirmed ZAYROVI stock groups over HTTP. | Real local flow: reserve → pick/pack/dispatch/tracking, pick-short and customer isolation, state ownership and read-after-write. |
| WP11 France → Tunisia transfers | **Not implemented as a dedicated transfer aggregate** in the inspected WHS schema. | Add WHS-owned transfer lifecycle and inventory handoff; define CRM milestone mapping. Test dispatch/transit/arrival/receipt exactly once, duplicate/loss/discrepancy/cancellation. Use configured warehouse IDs, never guessed production IDs. |
| WP12 Hybrid orchestration | **Local ZAYROVI groups support independent STOCK/PROCUREMENT/UNRESOLVED lanes; orchestration not end-to-end complete.** | Connect Stock and Procurement groups without a second master order; test independent partial completion and customer status aggregation across both systems. |
| WP13 Security/permissions/audit/ops | **Partial existing auth, HMAC, permissions, audits, outbox and bounded retry.** | Negative auth, credential rotation/replay, correlated audit, PII review, operator dead-letter/replay UI and secret-free logs. |
| WP14 End-to-end qualification/release record | **Not qualified.** | Disposable environment matrix for Procurement, Stock, Hybrid, partial/damaged receiving, duplicates, outage/retry/ACK, customer isolation, transfer and cancellation; preserve redacted payloads, correlation IDs, DB row IDs, reports and commit refs. |

## Execution sequence (parallel by ownership; dependencies preserved)

1. **WHS / WP09 reservations**: complete service invariants and tests; guard picking so a held article cannot be consumed by a different fulfillment group. Keep reservation internal until the ZAYROVI↔WHS reservation contract is explicitly versioned.
2. **Both / WP01 + WP05**: freeze exact Purchase Card request/ACK fixtures; add executable local two-app HTTP harness. For database proof, use an isolated PostgreSQL database only. Current workspace has neither Docker/Podman nor a local PostgreSQL server; this blocks only those specific environment-dependent gates, not source development.
3. **WHS / WP06–08**: close Receiving → CRM event delivery and verify physical ledger/availability. WHS owns physical receipt and inventory; CRM owns customer-facing projection.
4. **ZAYROVI / WP03 and WP07**: complete eligibility, event dedupe and timeline/notification mapping without changing payment/cancellation/refund policy or leaking customer PII.
5. **WHS / WP10–11 and both / WP12**: Stock Fulfillment, France→Tunisia transfer, then Hybrid orchestration after required contracts and dependencies are stable.
6. **Both / WP13–14**: security/operations matrix and full disposable end-to-end qualification.
7. **Commits**: commit each unit only after its own applicable acceptance gates pass. Never Push/Merge or touch Production without separate authorization.

## Environment and Render facts

See `docs/integrations/render-api-environment-inventory.md` for source-derived endpoint paths, variable names, secret direction and the Render test checklist. Actual Render origins, service names, production values and secrets are intentionally not guessed and were not changed.
