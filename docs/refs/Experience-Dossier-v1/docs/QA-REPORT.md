# Prototype validation report

## Final executed result

- **18 browser test groups PASS / 0 FAIL** using headless Chromium **158.0.8127.0**, directly through **file://**, with no app/backend/database started.
- **20 static integrity checks PASS / 0 FAIL**.
- **194 default routes** rendered with matching documented titles: 182 Web and 12 mobile.
- **1,552 additional state presentations** checked (8 non-default states × 194 screens); with default routes this covers **1,746 screen/state presentations**, not 1,746 unique designs or independent business tests.
- **216 PNG captures:** 194 default screen images, 1 dossier landing, 20 responsive combinations (4 views × 5 viewport sizes), 1 RTL Admin directory.
- **0 page/console errors** and **0 external/network requests** recorded in the browser suite. Public reference links were not opened by tests. All images tested in the research page loaded from local assets.
- Exact run timestamp/environment in `content/qa-results.json`. Preparation crossed the session's 29 November / tool-capture 30 November UTC boundary; capture timestamps are retained rather than backdated.

## Functional checks performed

1. Local entry, exactly sixteen independent systems, no backend requirement.
2. Every Web/mobile route and visible title; source-authority boundary above Web content.
3. All default/loading/empty/success/warning/error/restricted/unavailable/stale presentations.
4. Searchable visual atlas and independent Admin screen filtering.
5. Local collection search, sort, selection count, pagination and empty-filter results.
6. Evidence drawer, focus inside modal and Escape dismissal.
7. Salma denied Finance membership; auditor sees permitted financial collection but cannot edit.
8. Required-field validation; synthetic draft input; unsaved-draft guard; cancel/confirm; reason validation; local result.
9. Editing is not independent approval: Catalogue editor review denied.
10. Membership requires explicit identity/system/operation selection, reason and impact review.
11. Mobile synthetic sign-in shows only three receiving-persona memberships; negative manual count rejected; a valid staged count does not post stock; session revocation returns to access-changed context.
12. Read-only mobile review rejected.
13. Four views at five synthetic viewport sizes without document-level horizontal overflow; dense Web tables may intentionally scroll inside their table region.
14. RTL direction preview, keyboard opening and modal Tab/Escape behavior.
15. Research reference coverage across all sixteen systems.
16. Catalogue variant matrix contains definition fields; Commerce remaining-balance projection uses monetary not receipt-quantity semantics; Merchant settlement remains an unresolved boundary, not a fabricated payout ledger.
17. Arrow-key record tabs and focus restoration; local reference assets loaded.
18. No runtime script errors or unintended network requests.

## Responsive matrix

| Profile | CSS viewport | Views checked |
|---|---|---|
| Desktop capture | 1440 × 1000 | All 194 defaults; all screen/state presentations |
| Laptop | 1366 × 768 | Landing, Admin membership, Finance collection, mobile home |
| Tablet | 768 × 1024 | Same four views; collapsible system screen menu |
| Android-like viewport | 412 × 915 | Same four views; no physical-device claim |
| iOS-like viewport | 390 × 844 | Same four views; no physical-device claim |
| Compact reflow | 320 × 740 | Same four views; scoped table overflow only |

The Android/iOS labels describe viewport sizes, **not actual Android WebView/Safari builds or devices**. Real keyboard, system Back, safe areas/notches, OS text scaling, camera, passkeys/biometrics, VoiceOver/TalkBack, lock-screen push and network interruptions remain unverified.

## Failures found and disposition

Raw earlier rounds are preserved, not replaced by a pass-only narrative:

- Round 01: 12 pass / 4 fail. A repeated same-route test retained a prior local filter; test setup was isolated with a fresh document. Mobile revocation assertion needed to wait for hash navigation. A compact-shell overflow was a real CSS issue and was fixed. Dialog focus handling was strengthened with explicit focus placement and Tab wrapping. Visual inspection also found white-on-white links in dark panels; button contrast was corrected.
- Round 02: 16 pass / 0 fail on the initial suite.
- Round 03: expanded suite 17 pass / 1 fail. The new variant-heading assertion compared mixed case against CSS-transformed uppercase text; corrected to a case-insensitive check after inspecting the actual definition matrix.
- Final round: 18 pass / 0 fail. Additional domain-specific variant, monetary and merchant-boundary assertions are included.

## Static integrity and preservation

Static checks validate unique IDs, all required screen contracts, journey target existence, reference coverage/assets, 56 historical mappings, 194 captures, local JS wrapper and absence of fetch/XHR/service-worker/durable-storage APIs. All 32 inspected source fingerprints still match at the time of validation. No node_modules/package manager/backend is required for the deliverable.

Preservation baseline: **4,791 preexisting entries**; **4,782 existing files unchanged**, **9 already-absent tracked entries still absent**; no new deletion, rename or modification of preexisting source. Branch, HEAD and Git index unchanged. `content/preservation-check.json` records the result. The full baseline stays in ignored build-out, not the distributable package. A preexisting repository-wide whitespace warning in `tests/sbase.test.ts` was observed but deliberately not changed; it is unrelated to this design dossier.

## What these passes do not establish

These are synthetic prototype checks, not production acceptance or security testing. There is no real transaction atomicity, authorization boundary, MFA challenge, native session, financial calculation pipeline, public CMS consumer validation, provider integration or runtime migration. The prototype intentionally uses simplified local personas and reusable floorplans. No human completion-time/error study, full contrast audit, full keyboard/screen-reader audit, Safari/Firefox/device execution or WCAG certification was performed.

Before implementation acceptance: operator task studies in each high-risk domain; Arabic/French/RTL terminology review; security-contract proof of concept; exact capability mapping and denial tests against approved source; physical Android/iOS runs; native accessibility; representative interrupted/uncertain-result and offline behavior; separate authorized production readiness gates.
