# Approved Experience — actual interface implementation, batch 01

## Authorization and boundaries

The owner's Full Design Approval / Implementation / Release Order adopts the upgraded Experience Dossier as the implementation baseline, superseding its earlier review-only implementation status. This authorizes actual interface work, not an architecture/business/identity-policy rewrite or a waiver of release gates. The later instruction **forbids Pull Requests**: no PR, merge, push, release publication or production enablement is performed in this batch.

## Implemented in actual application source

- **All sixteen existing independent-system entry/login documents** now render the approved white/blue foundation and their own named accent/tint, consistent controls, borders, focus, responsive layout and original official artwork. This is the real Express-served UI, not the offline dossier.
- **Catalogue, CRM, CMS and Admin governance's existing operational interfaces** use this shell around their existing real API-backed forms, collections, revisioned commands, audit and receipt behavior. No synthetic dashboard metrics replace services; no existing field, command or legacy path is removed.
- Authenticated `GET /api/systems/:key/auth/me` additively includes **only the current identity's active explicit system membership keys**. No other users, destination capabilities, credentials or sessions are exposed. Navigation uses those keys, not all sixteen system names as implied grants. Loading a destination rechecks its own path-scoped session and may require sign-in; no cookie transfer or SSO broker is introduced.
- **Authenticated Admin's sixteen-system launchpad** provides all `/system` destinations and `/system/login` links, search, own-identity membership state and honest operational-stage labels. Permission-editor entry selects only the system, clears the target user and still requires explicit user selection/current membership/reason. It creates no grant, destination session or password change.
- **Admin review response-ordering corrections:** loading immediately clears old actions and marks the region busy; late results cannot overwrite the selected resource. Real empty/error states never present old records as current. A late membership read cannot populate or authorize a newly selected user/system. Two added Chromium regressions exercise delayed real API responses and verify no membership write.
- Expired/revoked-session errors return the interface to that system's login. Forbidden actions show text feedback, not a success color or implicit grant. Search collections expose an actual zero-result message and `aria-busy` loading state from the real list request. Dense Web tables scroll within their region at narrow widths.
- `scripts/build-experience-design.mjs` deterministically compiles the **same approved token JSON** into `shared/experienceDesign.generated.ts`. The official SVG is embedded byte-for-byte with source SHA-256 provenance. It is not redrawn/recolored. Runtime needs neither dossier filesystem access nor a new package/network dependency. `npm run experience:check` and the server prebuild fail on generated drift.
- Fixed the standard root TypeScript check's eight `TS5097` errors from explicit `.mts` test-config imports by declaring the existing bundler-based project **no-emit** and enabling TypeScript-extension imports. No test, source check or strictness setting was removed. Existing Vite/esbuild output paths remain the build mechanism.

## Precise completion boundary

This is **32 real entry documents (16 workspace + 16 login), an authenticated Admin directory and a shared shell for existing domain ports**, not implementation/acceptance of all 194 documented screens. `mission-status.json` inventories all sixteen systems, all 194 screen contracts and the mission-wide workstreams; none is silently counted complete because its entry exists.

A **separate Admin Android hybrid application source** now exists in `apps/admin-android/`, with real server-backed authentication/forms and a manual-only build workflow. It is not a demo, renamed customer app, native-token bypass, built APK or accepted native task suite. Eleven source/XML inspections pass; actual Android compilation/lint/device/owner tests remain unexecuted. Build prerequisites report four blockers: verified HTTPS origin missing, Java missing, Android platform 36 missing, build-tools 36.0.0 missing. Source/inspection/build instructions are in that project's README.

The following remain incomplete: per-screen migration and backend integration across all documented systems; full Admin mobile task workflows and APK build/install; production owner-account scope/verification; representative host-data/file restore; actual host/security parity and owner operational acceptance. Existing customer APKs are not relabelled as Admin APKs. The 905 existing customer/native source inputs in the round-03 source manifest still match their previous bytes; earlier unrelated working changes are preserved, not reset.

Merchant/Ads strategic operations, financial rules, system boundaries, step-up/recovery governance, phone merging and automatic memberships are not invented. Hero durable-intent/CAS async implementation and Finance refund account linkage remain unresolved. Feature rollout remains off by default; `/workspace` still reports `operationalMigrationComplete: false`. The retained legacy client remains available with its own guards.

## Tests and evidence

Exact fresh counts, commands, source hashes, errors and results are in `execution-evidence.json`. All runtime verification uses a **new isolated source copy**, synthetic SQLite/data, disabled background jobs and external-network-denying test preload. No application constructor is run against the working checkout's or host's database.

The **latest round-05 process exited 0**, including all eight profiles and then `npm run typecheck` and `npm run build` in a clean environment:

| Isolated profile | Passed | Failed |
|---|---:|---:|
| Foundation / authorization / schema | 158 | 0 |
| Existing domain operations | 282 | 0 |
| CMS / Stories | 174 | 0 |
| Public consumers / private media | 138 | 0 |
| Supply / warehouse / delivery characterization | 87 | 0 |
| Commerce / checkout / payments / refunds / delivery characterization | 79 | 0 |
| Recovery / command replay | 2 | 0 |
| Real Chromium | 8 | 0 |

**Do not sum these counts:** profiles intentionally overlap. The new commerce characterization profile executes existing mixed-cart checkout, payment configuration, refund limits/invoices, post-payment purchase and delivery/dispatch contracts. It neither certifies complete independent Order/Payment/Fulfillment lifecycles nor changes commercial/deposit policies. Any legacy gaps documented by those tests remain gaps, even when tests pass. No live payment/carrier is called.

Coverage includes existing foundation/authorization, domain operations, CMS/Stories, public consumers/private media, supply and commerce characterization, WAL/backup/isolated restore and Chromium browser profiles. Added checks cover self-only active membership discovery, no automatic destination session, all sixteen themed entries with CSP nonce restrictions, deterministic tokens/original artwork, four viewport widths in RTL/LTR, real zero-result search and revoked-session redirection. Browser writes still exercise the real Catalogue/CRM/CMS endpoints; lost-committed-response retries remain covered.

Local safety preflight also restored **5,721 source files**, modes and nine preexisting absences to a new target, and passed **27 recovery-tool tests**. That is source/synthetic recovery, **not** a representative production snapshot or host restoration. See `../2026-11-29-safety-preflight-01/release-gates.json` and `build-out/release-safety-20261129-01/`.

## Reproduce

```sh
node scripts/build-experience-design.mjs --check
# New ignored copy only; do not mutate an already validated application copy:
python scripts/architecture/run_g1_catalogue_validation.py prepare --worktree /absolute/ignored/new/worktree
# Install the existing locked dependencies inside that copy, or use an ABI-matching validated cache.
# Then execute the runner profiles with new output directories as in execution-evidence.json.
# Browser requires an explicit Chromium and runtime libraries inside the copy's parent.
(cd /absolute/ignored/new/worktree && npm run typecheck && npm run build)
```

`npm run experience:build` is the intentional regeneration command after an approved token-source edit. The generated module is checked into source; the build checks drift, not approval. Do not import production credentials or enable jobs to make a local check green.

## Production and rollback disposition

**NO-GO remains.** Current gate disposition is in this directory's `release-gates.json`; the earlier safety-preflight report is retained as historical evidence. No real host snapshot, file-reference/privacy/mode manifest, deployed-runtime parity, live edge/session verification, actual owner testing or native Admin acceptance has passed here. GitHub read access and historical customer-app CI successes are not those proofs. Remote history was inspected read-only; no force push, reset or merge overwrote parallel work.

Current UI/API changes are additive and introduce **no schema migration**. Before deployment, build and test one reconciled immutable candidate. If a later authorized rollout needs containment, disable only the independent-system feature or roll back compatible application code while retaining the newest database/files/audit/receipts. An older backup must never overwrite newer accepted transactions. Response uncertainty must reconcile the original command key, not create a replacement effect.

The batch's review package contains touched source, tests, provenance and synthetic evidence; it is not a production backup, full-platform release or APK installation package.
