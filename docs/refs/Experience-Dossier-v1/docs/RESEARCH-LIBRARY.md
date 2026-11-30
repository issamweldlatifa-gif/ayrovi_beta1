# Reference library and research method

Research type: public primary-source desk research. Sources were searched/fetched during dossier preparation; tool-capture timestamps crossed 2026-11-29/30 UTC. The source URLs are version-sensitive. No paid vendor account, private customer data, Figma document or authenticated product was accessed. No operator interviews or vendor user tests were performed.

**Visual provenance:** original annotated SVG studies in `assets/pattern-*.svg`, plus final prototype PNGs in `visual-screens/`. Pattern studies are **not vendor screenshots**. Links lead to official pages with their own visual examples where available. No assertion that every vendor live widget was exercised. No external assets are needed to use the package offline.


## R01 — SAP Fiori: Role-based floorplans

Official source: https://www.sap.com/design-system/fiori-design-web/v1-96/discover/sap-products/sap-s4hana-only/best-practices-for-designing-sap-fiori-apps

Systems: control, commerce, purchasing, inventory

Observed: The official guide separates launchpad/shell, list report and object page; it asks whether device-specific capabilities justify native delivery.

Strength: A predictable object journey reduces relearning across enterprise records.

Limit: A shared floorplan is not a reason to collapse independent domains or reproduce a dense ERP shell on phones.

Apply to ZAYROVI: Use a common scope/header grammar but a specific workbench for each job. Preserve list context when opening a record.

Evidence quality: Official page fetched; version v1-96 is a versioned reference, not a claim of latest SAP UI.

Visual study: `assets/pattern-record.svg` (original diagram).


## R02 — IBM Carbon: Operational data tables

Official source: https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines

Systems: catalogue, inventory, finance, admin

Observed: The data-table guidance describes sorting, expandable rows, selection, toolbar actions and pagination; it explicitly distinguishes a table from a spreadsheet replacement.

Strength: Clear division of collection actions, row actions and progressively disclosed details.

Limit: An attractive table does not implement filtering logic, authorization or accessible interaction by itself.

Apply to ZAYROVI: Search/status filters, visible selected count and explicit inspect buttons. No bulk financial or governance changes in the prototype.

Evidence quality: Official guidance fetched. Embedded Storybook showed a preview error; no claim of exercising its live widget.

Visual study: `assets/pattern-table.svg` (original diagram).


## R03 — AWS Cloudscape: Table / card / contextual split

Official source: https://cloudscape.design/patterns/resource-management/view/

Systems: platform, aywebs-ops, logistics, admin

Observed: The official pattern distinguishes table, card and split views; contextual split panels are recommended only where comparing or troubleshooting records benefits from them.

Strength: Contextual investigation without losing collection position.

Limit: A permanent extra panel can overwhelm a simple task and compact screens.

Apply to ZAYROVI: Use evidence drawers for inspection, full pages for complex edits, and dedicated mobile task screens.

Evidence quality: Official page fetched; pattern guidance, not an integration with AWS.

Visual study: `assets/pattern-split.svg` (original diagram).


## R04 — Shopify Polaris: One grammar, multiple surfaces

Official source: https://shopify.dev/docs/api/polaris

Systems: commerce, merchant-ops, catalogue

Observed: The requested legacy IndexTable URL redirected to current Polaris references, which describe a shared web-component framework across app surfaces. Legacy search snippets were not treated as current API documentation.

Strength: A consistent action and resource grammar across different operational surfaces.

Limit: Merchant workflows and underlying policies cannot be imported into ZAYROVI; framework adoption is not required.

Apply to ZAYROVI: Readable resource indexes and contextual action bars. Merchant screens remain explicitly unvalidated concepts.

Evidence quality: Redirect recorded; current official references fetched. No obsolete component API copied.

Visual study: `assets/pattern-table.svg` (original diagram).


## R05 — Stripe: Reconciliation with provenance

Official source: https://docs.stripe.com/payouts/reconciliation

Systems: finance, commerce, merchant-ops

Observed: The official guide separates payout objects from their constituent balance transactions and notes that manually created payouts require the operator's reconciliation against history.

Strength: Financial aggregates remain inspectable through source movements and references.

Limit: Stripe's settlement model, fees, ledger and currencies are not ZAYROVI business rules.

Apply to ZAYROVI: Side-by-side evidence matching and explicit confirmed/decided/executed distinctions; no invented refund or deposit percentage.

Evidence quality: Official guide fetched, first content chunk; no live financial account accessed.

Visual study: `assets/pattern-reconcile.svg` (original diagram).


## R06 — Salesforce Lightning: Record context and activity history

Official source: https://www.lightningdesignsystem.com/2e1ef8501/v/0/p/755aff-components

Systems: crm, control, admin

Observed: Official component guidance lists Activity Timeline, Path and Split View; it warns that visual blueprints do not provide behavior, logic or complete accessibility implementation.

Strength: A record header and chronological next-action history support relationship continuity.

Limit: A sales path is not a universal state machine; CRM must not absorb identity or financial authority.

Apply to ZAYROVI: Relationship workspace with explicit links, contacts, notes and follow-ups; chronological access audit in Admin.

Evidence quality: Official page fetched; no Salesforce component code or identity reused.

Visual study: `assets/pattern-timeline.svg` (original diagram).


## R07 — Sanity: Draft / preview / schedule distinction

Official source: https://www.sanity.io/docs/user-guides/content-releases

Systems: cms, ads-ops

Observed: The guide distinguishes versioned drafts and published content, and states that setting a release time alone does not schedule the release; a separate confirmation is required.

Strength: Explicit preview and scheduling prevent accidental publication.

Limit: Content Releases is described as a paid feature; its grouped-document model does not automatically match legacy ZAYROVI Hero or Story lifecycles.

Apply to ZAYROVI: Separate save, preview, review and schedule actions. Existing Story expiry and Hero whole-draft-set semantics stay visible.

Evidence quality: Official guide fetched; first chunk only. No dependency or subscription proposed.

Visual study: `assets/pattern-publish.svg` (original diagram).


## R08 — Apple Human Interface Guidelines: Persistent mobile destinations

Official source: https://developer.apple.com/design/human-interface-guidelines/tab-bars

Systems: mobile, admin

Observed: The HIG describes tab bars as top-level navigation rather than actions, recommends labels and state preservation, and discusses appropriate destination count and adaptive sidebars.

Strength: Stable task-oriented destinations preserve orientation on mobile.

Limit: Apple visual materials are not a reason to sacrifice contrast or impose iOS-only behavior on Android.

Apply to ZAYROVI: Home, Systems, Inbox and Account remain stable; unavailable content explains access status rather than unpredictably removing a tab.

Evidence quality: Official HIG fetched. Native VoiceOver, safe-area and hardware behavior still need physical-device validation.

Visual study: `assets/pattern-mobile.svg` (original diagram).


## R09 — Material Design 3: Compact navigation and consistent destinations

Official source: https://m3.material.io/components/navigation-bar/overview

Systems: mobile, inventory, logistics

Observed: The official navigation-bar overview describes compact/medium layouts and three to five equal-importance destinations that stay consistent across screens.

Strength: A small stable destination set leaves room for task content and touch controls.

Limit: A shared HTML demonstration is not a native Android component implementation or TalkBack certification.

Apply to ZAYROVI: Four labeled mobile destinations; task actions stay in content/bottom review region, not in navigation.

Evidence quality: Official overview fetched; no framework mandate.

Visual study: `assets/pattern-mobile.svg` (original diagram).


## R10 — Microsoft Entra: Access review is distinct from access assignment

Official source: https://learn.microsoft.com/en-us/entra/id-governance/manage-access-review

Systems: admin, platform, control

Observed: The official article describes scoped reviewers, recertification input and a later application of review outcomes; role and license prerequisites are explicit.

Strength: Makes review scope, responsible reviewer and outcome consequences reviewable.

Limit: Entra roles, licensing, automation and recommended removal rules are not imported into ZAYROVI policy.

Apply to ZAYROVI: Membership difference preview, affected-session impact, reason and audit. Periodic review campaigns are owner-review proposals only.

Evidence quality: Official article text fetched; page also contains an authorization notice. No tenant was accessed.

Visual study: `assets/pattern-access.svg` (original diagram).


## R11 — Algolia: Reproduce search before changing relevance

Official source: https://www.algolia.com/doc/guides/managing-results/troubleshooting/troubleshooting-search

Systems: discovery, catalogue, intelligence

Observed: The official guide recommends finding actual search parameters and reproducing them in the dashboard before testing changes.

Strength: Evidence-based comparison avoids opaque relevance adjustments.

Limit: Search ranking confidence is not product identity approval, owned stock or a trusted commercial quote.

Apply to ZAYROVI: Observation/source/freshness comparison and a visible query/filter context; no claim of connected search provider.

Evidence quality: Relevant first article chunk fetched; appended site configuration was not used as research content.

Visual study: `assets/pattern-compare.svg` (original diagram).


## R12 — Datadog: Incident context and investigation

Official source: https://docs.datadoghq.com/incident_response/incident_management/investigate/

Systems: platform, control, intelligence

Observed: The official incident-details search result describes overview, responders, pending tasks and chronological incident entries. The fetched destination redirected to Incident Investigation; its first chunk was navigation-heavy.

Strength: Incident evidence and pending work stay together with an accountable responder.

Limit: Only the available public documentation/search excerpt was reviewed; no claim of inspecting a real Datadog account or full current incident UI.

Apply to ZAYROVI: Timeline, exact runtime identity and recovery evidence in Platform; no destructive operational button on a summary dashboard.

Evidence quality: Official destination reached, partial text coverage; current full visual behavior requires further verification.

Visual study: `assets/pattern-timeline.svg` (original diagram).


## R13 — SAP Receive Products: Scan or enter; review quantities deliberately

Official source: https://help.sap.com/docs/SAP_FIORI/5d441ea8c6ba4ee798d1a679165b3970/2cc13f5e71024f2a97cb0dfa9bfd155e.html

Systems: purchasing, inventory, logistics, mobile

Observed: Versioned SAP ERP guidance describes manual ID fallback, expected versus received quantities and distinct trusted versus detailed receiving modes.

Strength: Manual fallback and variance visibility support real warehouse conditions.

Limit: This is older versioned guidance, not a current SAP product audit. Trusted auto-posting would be an unapproved ZAYROVI business rule.

Apply to ZAYROVI: Mobile SKU-entry simulation with no camera permission and no automatic stock posting; explicit variance review stays mandatory in the concept.

Evidence quality: Official versioned guide fetched; process inspiration only.

Visual study: `assets/pattern-receive.svg` (original diagram).


## R14 — Google Ads: Hypothesis, experiment, then explicit application

Official source: https://support.google.com/google-ads/answer/10682377?hl=en

Systems: ads-ops, intelligence, cms

Observed: The official Experiments guide distinguishes proposed campaign changes, original versus experiment comparison, and a later apply/replace decision; cards and table review are described.

Strength: A comparison step separates an idea from an irreversible launch/spend decision.

Limit: Advertising accounts, budget splitting, success metrics and consent policies are not established for ZAYROVI.

Apply to ZAYROVI: Concept-only brief, creative reference and hypothesis comparison. Live launch is unavailable pending strategic approval.

Evidence quality: Official help guide fetched; no ads account, campaign or billing action accessed.

Visual study: `assets/pattern-compare.svg` (original diagram).


## Gaps / next research

1. Obtain owner-approved actual operator sessions per system; measure completion/error/recovery for real tasks, not preference alone.
2. Review actual authenticated SAP/Shopify/Stripe/CRM tooling only through legitimate access and with no private-data export.
3. Verify current vendor patterns that redirected or were partially fetched; do not code against legacy API names.
4. Arabic/French terminology, RTL semantics, color-vision and screen-reader studies with actual users.
5. Physical Android/iOS navigation, camera fallback, interrupted sessions, biometrics and spotty network.
6. No unlicensed screenshots are bundled. If owner requires screenshot-level competitor comparison, capture approved public examples with attribution and review redistribution rights separately.
