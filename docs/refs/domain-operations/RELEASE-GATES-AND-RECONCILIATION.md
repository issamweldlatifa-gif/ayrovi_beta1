# Release gates and non-destructive rollback/reconciliation

## Decision for this increment: NOT DEPLOYED / NOT RELEASE-READY

The owner has authorized execution and eventual deployment to the existing beta1 host. This is a technical readiness hold, not a request to reauthorize ordinary implementation or a resurrected UNASSIGNED Release Manager restriction. Do not equate synthetic test success, copied source compilation, or static screen mapping with verified runtime recovery/full G1–G8 completion.

| Gate | Current evidence | Remaining requirement |
|---|---|---|
| Exact dirty/untracked baseline | `pre-execution.json` plus `preservation-final.json`; old evidence packages unchanged | Repeat immediately before any release and capture exact release input |
| Catalogue protected operations | 17 actual command success cases, permission/ownership/CSRF/resource tests, legacy stale-revision detection | Remaining definition workflows and advanced UI; representative workload and real browser approval gates |
| CRM/CMS actual operations | CRM 10 and News 6 command success cases, local rollback/outbox and shared publication lifecycle | Remaining CRM modules and legacy CMS tools; not remounted mixed routers |
| API/data/transaction contracts | `OWNERSHIP-TRANSACTIONS-INTEGRATIONS.md`, live `/contracts` export and field allowlists | Complete action/SQL/job/private-file ledger for still-unported screens; exclusive legacy-writer cutover |
| Retry/no duplicate local effect | Audit/receipt failure injection, committed-response-loss UI retry, two physical DB reopens with HTTP replay | Representative operational recovery and external delivery/reconciliation if effects are later extracted |
| Preserved business rules | Nonempty Catalogue-linked order/payment/reservation snapshot unchanged by product edits; existing Catalogue/consumer/Purchasing/Inventory regressions | Real affected-data comparison, payment/refund/receiving edge workflows for their later migrations |
| Recovery | Existing synthetic SQLite backup/isolated restore and reopened application; Python file/source-recovery tests | Authorized representative DB + referenced files capture/restore, classified missing/private links, measured recovery evidence. No representative runtime material is available in this workspace |
| Finance/account migration | No Finance/account migration performed | Resolve or formally disposition `order_refunds.account_id` review before affected migration; retain review register |
| Browser and delivery environment | Actual generated scripts tested with JSDOM + HTTP; compiler/server bundle succeeds | Real desktop/mobile browser, CSP, HTTPS cookies/proxy origin, focus/keyboard/accessibility and public-site smokes on the candidate environment. JSDOM is not browser evidence |
| Growth/performance | Synthetic 2000 definitions with bounded 30-row page, timings in evidence; aggregate overflow rejected at 1001 | Concurrent representative load, p95/lock wait/memory/receipt growth and disk budget. One local duration is not a capacity claim |
| Operational rollback | Procedure below; canonical table compatibility and synthetic reopen/replay tests | Rehearsal using a representative snapshot and release/runtime files with forward reconciliation |
| Physical independence/extraction | Named ports, explicit fields and same-process contracts | Not independently deployed; no split DB or distributed transaction claim |

All 16 registered systems and the historical 56 screen entries remain represented. This increment operationally ports bounded Catalogue/CRM/News functions only. Inventory/Purchasing/Logistics, Commerce/Finance, AYWEBS, Discovery/Intelligence/Control/Platform/Admin remainder and Merchant/Ads future boundaries are not newly declared finished.

## Before enabling the candidate on the existing host

1. Identify exact current deployed revision, application input, persistent DB path, public/private storage roots and running jobs, without a casual boot or effectful probe. GitHub deployment-list emptiness does not identify Render runtime state.
2. Capture an authorized consistent current DB snapshot and referenced file inventory, with modes/hashes, counts and IDs for affected definitions, links, publication rows, memberships, receipts, sequences, audit, orders, agreed item prices, balances/payments/refunds and stock/movements/reservations. Classify unresolved file roots; do not silently rewrite absolute private-file paths.
3. Restore only into an isolated allowed root using the recovery tooling. Validate integrity/FKs and application reopen preservation. Verify representative public/private file behavior, permissions and current transaction totals. Synthetic fixtures remain separately labelled.
4. Resolve the specific refund account FK review if the planned release touches that Finance/account relationship. This increment neither changes its schema nor claims the review is closed.
5. Use only the existing host/infrastructure. Verify feature-off compatibility, then an explicitly membership-authorized pilot with current action/resource permissions. Existing memberships are not silently granted new write/publish/archive capabilities. Feature-on must not trigger domain bootstrap or demo seeding.
6. Verify actual login/CSRF/origin/revocation, cross-system denial, public output, local retry, legacy comparison, browser/mobile and private-file smokes. Record deployment revision and exact runtime settings without secrets.
7. Check receipts/audit/sequence/integration deltas, then expand only the tested scope. Keep the legacy fallback; do not delete its data, routes, historical content or private documents.

## If failure occurs after writes have been accepted

1. Stop accepting sensitive effects in the affected scope; preserve the current DB/files/logs. Coordinate current writers/jobs as appropriate. Do not restore an older DB over newer orders, payments, movement, receiving, audit or command receipts.
2. Record the incident window, deployed revision, command keys, users/systems, affected IDs, current revisions and which requests have uncertain outcomes. Retain receipts as replay evidence. Distinguish failed/rolled-back requests from committed-but-unanswered requests.
3. Disable the independent entry/operations feature or revert only the application files/config to the verified compatible fallback. Retain shared canonical rows, command/access schema, audit and newly accepted transactions. Feature-off is routing containment, not data erasure.
4. Reconcile accepted commands using `(system_key,user_id,command_key)`, their canonical request hashes and response identities. Compare domain rows, sequences, audit/event/notification intentions and mirrors. Do not resend a new key merely because the original HTTP response was lost.
5. For Catalogue: reconcile product/variant identity/code, taxonomy references and legacy category/brand/image mirrors; compare existing item agreed prices, payment/order rows, reservations and stock movements against the pre-incident capture. Never recalculate historical agreed pricing from new source definitions.
6. For CRM: reconcile party/contact/link/task/note/activity IDs, transitions, employee actors and notification intentions. Do not merge customer identities or overwrite order recipients. For News: reconcile publication state/date and product/media links against shared lifecycle rules and public visibility.
7. Only if no newer transactions can be lost AND an authorized recovery plan explicitly permits it may an isolated restored copy become a runtime candidate. Otherwise replay/reconcile forward. Any material financial compensation/refund/business-policy decision belongs to the owner, not an automated rollback.
8. Resume only after affected compatibility/security/public/transaction smokes and reconciliation are recorded. Preserve the failed candidate and evidence; never overwrite prior sealed packages.

No step above was executed against production in this increment. No new infrastructure, domain, payment action, real-data deletion, role-policy inheritance or commercial rule is authorized by this document.
