# Reproduction and gated release preparation

## Inputs and limits

The repository is intentionally dirty. Do not reset it, change branches, overwrite parallel changes, or treat HEAD as the full tested source. `preservation-ledger.json` compares this increment against its exact dirty/untracked baseline. The delivery ZIP is a continuation source/evidence/recovery package, **not a deployable complete checkout or production DB backup**. Source files in it depend on the preserved baseline/previous sealed delivery and repository dependencies. Do not apply its `before/` files wholesale over later edits.

Final local environment: Node v22.22.3 (Render configuration requests 22.23.4; exact remote runtime has not been verified), lockfile-installed dependencies in an isolated copy, Chromium 158.0.8127.0 from `@sparticuz/chromium@158.0.0`, bundled runtime libraries. `toolchain-and-build.json` fingerprints the executable, runtime inputs and generated output. Browser/mobile tests use touch/viewport emulation, not a physical device. No production flags, credentials, service calls, or external data are needed.

## Reproduce tests in a new ignored copy

From the current branch/repository, choose **new** paths. Do not reuse an output path: results are append-only. Native dependencies must be installed/built only inside the copy, never by booting a real database.

```bash
BASE="$PWD"
WORK="$BASE/.cache/continuation-reproduce-01/worktree"
OUT="$BASE/build-out/continuation-reproduce-01"
python scripts/architecture/run_g1_catalogue_validation.py prepare --worktree "$WORK"
(cd "$WORK" && npm ci --ignore-scripts && npm rebuild better-sqlite3)
python -m unittest discover -s tests/architecture-g1 -v
for profile in operations consumers catalogue recovery; do
  python scripts/architecture/run_g1_catalogue_validation.py run \
    --worktree "$WORK" --profile "$profile" --output "$OUT/$profile" || exit $?
done
```

Runner is Linux/POSIX (`flock`). A second validation on the same copy fails with `VALIDATION_ALREADY_RUNNING_IN_WORKTREE` before replacing harness fixtures or booting the app. Use another complete isolated copy for deliberate parallel work; never share mutable `public/index.html` fixtures between validation processes. Receipt includes application and harness hashes. Application/lock/base-config drift aborts rather than silently updating expected hashes.

Browser tooling is separate from application dependencies; do not add its 100+ MB binary to Git. Install the exact test package into an ignored sibling of the copy, expand its bundled AL2023 libraries there, and extract its Chromium executable using the package API. `tests/independent-systems-browser.test.ts` requires explicit executable and optional library directory; missing browser/libraries fail, not skip. The library directory must stay inside the isolated copy's parent. Existing evidence records the tested hashes. Example after installing the pinned tool locally:

```bash
python scripts/architecture/run_g1_catalogue_validation.py run \
  --worktree "$WORK" --profile browser --output "$OUT/browser" \
  --browser-executable /absolute/path/to/extracted/chromium \
  --browser-library-dir "$BASE/.cache/continuation-reproduce-01/browser/runtime/lib"
```

Browser navigation is routed only to the synthetic HTTPS proxy. The proxy terminates test TLS, overwrites untrusted forwarded headers, and forwards to a one-hop-trusting loopback app. Secure scoped cookies, cross-origin/system denial, CSP, keyboard focus, page errors, overflow, actual domain writes and response-loss retry are asserted. This is not evidence of the live host's TLS/proxy configuration.

## Build and verify the actual candidate bundle

Run serially after fixtures have torn down (build writes the copy's `public/`, never the checkout's). `--allowImportingTsExtensions` is the existing server/test compiler invocation; client compiler remains its strict config.

```bash
(cd "$WORK" && \
  env -i PATH="$PATH" HOME="$WORK/../home" node node_modules/typescript/bin/tsc --noEmit --allowImportingTsExtensions --pretty false && \
  env -i PATH="$PATH" HOME="$WORK/../home" node node_modules/typescript/bin/tsc -p tsconfig.client.json --noEmit --pretty false && \
  env -i PATH="$PATH" HOME="$WORK/../home" NODE_ENV=production npm run build)
mkdir -p "$OUT/bundle"
for mode in off on; do
  (cd "$WORK" && env -i PATH="$PATH" HOME="$WORK/../home" TMPDIR="$WORK/../tmp" \
    NODE_ENV=test DATABASE_PATH=:memory: G1_ISOLATED_ROOT="$WORK" \
    G1_EVIDENCE_OUTPUT="$OUT/bundle" ZAYROVI_INDEPENDENT_SYSTEMS="$mode" \
    ZAYROVI_BACKGROUND_JOBS=off BACKUP_INTERVAL_HOURS=0 \
    CUSTOMER_AUTH_SECRET=synthetic-only-bundle-auth-secret-20261129 \
    NODE_OPTIONS="--require=$WORK/tests/setup/g1-offline-guard.cjs" \
    node scripts/architecture/verify_independent_candidate.cjs) || exit $?
done
```

`NODE_ENV=production` above applies to compilation only. Bundle verification boots the existing server in **test mode/in-memory**, never production; it includes existing development/bootstrap behavior. The verifier does not prove absence of legacy development user creation, and never promotes that user to a system membership. It explicitly asserts zero memberships/receipts in feature-on and absence of membership schema in feature-off. It checks compiled SPA (not the temporary test shell), legacy admin bookmark reload, public CMS reads, auth/private-file gates, readiness and all 16 system auth routes. The report fingerprints the loaded bundle rather than assuming the source checkout equals runtime.

## Recovery, preservation and deployment gates

- Recovery profile runs the real backup/verification scripts against a private temporary synthetic file DB with WAL, CMS/CRM/Catalogue rows and receipts. It copies only to a new restore filename and restores a referenced synthetic media file with a hash check, reopens twice and retries the original command. A later accepted source command stays untouched and is marked for reconciliation. No representative host DB/files were read or restored.
- Same-process load evidence: correctness of 12 duplicate-key requests, 12 same-revision writers and 160 bounded reads/8 clients. Timings/RSS/CPU/event-loop numbers are observations, not production thresholds or multi-process lock/capacity proof.
- Existing sealed package, unrelated dirty files, refund review, source/public readers and legacy writers must remain unchanged except the exact ledger. Git index is preserved. No release commit/push/merge is implied by the package.
- A real release requires an authorized current representative DB + referenced public/private files, pre/post business snapshots, restore/reopen comparisons, concurrency/disk/receipt-growth measurements, exact existing-host runtime/config identity, public/mobile/native compatibility, live HTTPS/proxy/session/CSRF/MFA checks, external-effect reconciliation and a measured compatible rollback. Authorization exists; evidence is missing, so **do not enable/deploy this candidate yet**.
- `order_refunds.account_id` stays visible in the schema review; before affected Finance/account migration measure/resolve the lookup/index/ON DELETE behavior or record a justified disposition. No policy or schema workaround is included here.

## Non-destructive rollback after accepted writes

1. Contain sensitive effects/writers/jobs in the affected scope and preserve latest DB, files, logs and receipts.
2. Identify exact release input/runtime, command-key scope, incident interval, affected records/revisions and local/external delivery states. Separate rolled-back, committed and uncertain requests.
3. Disable `ZAYROVI_INDEPENDENT_SYSTEMS` or revert only to a verified compatible application build. Retain access/receipt schema, canonical domain rows, current agreements/payments/refunds/stock/audit and all newer transactions.
4. Reconcile `(system_key,user_id,command_key)`, request hash, response identities, sequences, audit, outbox intentions and definition/media/product-link mirrors. An uncertain response is retried with the **same key**, only after checking current authority and receipt; no automatic new-key duplication.
5. Do not restore an old DB over new transactions. Any compensating business effect requires its domain contract and audit; do not invent a refund/deposit/stock correction to make a test green.
6. Repeat integrity/FKs, public/private file checks, role/capability and consumer smokes before reopening the tested scope. Keep legacy compatibility until an evidenced exclusive-writer cutover.
