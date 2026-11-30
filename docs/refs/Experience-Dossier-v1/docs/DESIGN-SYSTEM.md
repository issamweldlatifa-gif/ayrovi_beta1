# ZAYROVI experience design system — proposal v1

## Identity and hierarchy

Inspected starting points: `client/src/design/editorial/identity.json` v5, `client/src/design/tokens.css`, `docs/DESIGN_SYSTEM.md`. This package is a proposal using those foundations, not a replacement token distribution.

- Ink **#0A0A0A**, paper **#FFFFFF**, neutral canvas **#F2F2F2**. No blue accent. Black primary actions/focus. Grey warning contexts explain uncertainty with words.
- Existing yellow **#F2AE00** is purchase-only with ≤4% coverage; this administrative prototype does not use it as a decoration, notification color or generic CTA. The copied official Za. logo retains its source yellow rather than recoloring brand artwork; its small footprint is separate from purchase-action styling. Source asset naming says lockup-black although the actual artwork is the Za. mark, not a full text wordmark; the header pairs it with a plain ZAYROVI text label for clarity.
- Green **#236044** and red **#B42318** supplement explicit status labels and symbols. Never communicate by color alone. Disabled actions remain distinguishable from selected actions.
- Product silhouettes, diagrams and abstract editorial artwork are original SVG studies, explicitly not actual product photography or vendor screenshots. They can be edited directly.
- Bundled existing extracted ZAYROVI sans plus Noto Sans Arabic with their notices/licenses. Default copy is English with Arabic headings/content and direction preview; complete Arabic/French localization is not claimed.

## Density and components

Base operational body 15px; supporting text 11–13px. Important titles 30–42px, editorial landing 42–78px. Do not use landing display typography for dense records. Spacing scale 4, 8, 12, 16, 24, 32, 48. Border radius 9–14px for controls/panels, 20px for an editorial hero; mobile device frame is presentation only.

**Shell:** brand → dossier tools → explicit simulated identity. System rail owns that system's internal pages only. Page heading explains job, capability classification and primary action. Authority boundary stays visible above content. Evidence/source/freshness must remain inspectable. Footer links point to owner systems, not merged tabs that silently change data authority.

**Collection:** titled semantic table; search; state filter; advanced-filter modal; sort; page size of six synthetic records; selected count; row inspect drawer; full object workspace. Export explicitly downloads demonstration CSV. Selection never triggers an undeclared bulk business operation. No select-all access grant.

**Object:** stable reference, owner/status context, Overview/Related/History tabs. Related references recheck target membership. Order, Payment and Fulfillment get distinct lanes, not a single omnipotent status badge. Catalogue record shows definition context, not stock/price. CRM record contains no login controls or financial balances.

**Input:** visible labels, required marker, helper and error. Non-negative numeric constraints apply to UX demonstration fields, not unspecified business calculation rules. Review before confirmation. Sensitive note ≥5 characters. Native browser constraints checked explicitly; empty/invalid data cannot enter the local success path. No telephone equality merge, fee percentage, tax policy or currency conversion is encoded.

**Dialog / drawer:** native modal element; title; labeled close; Escape; focus restoration. Drawer for contextual evidence, full page for complex editing. Preserve input on cancellation/error. Unknown command outcome should retain intent and reconcile; this prototype illustrates messages rather than actual idempotent transactions.

**Feedback:** local toast uses `role=status`. Errors use `role=alert`. Success says what happened and what did not. Loading/empty/denied/unavailable/stale are separate selectable states, not all empty cards. Synthetic success state is labeled as illustrative, never an actual API receipt.

## Individual system experience identities

| System | Information motif / distinctive workspace |
|---|---|
| Control | Cross-domain signal brief; source freshness, responsible owner and handoff priority |
| Commerce | Agreement workspace; three lifecycle lanes; recipient editor and commercial snapshot |
| Finance | Evidence-to-agreement comparison; currency scope, confirmed collection and remaining balance |
| Catalogue | Product definition studio; neutral silhouette grid, completeness and variant matrix |
| Inventory | Quantity ledger; owned/reserved/available columns and movement provenance |
| Purchasing | Need → supplier → purchase → expected/actual receiving; variance review |
| Logistics | Fulfillment board; pick/pack task and provider-event timeline |
| CRM | Relationship workspace; contact context, task board and chronological continuity |
| Discovery | Search laboratory; source/freshness/uncertainty and candidate comparison |
| AYWEBS Ops | Execution desk; instruction/capture comparison, blockers and uncertain outcomes |
| CMS | Editorial studio; surface-aware media, storyboard, draft/live comparison and calendar |
| Merchant Ops | Deliberately provisional scope review; boundary questions instead of fabricated merchant revenue |
| Ads Ops | Concept brief / baseline comparison; consent/spending authority blockers instead of fake campaign success |
| Intelligence | Metric-definition-first projection; lineage, freshness, scope and exclusions |
| Admin | Governance workbench; explicit user/system/operation review, impact and audit |
| Platform | Runtime/recovery evidence; incident history, delivery uncertainty and containment questions |

Shared layouts intentionally reduce operational relearning. Not every screen is a unique hand-drawn composition; authored domain content, fields, flows and ownership differentiate reusable floorplans. Further operator testing is needed to determine optimal information density.

## Responsive behavior

- Large desktop ≥1650: wider workspace and larger metric values.
- Desktop/laptop 1181–1649: persistent system rail, side context and four-metric row.
- Laptop ≤1180: dossier navigation wraps into scrollable row, two-column metrics, heading actions move under title.
- Tablet ≤850: system rail becomes an explicit expandable screen menu; one content/context column; cards reorganize.
- Compact ≤520: forms stack; dense Web tables scroll **inside their table region** with labels; task boards stack; compact typography. No claim that a dense Web permission matrix is an appropriate native mobile interface.
- Dedicated mobile study: task cards, four bottom destinations, review actions in content, touch target ≥44px, safe-area-aware bottom spacing. Physical keyboard appearance, OS gestures, assistive technologies, notches and dynamic text remain native-device gates.

## Accessibility / acceptance plan

Semantic landmarks/tables/forms; skip link; labeled selectors and checkboxes; visible 3px black focus; keyboard-operable native controls; modal focus; status/error text; no auto-motion beyond reduced-motion-aware skeleton; RTL layout inspection. Source assertions and Chromium checks are a subset of WCAG review, not conformance. Test contrast on all states, screen-reader names/order, zoom/reflow at 200/400%, real Arabic bidi content, iOS VoiceOver, Android TalkBack, switch control and touch ergonomics with actual users before implementation acceptance.
