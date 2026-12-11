# ZAYROVI × WHS — Render/API configuration inventory

Status: source-derived configuration checklist. This file intentionally contains no secret values, guessed hostnames, or production changes. `https://<WHS-Render-origin>` is a placeholder, not a deploy URL.

## Service origins and API paths

| Caller → owner | Full path | Authentication / meaning |
|---|---|---|
| ZAYROVI server → WHS | `{warehouse.api_url}/api/v1/integrations/purchase-cards` | `POST`; `x-api-key`, `Idempotency-Key: card_<purchaseCardId>`, `X-Contract-Version: 1.0`, matching `X-Event-ID` and `X-Correlation-ID`. Payload omits customer contact/address and prices; `customerReference` is opaque. |
| WHS authorized staff → WHS read projection | `{WHS-origin}/api/v1/integrations/inbound-purchase-cards` and `.../{purchaseCardId}` | Authenticated WHS API client/JWT as required by route guards; read-after-write verification. Confirm permissions and deployment path before operational use. |
| WHS server → ZAYROVI CRM inbound event gateway | `{ZAYROVI-origin}/api/v1/integrations/whs/events` | Per-warehouse HMAC-SHA256 over exact raw request body in `x-whs-signature: sha256=<hex>`; `x-warehouse-code`; event idempotency is enforced by `event_id`. |
| ZAYROVI legacy Arrival Card → WHS | `{WAREHOUSE_API_URL}/api/v1/integrations/arrivals/customer-cards` | `x-api-key` / registered integration client; separate legacy flow from Purchase Card. |
| ZAYROVI legacy Shipment Card → WHS | `{WAREHOUSE_API_URL}/api/v1/integrations/arrivals/shipments` | `x-api-key` / registered integration client; separate legacy flow from Purchase Card. |

The WHS application enables URI versioning with default `v1` and global `/api` prefix. The Purchase Card controller path therefore resolves to `/api/v1/integrations/purchase-cards`.

## Environment variables evidenced in source

### ZAYROVI

| Variable | Purpose / placement | Required evidence before configuring Render |
|---|---|---|
| `WAREHOUSE_API_URL` | Base origin for legacy Arrival/Shipment dispatch. | Actual WHS Render origin, verified from deployed service settings. |
| `WAREHOUSE_API_KEY` | Legacy shared credential; must match `WAREHOUSE_INTEGRATION_API_KEY` or use registered API-client credentials. | Provision/rotate through approved secret manager; never put in client bundle. |
| `WHS_FRANCE_API_KEY`, `WHS_TUNISIA_API_KEY` | Per-warehouse secret values. ZAYROVI warehouse rows store only the environment-variable name in `key_ref`. Used for outbound auth and inbound-event HMAC validation. | Determine each warehouse's actual receiver origin/configuration and provision matching credentials on both sides. |
| `DATABASE_PATH` | ZAYROVI SQLite database location. | Render persistent-disk mount path and backup/restore policy; no path is inferred here. |
| `PORT`, `NODE_ENV`, `PUBLIC_BASE_URL`, `CORS_ORIGINS` | Runtime/listener, public origin, and browser-origin policy. | Set from actual Render service/domain and intended browser origins. |

Source of documented ZAYROVI integration variable names: `.env.example`; sender and receiver implementation under `src/commerce-cycle/` and `src/arrival-ingestion/`.

### WHS

| Variable | Purpose / placement | Required evidence before configuring Render |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection used by Prisma. | Render PostgreSQL internal connection string for the correct isolated environment; not available in this workspace. |
| `WAREHOUSE_INTEGRATION_API_KEY` | Optional static integration credential accepted by `IntegrationApiGuard`; registered API clients are also supported. | Provision securely; select one auth mode and test negative/positive auth. |
| `PORT`, `NODE_ENV`, `CORS_ORIGINS` | Runtime listener, production behavior, allowed browser origins. | Match the actual Render service and domains. |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, expiry settings | WHS user-session authentication. | Generate/provision unique secrets in Render; never reuse `.env.example` placeholders. |
| `ENABLE_SWAGGER_IN_PRODUCTION`, `SWAGGER_ENABLED` | Swagger exposure controls. | Keep disabled unless an explicit security review approves exposure. |

Source of documented WHS variable names: `backend/.env.example`, `src/main.ts`, and `src/integrations/crm/integration-api.guard.ts`.

## Render deployment configuration still to be filled from real service records

- ZAYROVI Render service name, external origin, region, start command, persistent disk mount, health-check path, and configured environment variable **names**: not established from this workspace.
- WHS Render service name, external origin, region, PostgreSQL service/resource, internal database URL, migration release command, health-check path, and environment variable **names**: not established from this workspace.
- No migrations should be run against production as part of this checklist.

## Connection-test sequence (isolated environment only)

1. Resolve the actual WHS origin from the Render test service (do not substitute a guessed hostname); verify DNS/TLS and WHS health endpoint.
2. Provision a disposable WHS database and apply reviewed migrations there only; create an authorized test API client/warehouse fixture without real customer PII.
3. Configure the ZAYROVI test warehouse row with the test WHS origin and a secret reference; verify the secret is absent from logs and frontend assets.
4. POST one eligible test Purchase Card; require HTTP success plus matching `businessAck=ACCEPTED`, `purchaseCardId`, `outcome=CREATED|REPLAY`, `warehouseProjectionId`, `expectedArrivalId`, and `expectedArrivalCode`.
5. Read the exact Purchase Card, Expected Arrival, parcel/shipment and carton projection from WHS test DB/read API. Replay identical content and then changed content; verify one logical projection and deterministic conflict respectively.
6. Test missing/wrong auth, transport outage, timeout-after-commit, bounded retry/dead-letter, HMAC mismatch, duplicate inbound event, and event read-after-write.
7. Keep redacted request/response, correlation IDs, row IDs, logs and test report. These checks have not been run against Render in this session.
