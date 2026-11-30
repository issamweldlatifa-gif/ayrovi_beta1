# Validation, reproducibility and release disposition

## Result boundaries

**NO-GO for deployment/enablement remains.** Authorization is not being requested again. Missing technical evidence on the sole existing beta1 host blocks release. This checkout was not deployed, pushed or merged by this batch. Finance `order_refunds.account_id` review remains open and no financial schema/policy or real provider was changed.

Implemented: bounded Stories independent port and shared compatibility mutation, public Story media-reference guards, editor/mobile fix. Locally verified: existing consumers plus independent API/browser/retry/recovery and candidate build on/off. Contract only: Hero durable async publication/reconciliation. Characterized only: Inventory → Purchasing → Logistics; these are not independently ported by this batch.

## Latest local evidence (ignored `build-out/independent-systems-continuation-02/`)

| Run | Passed / failed | Scope |
|---|---:|---|
| `cms-06` | 174 / 0, 14 files | Story implementation, frozen pre-change comparison and existing Stories/editorial/showcase/media/upload/Hero/feed/share consumers. |
| `operations-05` | 278 / 0, 17 files | Catalogue/CRM/CMS operations; every declared command, including all six Story commands, actually executed and contract exported. |
| `foundation-05` | 154 / 0, 11 files | Current access/authority, additive schema/reopen/backup safety. |
| `consumers-05` | 138 / 0, 15 files | Existing public/product/media/security consumers. |
| `recovery-05` | 2 / 0, 1 file | Synthetic DB+referenced-file backup/isolated restore and same-process concurrency/load. Not representative host capacity. |
| `browser-05` | 4 / 0, 1 file | Real Chromium desktop/mobile viewport; proxy TLS/cookies/CSP/denial/writes, Catalogue and Story committed-response-loss retries. |
| `supply-characterization-05` | 87 / 0, 6 files | Existing Inventory/Purchasing/warehouse-dispatch/delivery-mode/DHL mocked boundary. No live carrier calls. |
| `architecture-tests.log` | 27 / 0 | Static inventory/recovery tool tests. |
| `typecheck-05.log`, `typecheck-client-05.log` | exit 0 | Server/test TypeScript and strict client configuration. |
| `build-05.log` | exit 0 | Existing full production compilation in isolated copy only. |
| `bundle-05/bundle-{off,on}.json` | success both | Compiled SPA/server, legacy bookmark, public CMS read/auth/private gates, 16 scoped system auth endpoints, no automatic memberships. Test-mode/in-memory bootstrap only. |

Profiles overlap; **do not add them into a unique-test or system-completion count**. Each run has `test.log`, JSON results and a run receipt with application/harness hashes, clean-environment and offline/exclusive-copy policy. Bundle SHA256 is in its report and `execution-evidence.json`; compilation alone is not host acceptance. Local Node v22.22.3 differs from repo Render request v22.23.4. Browser Chromium 158.0.8127.0 is desktop/touch emulation, not physical mobile.

All failed attempts are retained: first CMS fixture incorrectly assumed removing ERP rows removes canonical CONTENT_MANAGER authority; initial browser fixture lacked the public router, then mobile revealed real layout overflow; all-command coverage needed six newly declared Story commands; an event-failure assertion incorrectly assumed legacy best-effort events were mandatory; broader reader tests exposed share preview private-path references. No failures or safety gates were deleted/waived. Fixes/assertions are reflected in later passing evidence. Preexisting unrelated `git diff --check` warning remains `tests/sbase.test.ts:724` (blank line at EOF); untouched.

## Reproduce without booting the checkout's database

Use a new ignored directory and new reports every time. Never mutate a validated application's copied sources. Runner permits new test harness bytes (recorded separately) but rejects drift in copied application/lock/config bytes, isolates environment, denies external network and locks each copied worktree. Do not run profiles concurrently against the same copy; tests temporarily manage SPA fixtures.

```bash
BASE="$PWD"
WORK="$BASE/.cache/continuation-02-reproduce-new/worktree"
OUT="$BASE/build-out/continuation-02-reproduce-new"
python scripts/architecture/run_g1_catalogue_validation.py prepare --worktree "$WORK"
(cd "$WORK" && npm ci --ignore-scripts && npm rebuild better-sqlite3)
for profile in cms operations foundation consumers recovery supply-characterization; do
  python scripts/architecture/run_g1_catalogue_validation.py run \
    --worktree "$WORK" --profile "$profile" --output "$OUT/$profile" || exit $?
done
python -m unittest discover -s tests/architecture-g1 -v
```

Use locked cached dependencies only when their provenance/native ABI matches. This execution used the existing isolated dependency cache, symlinked into each new source copy; no repository root node_modules/app boot. For fresh installation the commands above build the existing locked SQLite native dependency inside the copy.

Browser requires the separately pinned Chromium executable and bundled libraries under the copy's parent, not checked into Git. See prior continuation `REPRODUCE-AND-RELEASE.md` for `@sparticuz/chromium@158.0.0` extraction. Missing browser must fail, not skip:

```bash
python scripts/architecture/run_g1_catalogue_validation.py run \
  --worktree "$WORK" --profile browser --output "$OUT/browser" \
  --browser-executable /absolute/path/to/chromium \
  --browser-library-dir "$BASE/.cache/continuation-02-reproduce-new/browser/runtime/lib"
```

Run existing server/client typechecks and `npm run build` only in the copy, serially after test fixtures tear down. Then run `scripts/architecture/verify_independent_candidate.cjs` twice with feature off/on, clean test environment, `DATABASE_PATH=:memory:`, background jobs off, explicit `G1_ISOLATED_ROOT`, evidence path and offline preload, as documented in continuation 01. Do not boot the candidate with production credentials to obtain a local green check.

## Real-host gates: explicit missing evidence

`render.yaml` describes one web service ayrovi, Frankfurt starter, requested Node 22.23.4, `npm ci --include=dev && npm run build`, `npm start`, `/api/ready`, persistent 1GB `/opt/render/project/src/data`, configured SQLite `qatafo.sqlite`, regenerable cache outside that disk. **Repository configuration is not a live-host observation.** No additional infrastructure/domain/purchase is proposed.

| Gate | Current evidence | Required before release |
|---|---|---|
| Exact deployed runtime/build/config | Repo config + local compiled bundle only | Existing host build digest/commit, Node/OS/native ABI, process topology, env names/feature states without secret values, DB/data/cache resolved roots. |
| Representative DB and files | Synthetic fixtures only | Authorized current quiescent snapshot, consistent WAL-aware DB backup, referenced public/private files and protected manifest; no live data imported into chat/Git. |
| Integrity/restore/reopen | Local backup and twice-reopen tests | Integrity/FKs, schema/table row-multiset hashes, business/reference/link/sequence/audit/receipt comparison; restore to a **new isolated destination**, never over live DB. |
| Media/classification/modes | Synthetic media hash match; reference guards | Every referenced file public/private/missing/orphan classification, normalized path, SHA256/length, symlinks, owner/mode/root check; restore bytes and permissions; inaccessible private requests; sample actual legacy Story/Hero assets. Existing recovery helper hashes bytes but does not certify all required modes/classification. |
| Growth/space/locks | Synthetic same-process measurements only | Available disk/WAL/backup headroom on 1GB volume, receipts/audit/links/files growth, representative multi-connection/multi-process contention and latency. No production capacity threshold invented. |
| Edge/security | Synthetic self-signed one-hop HTTPS proxy, session/CSRF/CSP tests | Real HTTPS termination/trusted proxy/cookie Path/Secure/HttpOnly/SameSite, origin forgery, session expiry/revocation/MFA and legacy/feature coexistence on deployed build. |
| Consumer compatibility | Local DTO/legacy/browser/build parity | Actual storefront/cache/native builds and physical-device media/window behavior against representative data. |
| Async/external effects | Story has no introduced external effect; Hero contract only | Hero durable intention/CAS/restart reconciliation implemented and tested before independent Hero publish; preserve/reconcile any existing provider effects. No real payment/carrier effects in these tests. |
| Rollback | Synthetic old restore preserves newer source command | Measured compatible application rollback retaining latest DB/files/receipts/audit/intents, cutoff/reconciliation of uncertain writes/effects. Old backup must never overwrite accepted newer transactions. |
| Finance migration review | Open `order_refunds.account_id` concern preserved | Resolve/justify lookup/index/ON DELETE behavior before any affected migration; no workaround or policy change in this batch. |

Existing `scripts/architecture/g1_runtime_recovery.py` remains explicit-input/local-only and refuses existing restore destinations. An operator must provide the authorized representative snapshot and attest quiescence, not point this test runner at production. Mode/reference/privacy validation requires additional representative evidence; synthetic success does not auto-complete the release ledger.

## Recovery after accepted transactions

Contain only affected writers/jobs, preserve newest DB/files/logs/receipts, identify committed/rolled-back/uncertain commands and exact bundle. Disable independent feature or use a verified compatible older application; keep schema and accepted domain transactions. For response loss use the same system/user/key/hash with current authority and reread authoritative detail. Reconcile references/audit/receipts and external intentions before reopening. Restore old backups solely to isolated comparison targets. Any business compensation requires its own domain contract; no invented refund/stock correction.

Preservation baseline, original changed-file bytes, latest source/harness hashes and before/after ledger accompany this continuation. Prior sealed design/continuation packages remain untouched; this evidence package is not a whole-checkout deployment artifact or a production backup.
