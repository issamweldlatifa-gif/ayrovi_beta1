# Implemented access foundation: contracts and operational limits

Authority: the owner's master execution order authorizes G1–G8 implementation and gated publication to the existing beta1 host. This document records implemented source, not completion of those gates or a replacement business policy. Historical sealed G1/WP00 packages are unchanged.

## Actual boundary

A modular, same-process Express/SQLite implementation, disabled unless `ZAYROVI_INDEPENDENT_SYSTEMS=on`. Shared identity authority remains `admin_users`, its existing password verifier, active status and second-factor authority. There is no second password store, automatic role conversion, implicit cross-system login or automatic SUPER_ADMIN membership. Server imports have no new schema side effects; enabled mounting explicitly creates the additive access schema.

`shared/independentSystems.ts` contains the 16 approved entries. Their main paths and `/login` serve dedicated Arabic RTL documents. Only Catalogue's read comparison and Administration's membership governance currently have implemented domain-facing operations. The other entries explicitly disclose incomplete operational migration. Shared entry UI is an access foundation, NOT 16 independent operational designs.

## Source and data ownership in this increment

| Area | Implementation | Reads | Writes / effects |
|---|---|---|---|
| Access | `src/independent-systems/access.ts` | Existing `admin_users`, own memberships/sessions | `system_memberships`, `system_sessions`, existing central audit/event writer |
| Routing | `src/independent-systems/routes.ts` | Existing password, MFA, throttling, role/domain authority | Access changes and existing MFA replay/recovery state only |
| Catalogue read port | `src/catalogue/systemRead.ts` | Existing product, variant and media definition readers | None; no Catalogue bootstrap, sequences, reservations, stock changes or price writes |
| Staff interface | `src/independent-systems/ui.ts` | Scoped same-origin API | Explicit membership form and login/logout only |
| Server wiring | `src/server.ts` | Existing configured DB instance | Feature-gated mount before old SPA fallback; no new DB/process/storage provider |

Catalogue does not own its displayed historical `final_price`: it is labeled `existing-commerce-price-projection`, `editable:false`. This is not a binding quote, fee calculation or replacement for an order's agreed snapshot. Variant/media reads reuse current readers; detail child lists are not newly paginated in this increment, a remaining growth limit.

New memberships have composite `(system_key,user_id)` identity, explicit active state, an allowlisted capability array, version and update timestamp. New sessions reference that membership restrictively, record a membership version, hashed opaque token, hashed CSRF token, password/MFA identity fingerprint, MFA verification, timestamps and revocation. All new child-FK lookups have covering indexes, checked in a real-file synthetic upgrade/reopen test. No existing business table or FK is migrated.

## HTTP contract

Base: `/api/systems/:systemKey`. Unknown keys/operations return 404. API responses are private/no-store. Successful data responses use `{success:true,data:...}`; denials expose bounded error codes, not credentials.

| Method / suffix | Required authority | Actual behavior |
|---|---|---|
| POST `/auth/login` | Strict same origin; valid existing credentials and MFA; explicit active membership | Scoped 8-hour session, HttpOnly/Strict cookie and CSRF token; login audit |
| GET `/auth/me` | Current scoped session | Safe user projection, explicit capabilities, expiry, rotated CSRF token |
| POST `/auth/logout` | Scoped session, strict origin and matching CSRF | Revoke current session, clear its cookie, audit |
| POST `/auth/logout-all` | Same | Revoke this user's sessions in this system only; other systems unaffected |
| GET `/workspace` | Current scoped session | Boundary metadata; explicitly `operationalMigrationComplete:false` |
| GET `/catalogue/products` | Catalogue membership with `catalogue:read` AND existing Catalogue product-read permission | Read projection, page size 30; validated page 1–100000 and search <=200 chars |
| GET `/catalogue/products/:id` | Same | Definition + existing variants/media, or 404 |
| GET `/access/memberships` | Administration membership with `access:read` AND existing `users:write` authority | At most 500 membership/user projections |
| GET `/access/users` | Same | At most 500 identities with id/name/email/active only |
| PUT `/access/memberships` | Administration membership with `access:manage`, existing `users:write`, strict origin and CSRF | Explicit grant/change/revoke with mandatory reason; no invented capability |

The bounded governance directories currently have no paging UI beyond the 500-row limit. Do not interpret a truncated directory as the complete organization.

Explicit first-membership bridge: PUT `/api/admin/system-access/memberships`, behind the **existing** authenticated `users:write` + legacy CSRF guard and the additional strict-origin check. It accepts the same validated membership body. It is not an unauthenticated setup endpoint. Use an existing authorized legacy identity/session to grant the first Administration membership; never seed one from an environment password or infer it from a role. It remains a compatibility bridge, not a claim of complete new identity governance.

Membership body: `systemKey`, existing `userId`, boolean `active`, allowlisted `capabilities` (max 16 supplied entries), `reason` (5–500 characters). No business role is rewritten. Current capability vocabulary is `access:read/manage` for Administration, `catalogue:read` for Catalogue and `workspace:read` elsewhere. The last capability does not grant unimplemented operations.

## Sessions and request security

- Cookie `zayrovi_system_<key_with_underscores>_v1`, path `/api/systems/<key>`, HttpOnly, SameSite Strict and Secure in production. No tokens in local storage, URLs or audit payloads.
- Reject duplicate matching cookies. A renamed cookie cannot move a token between systems. Neither legacy nor system guards borrow the other's sessions.
- Revalidate user activity, active membership/version, password/MFA configuration fingerprint, expiry and revocation on every request. Existing roles and permissions are read live; a membership cannot bypass domain denial.
- Login uses existing scrypt/password and second-factor checks, including TOTP replay prevention. Login throttle is shared across system keys within this router/process; it is not a distributed throttle.
- Mutations require exact request origin (including protocol/port), same-origin fetch metadata when present and session CSRF. The existing server proxy-hop configuration must correctly represent HTTPS on the approved host; do not weaken origin comparison to fix a proxy mismatch.
- `GET /auth/me` rotates the single CSRF value: another tab may need a fresh `/auth/me` after a concurrent rotation. No multi-tab concurrency guarantee is claimed.
- HTML uses a per-response nonce CSP, no external scripts, no-store and textContent rendering for API values. DOM tests execute the actual scripts against the scoped HTTP APIs, but do not prove browser CSP enforcement or pixel/mobile layout.

## Atomicity, files and jobs

Membership upsert + version change + revocation of affected sessions + central audit run in a single existing SQLite transaction. A deliberately failed audit insert must roll back the grant and revocations; this is covered by an injected-failure test. Login's successful second-factor state/session/audit share a transaction. Logout revocation/audit share a transaction. Retrying a membership PUT reapplies state and produces another audit/version; it is NOT advertised as a new idempotency-key API.

No network split, reservation, receiving, order transition, payment, refund, document write or scheduler is introduced. Existing cross-domain receiving and commercial/financial transactions stay in their current implementation. The access foundation cannot be used as authorization to decompose those transactions. G2 full action/SQL/transaction/file/job manifests for the 56 screens remain unfinished.

Public/private file policies, proof paths, invoices, customer ownership and signed links retain their existing guards. Catalogue reads media references only, not private file bytes. No absolute-path rewrite, extraction deployment or general storage abstraction is claimed.

## Compatibility and rollback mechanics

- Feature off: no replacement pages/APIs and no additive access schema initialization. Legacy router remains mounted.
- Feature on: `/admin` is new Administration; `/admin/login` is its scoped login. `/admin/legacy` explicitly serves the existing SPA. Existing `/admin?section=...` URLs, including focused-record/request query values, serve that same legacy SPA without redirect or credential conversion. Tests check all 56 historical screen URLs at the document boundary; that is NOT 56 runtime workflow validations.
- Rollout is still NOT approved by passing this local suite alone. First verify representative recovery, current deployed revision/data/files, all relevant compatibility/security/workflow gates and exact version/scope. No deployment has been performed for this increment.
- Immediate route rollback is disabling the feature and restarting the exact tested release process. Retain the additive tables and audit history; never drop them or restore an old DB over later transactions. Pre-existing legacy sessions remain separate. Any credential/role edits performed through existing identity tooling still need ordinary reconciliation.
- A real rollback drill, authorized representative DB/files recovery, enabled production HTTPS/cookie/login smoke, mobile visual checks and operational migration remain open. The existing Render manifest names an older service; do not equate it with verified configuration of the authorized beta1 host or change infrastructure from that assumption.

## `order_refunds.account_id` review disposition

The earlier failure was an unrecorded existing child-FK index candidate, not corrupt data and not a demonstrated new access-schema regression. Current source (`src/db/database.ts`) defines a nullable account reference with `ON DELETE SET NULL`; refund list/balance queries use `order_id`, covered by `idx_order_refunds_order`. Account delete/update can nevertheless scan the child table.

This increment adds a **specific pending review entry**, not an index or a refund-policy change, to `docs/architecture/database-index-review.json`. It records the query evidence, scan risk and required representative EXPLAIN/write-cost review before Finance/account-affecting migration. The review-registration test can now pass honestly; index performance and the affected migration gate are NOT declared resolved. No changes to refunds, fees, balances, deposits, lifecycle states or WP01 were made.
