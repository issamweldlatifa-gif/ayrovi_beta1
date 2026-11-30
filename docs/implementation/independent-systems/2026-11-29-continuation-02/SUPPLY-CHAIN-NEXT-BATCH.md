# Inventory → Purchasing → Logistics — dependency characterization started

After the Story verification and Hero contract work, the existing-domain dependency baseline was executed: `supply-characterization-05`, **87 passed, zero failed, six files**. This is characterization/preparation, **not an independent-system port or production certification**. No quantities, procurement rules, recipient identity, delivery/payment inference or carrier configuration was changed.

## Inventory first

Inspected `src/inventory/{routes,stock,stocktakes,permissions,validation,types,bootstrap,audit}.ts`. Existing state remains `inventory_stock_items`, append-only `inventory_stock_movements`, stocktake header/lines and shared Catalogue references. `recordMovement` is the established quantity mutation path; negative quantities/reasons/action permissions and stocktake approval remain its domain contract, not CMS/Catalogue decisions. Physical count takes expected quantities; only separate approval applies variance.

Existing tests exercise schema/reopen, product-reference isolation, movement immutability/reasons/idempotency, stocktake count/submit/approve/reject and legacy authority. Existing functions use savepoints and audit calls with different boundaries; do not route through HTTP handlers or assume every audit is inside its function's savepoint. The independent caller must wrap local mutation + all audit/receipt effects atomically, with current explicit Inventory membership/session/CSRF and resource/action permission. No automatic role grant or shared-identity access.

Next executable group: bounded stock item read/detail and a reference-only item mutation, then movement recording and stocktake aggregate. Snapshot revision must include relevant item/count lines and movements, not header timestamp only; quantities that changed after a count cannot be silently overwritten. Preserve location/variant identity and existing movement journal rules. Characterize existing globally looked-up movement idempotency keys versus system/user-scoped command keys; wrong-payload replay must conflict before calling the domain function. Prove duplicate/retry/stale/rollback/reopen/public-availability parity before claiming this group complete.

## Purchasing after Inventory contract

Inspected `src/purchasing/{routes,orders,receipts,suppliers,permissions,bootstrap,audit}.ts`. Existing order/line/receipt/supplier identities stay authoritative. Purchase order submit/approve/reject/cancel and goods receipt draft/post/discard are distinct actions; stock receipt is not procurement approval or Finance payment.

`receipts.ts` calls Inventory `createStockItem`/`recordMovement`, not direct quantity UPDATE. Existing partial/over-receipt and quality rules stay unchanged: GOOD enters; DAMAGED enters then exits; REJECTED does not count as received. POSTED receipts remain immutable under existing rules. Do not invent a price/quote/refund policy or treat procurement request/source availability as approved stock.

Port prerequisites: Inventory wrapper/revision/receipt contract proven; capture PO + lines + previous POSTED receipts and linked movement identities in relevant revisions; preserve totals/currency/exchange-rate semantics; atomic order/receipt/movement/audit/receipt rollback; concurrent partial receipts must not exceed committed quantities; reference-aware supplier disable/delete. Do not confuse existing `write` vs `create/update/approve` permission vocabulary. Each must be explicitly mapped/tested rather than simplified to one broad capability.

## Logistics third, without collapsing domains

There is no single canonical `src/logistics` module to rename. Current fulfillment/delivery surfaces cross existing order/delivery tables, Admin routes, shipping tracking and arrival ingestion. Inspected `src/shipping/{tracking,dhlRead,dhlRoutes}.ts` and `src/arrival-ingestion/warehouseDispatchService.ts` plus shared delivery-mode contracts.

- Warehouse dispatch sends an **EXPECTED arrival**, not physical goods receipt. Existing stable card ID/remote key and local READY_TO_SEND/SENDING/SENT/SEND_FAILED records do not alone prove uncertain remote completion. Preserve recipient identifiers and classification; no phone-based identity merge (DEC020).
- Existing DHL endpoint is read-only lookup with saved tracking reference, explicit approved setup/team/MFA and local throttling. It is not a shipment purchase, shipment state mutation or payment confirmation. Tests inject a fake fetch and never use real DHL/warehouse credentials or services.
- Checkout delivery-mode/reference data and order/payment/fulfillment states remain separate. A deposit does not mean fully paid or fulfillable. Reserve allocation is not refund execution; study v0.2 D4 remains deferred.

Port prerequisites: enumerate all local/remote writers first, keep local durable intention vs remote confirmation explicit, reconcile response loss by stable upstream identity before retry, never wrap network calls in the synchronous command executor. Logistics consumes verified Inventory/Purchasing/Commerce contracts, not CMS projections or source discovery. Existing settings/publishers/experiments and old routes remain until exclusive cutover is evidenced.

## Evidence and remaining work

Profile `tests/setup/vitest.systems-supply-characterization.config.mts` runs existing Inventory/Purchasing foundation, arrival warehouse-dispatch/operational fields, delivery-mode and DHL boundary suites in the same isolated clean/offline runner. It deliberately does not label these existing legacy operations as new independent commands. No real warehouse call, carrier call, stock migration, Finance migration or provider setup occurred. Implement and verify each operation group in the dependency order above; the system-wide completion claim remains explicitly false.
