# Beta continuation 02 — Hero cache fencing and refund-account index

## Current owner scope

Experimental beta; no real orders or business transactions, per owner. Prior owner operational acceptance is waived as a pre-delivery gate and full production snapshot/restore certification is deferred, not passed. Preserve experimental content/settings and explicit system authority. No PR/merge, credential reset, host key use, destructive reset, production payment integration or infrastructure change.

## Actual source corrections

### Hero asynchronous palette cache

The existing legacy and startup callers all use `refreshHeroSlidePalette`. Before this change, an old extraction could update a slide by ID alone after the editor replaced its image. The completion now:

1. Captures current image URL, editorial `updated_at` and cache value before awaiting extraction, and rejects an already stale caller.
2. Checks the local file's SHA256 before/after extraction to discard a same-path replacement observed during that await.
3. Updates only the palette with a synchronous SQLite comparison-and-set on ID, exact image, editorial timestamp and previous palette. Derived cache completion no longer advances editorial `updated_at`.
4. Leaves newer metadata/palette, deleted/newer-incarnation rows, manual background and failed/missing-file fallback intact. No remote image fetch is introduced.

Eight new tests control asynchronous extraction over real SQLite/local files. Existing Hero tests still use real sharp and legacy API/public reader paths.

**Boundary:** this is a bounded stale-completion correction, NOT durable intentions, a monotonic generation, atomic filesystem/database coordination, cross-process file locking or restart reconciliation. An exact ABA restoring all compared values/bytes is not fenced by this snapshot. Changes after the final filesystem read by another process are not made atomic with SQLite. No independent Hero publishing command is exposed as complete; the durable worker contract remains unfinished.

### Finance refund-account relationship review

Added one nonunique full child index, `idx_order_refunds_account ON order_refunds(account_id)`, using the existing idempotent bootstrap. `account_id` remains nullable, references `customer_accounts(id)` and retains `ON DELETE SET NULL`; the order FK retains `ON DELETE CASCADE`. The appropriate backlog entry was removed after schema/plan/preservation verification.

The 10,000-row synthetic review proves account lookup and the refund child lookup during account deletion change from `SCAN order_refunds` to `SEARCH ... idx_order_refunds_account`. Index creation leaves financial rows/migration markers byte-equivalent at the serialized-row level; an old file without the index is upgraded and reopened twice with rows preserved. A separate deletion test retains refunds while setting the deleted account reference to NULL.

The retained evidence measures local index creation, allocated pages and 500 rolled-back insert probes with/without the index. Index storage and per-write maintenance are real tradeoffs. One warm local synthetic sample is **not** host timing, an fsync/commit throughput benchmark, a capacity promise or proof every legacy relationship is indexed. The full fresh schema still has 75 review candidates.

No refund amount/cap, payment state, commercial policy, service authorization, notification, refund source or provider behavior changed. This resolves the specific account-FK lookup/index review, **not** all Finance implementation, accounting correctness, audit atomicity or real provider reconciliation.

## Executed verification

A newly prepared ignored source copy, synthetic DB/files, allowlisted environment, disabled jobs and external-network-denying preload were used. No constructor/migration was run on the working checkout's or host's runtime DB.

| Profile | Passed | Failed |
|---|---:|---:|
| Foundation/schema/auth | 160 | 0 |
| CMS/Hero/Stories | 182 | 0 |
| Commerce/refund/delivery characterization | 81 | 0 |
| Domain operations | 284 | 0 |
| Public consumers/private media | 138 | 0 |
| Supply characterization | 87 | 0 |
| Recovery/command replay | 2 | 0 |
| Chromium real interfaces | 8 | 0 |

Profiles overlap: **do not sum as unique tests**. The complete sequential process exited 0, including `npm run audit:database`, root/client TypeScript checks and `npm run build`. Fresh schema audit: 168 tables, 466 indexes, 188 declared FKs, integrity `ok`, zero FK violations. Historical inventory counts describe earlier snapshots, not a regression assertion on this newer schema.

`execution-evidence.json` records commands, source/report hashes and actual results. `evidence/refund-index-review.json` retains the bounded query plans/measurements without business rows; `evidence/schema-audit-summary.json` retains metadata summary only.

## Delivery and remaining work

Changes target existing backend behavior; no customer-native implementation, native authentication broker or new memberships. The already built Admin APK is a separate hybrid HTTPS container, not acceptance of the full screen inventory. Its actual successful build evidence is in `../2026-11-29-admin-github-build-01/`. Java/Gradle/manifest/theme code is unchanged by this batch (only its README is brought current).

All sixteen system entries exist, but full operational migration across the dossier remains incomplete. Hero durable execution/reconciliation and per-screen functionality remain work. No host deployment or feature enablement is performed here. No exposed credential is used or stored, and the existing live Admin password is not reset.

Rollback is compatible application-code rollback: retain current DB and experimental content; the additive index may remain under old code. Do not reset/delete a database to undo this cache/index change. No data compensation, old-backup overwrite or automatic `DROP INDEX` is executed.
