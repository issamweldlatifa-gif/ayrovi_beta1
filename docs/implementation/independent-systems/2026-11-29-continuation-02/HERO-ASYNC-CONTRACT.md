# Hero — publication and asynchronous reconciliation contract

Status: **contract/preparation only; no independent Hero writer, migration or worker installed.** This follows the Stories port. It is not a claim that existing Hero satisfies this contract. Existing routes/services/settings/files remain available. No strategic system boundary, publication policy or provider is changed.

## 1. Existing behavior characterized

| Surface | Existing implementation and semantics | Safety consequence for port |
|---|---|---|
| Manage / preview | `src/admin/routes.ts` explicit `/hero-slides/manage`, `/preview`; `heroSlideDrafts.ts` merges `hero_slides` and `hero_slide_drafts`. Preview has no-store; `hero_carousel_settings.max_cards` caps both preview and public cards. | Retain published-only public reader; preview is authorized and never becomes a public draft endpoint. |
| Draft create/edit | `POST /hero-slides/drafts`, `PUT /hero-slides/drafts/:id`; editable allowlist from `heroSlideDrafts.ts`. One pending CREATE/UPDATE/DELETE per stable card ID. An UPDATE identical to published values removes its draft. Editing a pending DELETE revives an UPDATE. | Do not create another editorial store or replace the existing merge/validation rules. |
| Delete/discard | Unpublished CREATE deletion removes its draft immediately; live deletion records DELETE until publication. Per-card discard restores live state or removes an unpublished draft; discard-all clears pending rows only. Neither deletes files. | `discard`, `delete intent`, `published deletion` and file deletion are distinct. Keep those semantics. |
| Reorder | Checks duplicate/unknown/deleted IDs; provided subset assigned `(index+1)*10`; omitted cards retained. Existing writes are sequential, not whole-operation atomic. | Preserve subset semantics; port must make the requested reorder plus audit/receipt atomic, not silently require a full list. |
| Publish | Validates all non-DELETE drafts again, including destination existence and local image availability. Explicit manual BEGIN/COMMIT applies rows and clears drafts, then audits, then awaits palette refresh. | **Never call this handler inside `executeCommand`.** Extract a transaction-neutral synchronous primitive first. Audit failure after old COMMIT can leave publication committed without response/audit. |
| Public | `src/public/routes.ts /hero-slides` uses published rows and `toPublicCards`; active/image/href/destination/window checks; manual background overrides parsed palette; dates include both bounds. No drafts. | Keep public field names/order/cap/manual fallback/availability and web/native consumers. Do not translate to Stories/News scheduling. |
| Files | `heroImageAvailable` checks local existence; HTTPS is accepted without outbound probe. `heroImageStore.ts` writes normalized JPG, three WebP variants and analysis; upload is not a SQL transaction. Current root is cwd/data/uploads/hero. | Missing/corrupt/private/changed files need classification. Do not equate HTTPS acceptance with availability, or DB restore with file recovery. No remote fetch/provider added. |
| Palette | `refreshHeroSlidePalette` reads local bytes, awaits sharp, then updates by ID only and changes `updated_at`; failures are logged/swallowed. `refreshStaleHeroPalettes` also runs at startup. Replaced image can receive a late old-image palette. Remote HTTPS has no local extraction. | Existing completion is neither durable nor compare-and-set. Startup and legacy callers must participate in the eventual safety protocol too, not only the new route. |
| Other settings/tools | `hero_carousel_settings`, public event collection, historical resource config, Lens upload use of `storeHeroImage`, home-cover/settings and experiments remain distinct callers. | Inventory all active writers before cutover; do not bulk remove or repurpose tables. |

Existing regression evidence is in the CMS profile: `hero-slide-drafts`, `hero-slide-drafts-logic`, `hero-carousel`, `hero-carousel-admin-flow`. These cover draft isolation/edit/preview/reorder/delete/discard/windows/invalid whole set/missing file/legacy permission/audit/public contract. They do **not** prove durable async retry, interrupted worker recovery, independent Hero authorization or host media parity. Source inspection identified those gaps; no green test is offered as proof they are solved.

## 2. Aggregate and current authority

- Use an explicit singleton target for the **entire Hero draft/live editorial aggregate**, not a slide-only revision for publish, reorder or discard-all. Version the canonical encoding.
- Revision input: all pending rows sorted by stable ID (change type, every editable value, actor and timestamps); published editable rows sorted by ID (including compatibility destination/target fields affecting projection); relevant carousel settings. Include the complete pending set, even cards outside the public max-card cap. A legacy edit, delete, new draft, order change or setting change must invalidate the operator's expected revision.
- Keep derived palette/extraction timestamps out of the editorial revision; give derived jobs their own input identity. Otherwise a palette worker causes meaningless editorial conflicts. Verify this exclusion against legacy timestamp-only writes; a semantic draft/live edit is never excluded.
- Destination validity and referenced media safety/identity are **revalidated**, not trusted from a previous revision. Capture a separate media manifest digest. File mutation cannot be made atomic by hashing a SQL row: staged immutable verified bytes and a final identity recheck are required for any publication that creates/moves files.
- Current system session and explicit active CMS membership, CSRF plus origin, domain read + resource/action permission are checked before and inside the transaction, including same-key replay. Draft/reorder/discard need CMS write; publication needs CMS publish; published removal needs CMS archive as well. These are mappings to the existing capabilities, not new automatic grants. Exact resource/action mapping must be exercised with a role lacking canonical CMS authority.
- Read/preview/status access does not grant upload, write, publish or archive. No automatic user selection, identity merge or membership creation.

## 3. Three boundaries — none substitutes for another

### A. Synchronous local acceptance (one SQLite transaction)

1. Validate allowlist, exact key/envelope and expected aggregate revision; authorize current actor again.
2. Validate the whole pending set/destinations and the verified media-reference manifest. Reject before mutation when invalid. No network, `await`, file conversion/move/deletion or nested BEGIN in this primitive.
3. Apply only captured draft IDs to existing `hero_slides`; remove precisely those captured drafts. The transaction's write lock and revision check prevent removing another operator's new draft. Reorder/discard use the same boundary.
4. Insert audit/field diffs and **durable execution intentions** required by this publication, then its idempotency receipt. All succeed or all roll back. Existing best-effort `erp_events` is NOT a reliable outbox and MUST NOT be used as the sole durable intention.
5. Receipt records publication identity, before/after editorial revisions, accepted counts, immutable input manifest digest, and intention IDs. Its stable response says `localCommit=COMMITTED` and `asyncCompletion=PENDING` (or explicit no-effect classification). Receipt replay returns original acceptance and a separately read **current** execution status, never a fabricated completion.

`executeCommand` is synchronous today. No Promise may escape its transaction. Do not retrofit async behavior by returning a Promise that commits before work finishes. If a small acceptance response is used, immutable publication evidence must still be persisted, not reconstructed from a later edited draft set.

### B. Durable execution intentions (proposed additive execution evidence)

Not a new Hero content store. Proposed same-DB metadata keyed by `(publication_id, card_id, effect_kind, input_identity)` with unique constraint; publication links to existing command identity `(system_key,user_id,command_key,request_hash)`. Required fields:

- operation kind (palette, staged media validation/promotion only if actually required), expected live image/reference identity, immutable input hash/length, algorithm version and desired output identity;
- state, attempt number, claim token/lease owner/expiry, next eligible retry time, bounded sanitized last error, created/updated/completed timestamps;
- verified output hash/metadata and completion evidence, or explicit not-applicable reason. No credentials, raw personal documents or complete remote URLs with secrets in logs;
- parent publication and supersession relation. A unique job key does not itself prove exactly-once external effects.

States: `PENDING → RUNNING → CONFIRMED`; recoverable failure `RUNNING → RETRYABLE`; lost/expired claim `RUNNING → UNCERTAIN → reconciliation`; permanent invalid input `FAILED_REQUIRES_REVIEW`; changed input `SUPERSEDED`. Remote image without local palette extraction is explicitly `NOT_APPLICABLE_REMOTE` with the existing fallback, **not** confirmed extraction. Deleted cards/obsolete image jobs become SUPERSEDED; no cleanup of still-referenced files.

Claim with an atomic conditional update and fresh token. On restart, enumerate durable pending/retryable/expired-running rows, do not infer from process memory. Retry policy/limits are operational settings with evidence, not invented publication business policy. No real provider effect is authorized by this contract.

### C. Async execution and confirmation (outside the acceptance transaction)

- Read only verified classified local public media; reject private/traversal/symlink/out-of-root inputs. Resolve against the configured data root, not an assumed cwd. Recheck input bytes/hash after reading.
- For palette, pure extraction from captured bytes. Before applying, open a short transaction and compare job token, algorithm/input identity and **current card image identity**. A late A result after image B publication cannot overwrite B. Same URL with changed bytes is not the same input. Current card deleted or replaced => supersede result.
- Apply derived palette and completion proof in the same short transaction. Do not change editorial revision for derived-only work. A crash before commit leaves the job retryable/uncertain; a crash after commit is reconciled by stored output identity, not re-publication.
- File transforms, if introduced, write to private staging, validate complete outputs, hash them, promote by atomic rename to immutable final names on the same filesystem, then confirm names/hashes. Crash after rename but before SQL confirmation => inspect final bytes against intended identity, confirm if equal; quarantine/report disagreement; never overwrite a mismatched existing final file. Disk full/partial WebP batch is not completion.
- A successful extractor return, missing error, receipt existence, or an incremented startup counter is **not** confirmation. Completion means all required intentions have matching confirmed evidence; expose per-effect pending/failed/superseded/not-applicable states.

## 4. Uncertain outcomes and rollback

| Interrupt/failure | Required recovery |
|---|---|
| Before synchronous commit, any row/audit/intention/receipt failure | Roll back all local effects; same key can retry after fixing cause. |
| Local commit, response lost | Current authority + same key/hash returns same publication; read intentions; never publish a new draft set under a new key merely because response was lost. |
| Worker killed after claim | Expired claim becomes UNCERTAIN; inspect existing outputs and current input identity, then conditional confirm/retry/supersede with a new fenced claim. |
| Palette finished for obsolete image | Discard derived result and mark superseded, without updating the newer card. |
| Files changed/missing/private or disk full | Fail visibly; do not republish drafts, expose private bytes, mark success, or delete original evidence. |
| Audit/intention committed, optional event bus fails | Durable acceptance/intention remains authoritative; event bus is not completion/delivery authority. |
| Application rollback after later accepted edits | Disable affected new writer/worker; preserve latest DB/files/audit/receipts/jobs. Use compatible code only. Restore backups solely into new isolated destinations. Reconcile pending effects; never replace newer transactions with old backup. |

## 5. Port gates and next executable batch

Before registering any Hero independent command: extract/test transaction-neutral mutation; add same-DB durable intention schema with reopen/idempotence; implement fenced worker/CAS and status projection; route legacy/startup palette callers through safe reconciliation (preserving compatibility); characterize configured-root/private path behavior; verify old/new draft/public/native projections. Do not expose an incomplete independent publisher.

Mandatory tests: full-set stale revisions including link/settings/legacy edits; simultaneous reorder/publish/discard; empty publish; subset order parity; create/update/delete/discard-all; archive/publish separation; revoked replay; injected audit/intention/receipt failures; crash after local commit/claim/file rename/derived write; same URL changed bytes; image A→B late-result race; two workers/fenced lease; missing/corrupt/private/symlink files; partial variant batch/disk failure; restart twice; same-key reconciliation; browser pending/uncertain/failed status; original and new public DTO equality including inclusive windows/manual background/card caps.

**Disposition:** the contract is now explicit; the durable executor/CAS/file protocol still needs implementation and verification. Existing Hero is NOT independently migrated and is NOT certified safe for interrupted async completion. Preserve legacy operation pending that work. This is a technical safety gate, not a request to repeat authorization.
