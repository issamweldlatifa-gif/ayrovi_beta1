# Current owner clarification — experimental beta, not live commerce

This clarification supersedes earlier release-process assumptions, not historical test results.

## Owner decisions

- The platform remains experimental. The owner explicitly states there are **no real orders or business transactions** needing preservation. This is an owner-provided operating fact, not a result of a live database inspection.
- The owner asked to proceed without waiting for their operational acceptance and without the full production snapshot/restore exercise. These two process gates are **waived/deferred for the experimental beta**, not marked passed.
- Do not keep asking for the same approval. Continue functional implementation, corrections, GitHub Admin APK construction and preparation of the beta deployment.
- Earlier explicit constraints remain: no PR/merge; same branch only; no automatic broad grants, business-policy changes or credential reset. Existing experimental CMS content/settings and source still must not be deleted merely because no commercial transactions exist.

## Revised execution boundary

We no longer treat preserving an existing commercial transaction stream, full representative production restoration proof, or prior owner operational acceptance as blockers to this experimental beta delivery. No financial/commercial production certification is claimed or required to call this an experimental beta.

Actual missing functionality, failed native build/lint, authentication isolation, runtime configuration compatibility and having a safe authorized way to execute a deployment remain practical engineering tasks. An empty commercial workload does not make a broken APK compile or implement absent screens. Preserve available experimental content; do not run a speculative destructive reset or apply a migration to the wrong runtime database.

## Actual GitHub state when recorded

- Implementation pushed on current branch at `fe6aa25c73819d459b5008971292f6bd160a6148`, preserving the reviewed 79-commit remote ancestry as a single-parent commit; no force push, merge or working-file replacement.
- Admin build run `46353162228` **failed** in the combined assemble/lint step. The runner completed JDK/SDK setup, prerequisites and approved token checks. An Android lint artifact exists, but native acceptance is not claimed from that fact.
- Direct logs/artifact retrieval is unavailable from this workspace's restricted outbound network. A bounded diagnostics helper now emits compiler/lint failures as GitHub check annotations through the accessible API, while retaining the original failing exit code. No lint checks are suppressed.
- No host credentials from chat are used, stored or embedded. The exposed credentials warning remains applicable regardless of commercial data volume.

Current beta-specific gate states are in `current-beta-gates.json`. Earlier `NO_GO` ledgers describe earlier assumptions and evidence; they are not to be misread as reinstating owner-waived beta prerequisites.
