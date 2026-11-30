# Open decisions, findings and limitations

## Findings from inspected source and approved documents

1. The registry/maps describe sixteen independent systems, but the historical administrative collection is broader than any one finished independent-system interface. Source has a feature-gated independent-system shell and bounded operational/governance ports; it explicitly does not claim migration complete.
2. Legacy Admin, public website and customer-mobile consumers coexist. A proposed full-screen design does not mean its data contract, role mapping or public/native consumer has been migrated.
3. DEC020: identity/login/verification/session versus Commerce recipients versus CRM relational contacts/activities. Use explicit references, never automatic phone merging.
4. DEC021: Catalogue canonical definitions versus Inventory-owned quantities/reservations/movements versus Commerce trusted quotes/fees/validity/agreed snapshots. Discovery/AYWEBS source metadata is evidence, not approval or final commercial truth.
5. DEC022 mapping is not production implementation approval. DEC023 and current approval registers remain authoritative; the 56-entry transition mapping in this package is only a system-level design-review destination.
6. Order, Payment and Fulfillment stay separate. Confirmed deposit does not mean fully paid; outstanding balance, refund decision, executed refund and procurement/receiving review are different facts. The deposit lifecycle study has deferred D4; it is not a blanket implementation decision.
7. Admin foundations include scoped membership/session and protected governance review, but the dedicated redesigned Admin, campaigns, organization and unified native app are proposals. Shared identity does not imply shared tokens or all-system access.
8. Merchant Ops and Ads Ops are strategic future-boundary concepts. Showing their screen collections makes questions reviewable; it does not approve their business model, boundaries, finance, tenancy, consent, billing or integration.
9. Finance `order_refunds.account_id` disposition remains unresolved before an affected migration. Prototype comparisons do not close it.
10. CMS News/Reels have bounded source operations; legacy Hero/Story/publisher/layout contracts, asynchronous palette behavior, whole-set publication and consumer cutover are not solved by this study.

## Owner decisions

- **D01 Admin scope:** confirm dedicated governance versus alternative scope; preserve independent system ownership.
- **D02 Capabilities:** approve exact user/system/resource/operation catalogue, reviewer responsibility and separation of editing/publication/archive.
- **D03 Authentication:** approve shared identity, interface-specific session, MFA/recovery/step-up, secure native storage and reauthentication contracts.
- **D04 Mobile technology:** evaluate separate React Native/Expo, Flutter, native Swift/Kotlin, PWA; no framework mandate.
- **D05 Business policy:** confirm deposit/procurement/fees/validity/currency/refund conditions; no defaults invented.
- **D06 Finance schema:** resolve account relation/query/index/write considerations through the appropriate technical/business review.
- **D07 Merchant boundary:** approve tenancy, identity, catalogue contribution, commission/payout ownership before implementation.
- **D08 Advertising boundary:** approve accounts, consent, budget/spend, billing and measurement contracts first.
- **D09 Offline/push:** decide permissible low-risk drafts, data retention and minimized notifications; sensitive effects stay online-only by default in this study.
- **D10 CMS cutover:** characterize remaining legacy writer/read paths and schedule/expiry semantics before redesign rollout.
- **D11 Emergency access/delegation:** explicit owner/security policy, not hidden bootstrap or blanket privilege.
- **D12 Locale/accessibility:** approve English/Arabic/French vocabulary, actual RTL workflows, real-device and assistive-technology studies.

## What this delivery does not claim

- No production UI/API/policy/schema/role change, data migration, provider call, account creation, payment/refund, stock adjustment, publication or deployment.
- No real user interviews, production analytics, authenticated competitor benchmarking or Figma file inspection. No Figma URL was supplied; all editable source is local HTML/CSS/JS/JSON/SVG/Markdown.
- No physical Android/iOS device, native build, passkey/biometric/camera integration, secure token storage or complete native accessibility verification.
- No compliance certification, penetration test or complete WCAG conformance audit.
- No guarantee every historical legacy widget has a bespoke redesign. The 56 entries map to owner systems at review-entry granularity. New screen specifications cover 182 Web plus 12 mobile task designs using reusable floorplans.
- Nine state variations are demonstrated through a common state selector. State-specific messages are interaction specimens, not separate live backend implementations; success does not mean an actual command ran.
- All data is synthetic. Domain collections use four base fixtures extended to eighteen labeled examples for pagination. Charts are illustrative trend shapes, not a validated reporting/aggregation pipeline. Search/filter logic is local and intentionally limited.
- Mobile simplified profiles are not the complete production role catalogue. Client-side checks demonstrate UI behavior only and are not a security boundary. Existing source retains the actual layered authorization.
- Reviews and changes only update page memory/local feedback. No durable storage, service worker, cross-tab synchronization or transaction guarantees. Refresh discards all demo state.
- Reference pages may redirect or change. Datadog coverage is partial; SAP floorplans/receiving include versioned documentation; old Shopify IndexTable redirects to current references. Original pattern illustrations are not vendor screenshots. Screenshot-level competitor benchmarking remains a documented research gap.
- Chromium viewport checks and generated PNGs are synthetic layout evidence, not human task validation or real Android/iOS acceptance. See QA report for exact passed/failed/skipped checks, not a blanket readiness claim.

## Next stage recommendation

Owner reviews dossier and decision register → approves priorities and boundaries explicitly → operators validate top tasks and terminology → security/technical contract spikes for selected interfaces → design revisions → separately authorized implementation plan. Do not interpret opening the prototype or keeping a feedback note as approval to implement.
