# Selected API and event contracts — static inspection only

These are source-derived contract notes, **not HTTP captures**, exhaustive OpenAPI, or successful integration tests. Examples are synthetic, not customers, orders, sessions or tokens from a running system. Literal route inventory is separate; it omits generated/array/dynamic routes and can include comment matches. Mounts are in S01/S03; exact line ranges and immutable source links are in INDEX.md.

## 1. Composition / namespaces

| Prefix | Implementing boundary | Notes / evidence |
|---|---|---|
| `/api` | general cart/checkout/extraction router | Shared services and database; S01/S02/S08 |
| `/api/customer` | account/auth/orders/payment/notifications | Cookie or native Bearer session; ownership checks per route; S04/S54 |
| `/api/admin` | admin resource and operational routers | Role/ERP permission resolution; child routers own route guards; S03/S34/S55 |
| `/api/public` | published content/catalogue/social/media/pricing | Public reads and some guarded writes; public does not mean every operation is anonymous; S50 |
| `/api/zayrovix` | Lens | Rate and daily-cost limits on selected costly endpoints; S01/S23–27 |
| `/api/ocerex` | image extraction | Rate-limited; pipeline S81; no live extraction performed |
| `/api/v1/aywebs` | separate shopping-direct domain | Contracts and error/state machines; bridges to shared cart, not a universal order lifecycle; S09–11/S91 |
| `/api/sbase` | compatibility sourcing API | Optional Apify flag/budget; S16/S17 |
| `/api/zsourcing` | Nexscope REST | Search/image/item; limiter at mount; S01/S12/S14 |
| `/api/zsourcing/mcp` | JSON-RPC facade | Also mounted inside sourcing router / explicit server mount; reachability/middleware chain not HTTP-tested; S01/S12/S13 |

## 2. Z Sourcing search / image / detail

Sources: `src/zsourcing/routes.ts:46–143` (S12), `translation.ts` (S96), `nexscope.ts` (S14).

Synthetic request, not executed:

```http
POST /api/zsourcing/search
Content-Type: application/json

{"query":"示例","pageIndex":1,"pageSize":10}
```

- `zhQuery`, when explicitly supplied, takes precedence; otherwise query passes as-is. No AI translation in this path. Maximum search length enforced before provider work.
- REST exposes provider-derived products and raw evidence according to the code; raw response existence does not prove product facts/provenance complete or current.
- `/image` accepts one multipart image, configured maximum 8 MiB, then normalizes it; `/item` expects an offer identifier handled by provider validation.
- No configured key produces a source-defined failure, not fake stock/product success:

```json
{"success":false,"code":"ZS_NEXSCOPE_NOT_CONFIGURED","error":"<source-defined explanatory text>"}
```

The placeholder error here deliberately is not presented as an exact runtime body. Provider code/retryAfterMs may be surfaced for errors. No request was made to Nexscope or a merchant.

## 3. Z Sourcing MCP facade

Source: S13. One JSON-RPC 2.0 POST endpoint, no persistent session in this facade. Supported methods: `initialize`, `tools/list`, `tools/call`. Declares protocol version `2025-06-18` and three tools:

- `zsourcing_search`
- `zsourcing_search_by_image`
- `zsourcing_item_detail`

Synthetic request:

```json
{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}
```

Synthetic tool request:

```json
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"zsourcing_item_detail","arguments":{"offerId":"123456789012"}}}
```

Successful tool result is wrapped in `result.content` text plus `structuredContent`, `isError:false`; provider errors are represented as `isError:true` inside a JSON-RPC result. Malformed request returns HTTP 400 with JSON-RPC error; unknown method path returns 404 with `-32601`. These are static branches, not observed responses. Public facade has a mount limiter; no evidence here of an authenticated CLEAN client actually invoking it or full Streamable HTTP MCP interoperability/conformance. The tool schema is not blanket proof every bound is enforced identically in handler/provider. No credential values were inspected.

## 4. Shared checkout and trusted pricing

Sources S02/S06/S07/S08, route composition S01.

- Client/session/account owns cart scope; quote proofs are checked on server rather than trusting arbitrary submitted money.
- Catalogue paths read current authoritative product prices; external tokens are verified according to Lens/AYWEBS issuers; MANUAL paths explicitly signal review.
- Checkout stores calculated totals, pricing snapshot and source/variant context, reserves local catalogue stock, creates order/payment/delivery/history and clears the cart within its transaction path.
- Cart lines are read before transaction entry; do not describe the complete flow as a proven serializable checkout or race-free command.
- State is born `AWAITING_DEPOSIT`, aggregate payment `PENDING`; deposit confirmation writes `CONFIRMED`/`PAID`, although the total may exceed deposit. That is **not** a fully settled ledger contract.
- No verified idempotent checkout result-recovery contract was established. Cart admission idempotency in S90/S91 is not automatically checkout idempotency.

## 5. Payment verification and webhook

Sources S04/S05/S02.

| Route / operation | Static guards and effects | Important limit |
|---|---|---|
| Customer card initiate under account order | Customer ownership/order state; creates/reuses transaction, then provider checkout | Not executed; provider key/test mode not verified |
| `GET /api/customer/account/orders/:id/payments/card/verify` | Authenticated account + transaction lookup; provider reread with expected amount/order/transaction; may confirm or fail payment | GET mutates business state; stale-current attempt handling needs review |
| `POST /api/customer/payments/stripe/webhook` | With secret: signature/raw body required; signed event leads to provider reread | Reread failure can still be acknowledged 200; no durable retry established |
| Same webhook without configured secret | Reference fallback; provider reread still required | Comment says development, branch itself not explicitly gated by NODE_ENV |
| Bank/post deposit proof | Account/order ownership, method/state, official coordinates availability, file limit/signature | Upload is not actual payment confirmation |
| Admin deposit confirmation | Updates manual paid transaction and confirmed order/history | Aggregate PAID semantics require owner decision |
| Refund record | Positive amount capped by encashed minus already recorded; manual record | Not provider refund execution or double-entry ledger |

Stripe adapter explicitly bills numeric TND value in configured currency (EUR default); no actual FX conversion implied. AGENTS says test-only/intended removal. Never use these notes to authorize live payment or supply a real key.

## 6. AYWEBS contract boundary

- Own namespace `ayweb_carts/cart_items/orders/order_items/payments/order_links` (S10).
- Durable cart link `ayweb_cart_zayrovi_links`, source/product context and synchronization helpers (S09); add request idempotency is explicit in S91.
- Base merchant adapter `preparePurchase/getPurchaseStatus` returns `PENDING_INTEGRATION`/`MANUAL_REVIEW` (S98), not automated purchase success.
- Warehouse and shipping endpoint branches are intentionally `NOT_IMPLEMENTED`/501 (S11); static tables are not delivery proof.
- Shared BrightData transport is in `src/scraper/brightData.ts`; SmartLinkScraper shared implementation S97. Do not confuse proposed independent engine/provider responsibility with exclusive current code ownership.

## 7. External WHS dispatch

Sources S37/S38. Sender paths:

```text
POST {WAREHOUSE_API_URL}/api/v1/integrations/arrivals/customer-cards
POST {WAREHOUSE_API_URL}/api/v1/integrations/arrivals/shipments
x-api-key: <server-held credential; never read or supplied in this audit>
Idempotency-Key: <stable customer-card identifier or shipment code>
```

Payload includes arrival/customer-card/shipment context built by sender; no real payload/customer record is included here. Sender stores READY_TO_SEND/SENDING/SENT/SEND_FAILED, attempts, upstream status and remote ID when returned. Upstream auth failure is mapped to gateway/domain failure rather than signing the admin out. Existence of these sender contracts does **not** verify remote receiver auth/idempotency/data storage/reception or prove a Warehouse Core repo was inspected.

## 8. ERP and analytical event contracts

### ERP (S33/S89)

```text
ErpEvent {name,module,resourceType?,resourceId?,payload?,occurredAt?}
```

`emitErpEvent` tries to insert `erp_events`, suppresses write error, then invokes local named/wildcard handlers with consumer error isolation. Successful storage is durable, but no guaranteed coupling to business commit, acknowledgement, durable subscriber retry or replay is supplied by this helper. It is not a durable outbox/broker.

### Checkout funnel (S29)

```text
cart_item_added
checkout_started
checkout_failed
order_created
```

Optional bounded code/method/delivery/locale/value/visitor-key data; visitor key derives from server keyed hashing, not raw session ID. Best-effort event recording cannot break a sale, so metrics are not authoritative financial settlement. No paid/fulfilled/refund step in this declared set.

## 9. Observability and deployment contracts

- `GET /api/admin/ops/metrics`: admin permission, private no-store. `GET /api/ops/metrics`: bearer-token/timing-safe guard, hidden as 404 when unconfigured/invalid; Prometheus-compatible output (S01/S61).
- `render.yaml` health `/api/ready` is a declaration, not an observed ready instance (S66).
- Web runtime landing share may call public share API with bounded timeout and fallback/error response; separate deployment cutover not validated (S67/S77).
- Backup/restore checks are scripts, not proof they have run; no command in this audit invoked them except `node --check`, which never executes modules (S64/S65).
