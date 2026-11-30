# Stories — implemented bounded port and comparative verification

Execution order 02, branch `arena/073fce74-ayrovi-beta1`, base HEAD `10cca7a34ff01e4982772a976744d856f1ac387c`. This is a continuation of a dirty, preserved checkout, not a clean-HEAD claim. Implementation and isolated local verification are complete for the bounded Story operation group described here. **No deployment, exclusive cutover, actual-host acceptance or physical-native acceptance.** Other CMS families and all 16 systems are not thereby complete.

## Authoritative state and writer/reader inventory

| Writer / reader | State and behavior | Disposition |
|---|---|---|
| Legacy dynamic Admin Story CRUD | `src/admin/routes.ts`, resource allowlist; `stories`, ordered `content_products`. CREATE/UPDATE plus soft-delete `EXPIRED`. Legacy authentication and status codes retained. | Retained; now uses transaction-neutral shared normalization/persistence. Existing external audit transaction boundary deliberately not inherited by new commands. |
| Independent CMS Stories | `src/cms/stories.ts`, `src/independent-systems/operationalRoutes.ts`, `storyUi.ts` | Implemented over the same rows/links, no second content store. List/detail and six commands. |
| Magazine writer | `src/magazine/service.ts` Story materialization and archive | Retained. Existing scheduled Magazine publication writes PUBLISHED with future publish_at; no migration to an invented worker/status. Legacy writes invalidate semantic aggregate revision. |
| Seed/migration writers | `src/services/officialStories.ts`, `editorialCatalogueDemo.ts`; `src/db/database.ts` bootstrap/one-shot migrations call existing services and initialize schema/content | Retained, including historical replacement/demo behavior. Not promoted into an independent runtime mutation path. Candidate bundle bootstrap test is synthetic only. |
| Ordered links | `src/services/contentProducts.ts`, Story preparation, legacy/editorial/demo writers | Same canonical links; fallback to legacy product_id retained. Revision includes raw ordered link rows/timestamps. No Catalogue/Inventory/Commerce writes. |
| Public gallery/direct/home | `src/public/routes.ts /stories`, `/:id/editorial`, `/home`; `src/services/storyEditorial.ts` | Existing PUBLISHED/window predicates retained. Safe-reference filtering now also protects historical unsafe rows without rewriting them. |
| Social feed/share | `src/social-commerce/feed.ts`, `src/magazine/publicShare.ts` | Public published/window projection retained; unsafe primary-media feed candidates are skipped **after cursor progress**, share image suppressed. No private reference emitted as Story media. |
| Supporting reads | `services/storyAlerts.ts` (IDs/copy/time only), `magazine/socialInteractions.ts` (published identity gate), `catalogue/contentProducts.ts` (reference/existence and Admin summaries), `services/contentProducts.ts` (public product attachment), `magazine/installOwnerReels.ts` (identity collision check) | Retained; none is a new public draft-media reader. Alerts/interactions do not gain CMS editing authority. |
| Web/native consumers | `client/src/social/storyService.ts`, `StoryViewer.tsx`, `components/StoriesShowcase.tsx`, App; `apps/mobile/src/api/{sections,storyEditorial,storiesShowcase,hooks}.ts` and existing viewer templates | DTOs, routes, editorial structures and asset references retained. Local API/bundle/browser tests do not claim physical-device/native runtime acceptance. |
| Adjacent configuration/assets | Stories showcase/settings, publishers, shared editorial layouts/templates and `/media/stories` assets; upload/private static gates | Preserved. No new upload, file overwrite, deletion or automatic publisher/identity creation. |

The inventory includes dynamic Admin resource routes; a literal route grep alone would miss these. Whole-repository baseline and changed-source hashes are captured in the evidence/preservation ledger.

## Mutation contract

`src/cms/storyMutation.ts` preserves the legacy Story field allowlist, enum values, trimming/secondary-image bounds, priority rounding, ISO date validation, editorial normalization/template representation, explicit ordered product-list precedence, `decideShoppable` and media normalization. Both legacy and independent paths use the synchronous, transaction-neutral row/link primitive.

Commands under `/api/systems/cms/operations/commands/`:

| Command | Capability in addition to current domain resource authority | Result |
|---|---|---|
| `story.create` | cms:write + cms:read | Forces DRAFT; no caller status override. |
| `story.update` | cms:write + cms:read; additionally cms:publish for PUBLISHED/SCHEDULED | Status is not writable input; omission preserves editorial/fields/links. |
| `story.publish` | cms:publish + cms:read | PUBLISHED, keeps existing time window. |
| `story.schedule` | cms:publish + cms:read | SCHEDULED with existing Story date rules; **not** News' future-only translation. |
| `story.draft` | cms:publish + cms:read | DRAFT; can hide a now-invalid reference without revalidating sellability. |
| `story.archive` | cms:archive + cms:read | EXPIRED, never physical delete. Can hide now-invalid media/products. |

Domain authority is current `cms` resource `story` read/write, not a grant on `news`. Canonical legacy role authority remains valid; deleting ERP permission rows does not revoke a CONTENT_MANAGER's canonical CMS authority. Tests use ORDER_MANAGER with explicit scoped grants to distinguish missing read, missing write and wrong resource; **no permission policy was changed to make a test pass**.

All commands require current scoped system session + explicit active membership, same-origin and CSRF, exact allowlist, caller-selected target + expected revision, and an Idempotency-Key. Generic executor repeats authority inside the transaction even for replay. Snapshot is the full Story row plus ordered raw content_products rows. Link-only or legacy changes invalidate stale edits. Same key with changed envelope conflicts; original key after committed response loss reconciles without a duplicate.

One transaction contains Story row, ordered links, mandatory audit row/field diffs and command receipt. Injected row/link/audit/field-diff/receipt failures leave none of them partially written. Existing `emitErpEvent` is best-effort and may swallow an event insert failure: this policy is preserved and explicitly tested; its rows are **not a guaranteed outbox or async completion evidence**. No external effects are introduced by Stories.

The Story-specific 524288-byte envelope/result ceiling supports the existing 100000-character editorial representation, including UTF-8; generic command defaults remain 65536/262144 bytes. Audit blob truncation remains legacy behavior; field changes/aggregate revision and receipt identity still exist. No new financial or stock policy.

## Scheduling/public visibility

Public gallery/direct/home/feed continue to require `status='PUBLISHED'`, publish_at <= now and expires_at NULL or > now. Expired time hides a PUBLISHED row; it does not rewrite status. SCHEDULED is **not automatically promoted**. Archive remains EXPIRED. Product visibility/sellability filtering and ordered linked-product/fallback semantics remain existing behavior.

Security behavior change: new independent writes reject private/traversal/invalid Story media (primary, secondary and nested slide/poster/article image/product-image references). Existing unsafe historical rows are not deleted or rewritten; public projections suppress their unsafe Story media/rows. Ordinary local/remote assets, valid editorial JSON/templates, Cloudinary VIDEO normalization and legacy routes remain. This is not byte-for-byte public parity for unsafe inputs; the intended security difference is tested and disclosed. Existing `/uploads` serving still has a stricter public allowlist than the legacy editorial namespace; a reference never grants file access or proves availability. Representative missing/blocked legacy files still need host classification.

## Comparative evidence, not just shared-helper equality

- Frozen specimen `tests/fixtures/legacy-story-baseline.ts` captures the **pre-Order02** legacy sanitizer, dates and Story config from preserved original bytes. JSON provenance contains original/block/specimen SHA256. A matrix compares creation/partial updates, Arabic/long strings, priority, secondary bounds, dates/timezones, video normalization, editorial/product references, omission/null and invalid inputs against the new primitive. Common editorial/media/catalogue dependencies intentionally remain shared existing services.
- Separate API comparison creates via legacy and independent routes, compares normalized row fields and ordered links (excluding generated IDs/timestamps), publishes both, compares direct public editorial/product DTOs, then archives both and compares EXPIRED state. Existing legacy/editorial/showcase/feed/share/upload tests also run.
- Full tests include draft isolation, bilingual preservation, valid/invalid editorial, ordered IDs, product mismatch/unavailable fallback, future window, expiry/null expiry, no SCHEDULED promotion, capability and session/CSRF/origin denials, wrong resource/read/write authority, stale legacy and link-only revisions, same-key retry/reopen/two isolated reopen/restore cycles, no overwrite of newer source transactions, injected atomic failures and large editorial payload.
- Independent Story list is explicitly paged/searched/status-filtered, excludes editorial_json, and is tested separately from News. Browser tests perform real create/publish/public read on desktop and mobile viewport; real committed-response-loss retry reselects the existing aggregate, then updates rather than creates again. Synthetic HTTPS tests retain CSP, cookies, cross-system/origin denial, keyboard focus, no overflow and zero page errors.
- Mobile failure exposed an unbroken revision expanding layout; wrap/min-width fix is tested without force-click. Failed attempts remain in ignored evidence directories.

See `VALIDATION-AND-RELEASE.md` for exact reports/counts/reproduction and unresolved release gates. Hero contract is separate in `HERO-ASYNC-CONTRACT.md`; no independent Hero publisher is installed by this batch.
