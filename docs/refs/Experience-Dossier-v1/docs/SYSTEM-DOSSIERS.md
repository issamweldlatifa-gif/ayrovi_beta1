# Sixteen independent-system dossiers

All proposed screens are fully indexed in `SCREEN-SPECIFICATIONS.md` and in the local interactive atlas. Shared interaction patterns do not transfer data ownership. Source inspection is static, not runtime verification.


## IS01 — Control / القيادة

**Purpose:** See the whole. Act in the right place.

**Responsibility:** Authorized management projections, not transactional truth

**Users:** Operations lead, Executive reader. These are functional design personas, not approved production roles.

**Boundary:** Aggregates link to their owner. Control cannot mark orders paid, move stock or modify identity.

**Inspected starting point:** `src/back-office/resources.ts`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `control.overview` **Operational brief** — Separate urgent cross-domain signals from contextual management indicators. Primary: Inspect signal. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `control.signals` **Signal inbox** — Triage exceptions with owner and last-refreshed timestamp, without accepting the underlying transaction. Primary: Assign review. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `control.signal` **Signal investigation** — Inspect a management signal, its freshness and linked source record. Primary: Open source record. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `control.journey` **Commercial journey** — Trace a reference through separate Order, Payment and Fulfillment lanes. Primary: Trace reference. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `control.priorities` **Priority review** — Arrange review work by urgency without changing domain statuses. Primary: Review priority. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `control.handoffs` **Cross-system handoffs** — Inspect unacknowledged operational handoffs and responsible domains. Primary: Inspect handoff. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `control.brief` **Daily brief editor** — Prepare a management note with explicit source links and caveats. Primary: Save brief. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `control.reports` **Management views** — Inspect illustrative trends with scope and data freshness labels. Primary: Inspect definition. Surface: Web only. Capability: Requires verification — projection or configuration scope.
- `control.activity` **Coordination history** — Read who acknowledged a signal and where the next action belongs. Primary: Inspect event. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `control.settings` **View preferences** — Configure personal management view density and time range, not global business policy. Primary: Save preferences. Surface: Web only. Capability: Requires verification — projection or configuration scope.
- `control.access` **Projection access** — Explain which domain projections may be viewed under each simulated profile. Primary: Review access. Surface: Web only. Capability: Proposed / not implemented.

### Main journeys

- **Contain → restore separately → reconcile**: Identify exact runtime and incident → Contain sensitive effects → Inspect consistent DB + files evidence → Restore to NEW isolated destination → Reconcile newer commands and delivery. Guard: Never overwrite a newer live DB with an older backup.

### Dependency contracts

Related owners: commerce, intelligence, platform. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Signal / Owner / Freshness / State**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **View name / Source domain / Reporting period / Responsible team** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R01 SAP Fiori** — Use a common scope/header grammar but a specific workbench for each job. Preserve list context when opening a record. Limitation: A shared floorplan is not a reason to collapse independent domains or reproduce a dense ERP shell on phones.
- **R06 Salesforce Lightning** — Relationship workspace with explicit links, contacts, notes and follow-ups; chronological access audit in Admin. Limitation: A sales path is not a universal state machine; CRM must not absorb identity or financial authority.
- **R10 Microsoft Entra** — Membership difference preview, affected-session impact, reason and audit. Periodic review campaigns are owner-review proposals only. Limitation: Entra roles, licensing, automation and recommended removal rules are not imported into ZAYROVI policy.
- **R12 Datadog** — Timeline, exact runtime identity and recovery evidence in Platform; no destructive operational button on a summary dashboard. Limitation: Only the available public documentation/search excerpt was reviewed; no claim of inspecting a real Datadog account or full current incident UI.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS02 — Commerce / التجارة

**Purpose:** One agreement. Three distinct lifecycles.

**Responsibility:** Orders, recipients, trusted quotes and agreed commercial snapshots

**Users:** Commerce operator, Commercial reviewer. These are functional design personas, not approved production roles.

**Boundary:** Order, Payment and Fulfillment are separate. A deposit is not full payment; fees, deposit rates and procurement conditions remain approved-policy inputs.

**Inspected starting point:** `client/src/admin/AdminApp.tsx`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `commerce.overview` **Commerce desk** — Prioritize quotes, order exceptions and fulfillment readiness without conflating their states. Primary: Open order. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `commerce.records` **Orders** — Search order references and filter commercial, payment and fulfillment lanes independently. Primary: Create draft order. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `commerce.detail` **Order workspace** — Review agreed line snapshots, recipient contact and linked payment/fulfillment facts. Primary: Review change. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `commerce.quote` **Quote builder** — Prepare a trusted quotation from source evidence; unresolved fees are left undecided. Primary: Preview quote. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `commerce.quote-review` **Quote review** — Compare source observations with the proposed agreement before owner-authorized acceptance. Primary: Review quotation. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `commerce.recipients` **Order recipient contact** — Edit only the recipient for the selected order, never login identity or CRM profile. Primary: Review recipient edit. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `commerce.payment-view` **Deposit & remaining balance** — Read amount due, confirmed cash and remaining balance in the agreement currency. Primary: Open Finance review. Surface: Web only. Capability: Proposed / not implemented.
- `commerce.procurement` **Procurement eligibility** — Show approved-condition evidence or an explicit policy blocker before purchasing handoff. Primary: Review evidence. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `commerce.fulfillment` **Fulfillment requests** — Prepare authorized instructions for Logistics without interpreting partial payment as complete settlement. Primary: Review handoff. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `commerce.exceptions` **Commercial exceptions** — Inspect cancellation, unavailable-source and price-change exceptions while preserving prior agreements. Primary: Inspect exception. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `commerce.policies` **Policy questions** — Document unanswered fee, deposit and validity decisions without inventing defaults. Primary: Record owner question. Surface: Web only. Capability: Proposed / not implemented.

### Main journeys

- **Order · Payment · Fulfillment**: Prepare trusted quote → Preserve agreed snapshot → Verify collection evidence → Check approved procurement conditions → Accept receipt evidence → Review Inventory handoff → Authorize dispatch independently. Guard: Deposit ≠ fully paid; receipt ≠ inventory movement; delivered ≠ financially settled.
- **Relationship continuity**: Create relational record → Select parent contact → Assign follow-up → Explicit cross-domain reference → Order recipient stays Commerce. Guard: No automatic identity merge by phone. Login/verification remains identity-owned.

### Dependency contracts

Related owners: catalogue, inventory, purchasing, finance, logistics, crm. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Order / quote / Customer reference / Payment / Fulfillment**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Order reference / Recipient name / Recipient phone / Recipient address** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R01 SAP Fiori** — Use a common scope/header grammar but a specific workbench for each job. Preserve list context when opening a record. Limitation: A shared floorplan is not a reason to collapse independent domains or reproduce a dense ERP shell on phones.
- **R04 Shopify Polaris** — Readable resource indexes and contextual action bars. Merchant screens remain explicitly unvalidated concepts. Limitation: Merchant workflows and underlying policies cannot be imported into ZAYROVI; framework adoption is not required.
- **R05 Stripe** — Side-by-side evidence matching and explicit confirmed/decided/executed distinctions; no invented refund or deposit percentage. Limitation: Stripe's settlement model, fees, ledger and currencies are not ZAYROVI business rules.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS03 — Finance / المالية

**Purpose:** Evidence before settlement.

**Responsibility:** Collection, financial movements, review and reconciliation

**Users:** Finance reviewer, Finance reader. These are functional design personas, not approved production roles.

**Boundary:** Illustrative TND values only: agreement 100, confirmed paid 30, remaining 70. Refund decision is not executed cash; account FK review stays open.

**Inspected starting point:** `src/finance/routes.ts`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `finance.overview` **Financial review desk** — Surface unreviewed evidence and reconciliation exceptions rather than a decorative revenue total. Primary: Inspect movement. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `finance.transactions` **Transaction register** — Find confirmed movements with immutable provenance and a consistent currency scope. Primary: Inspect transaction. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `finance.detail` **Movement evidence** — Inspect movement references, review context and linked Commerce agreement without rewriting order terms. Primary: Review evidence. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `finance.proofs` **Payment evidence queue** — Compare submitted proof and an expected agreement before a permitted confirmation. Primary: Review proof. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `finance.collection` **Collection review form** — Demonstrate evidence capture without contacting a gateway or posting a payment. Primary: Stage review. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `finance.reconciliation` **Reconciliation workspace** — Compare statement and internal movement examples; matching is separate from cash creation. Primary: Preview match. Surface: Web only. Capability: Proposed / not implemented.
- `finance.refunds` **Refund review** — Distinguish request, decision and executed movement; never label a decision as money returned. Primary: Review refund evidence. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `finance.balances` **Remaining balances** — Read outstanding amounts by currency without automatically allocating or converting them. Primary: Open agreement. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `finance.closing` **Period review** — Review completeness and unresolved items without introducing an unapproved chart of accounts. Primary: Record review note. Surface: Web only. Capability: Proposed / not implemented.
- `finance.reports` **Financial reports** — Show sourced per-currency summaries and explicit exclusions; no invented accounting policy. Primary: Inspect report scope. Surface: Web only. Capability: Requires verification — projection or configuration scope.
- `finance.schema-review` **Account relationship review** — Keep order_refunds.account_id and migration prerequisites visible to the reviewer. Primary: Open decision record. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.

### Main journeys

- **Order · Payment · Fulfillment**: Prepare trusted quote → Preserve agreed snapshot → Verify collection evidence → Check approved procurement conditions → Accept receipt evidence → Review Inventory handoff → Authorize dispatch independently. Guard: Deposit ≠ fully paid; receipt ≠ inventory movement; delivered ≠ financially settled.
- **Merchant strategic review**: Record concept only → Review tenant/access questions → Resolve financial ownership → Owner sign-off required. Guard: No merchant operating model, fees, commissions or payouts are approved by this prototype.
- **Advertising hypothesis review**: Draft concept brief → Reference CMS asset → Review measurement hypothesis → Stop at missing spend/consent authority. Guard: No campaign launches, billing, targeting policy or provider integrations are connected.

### Dependency contracts

Related owners: commerce, purchasing, admin. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Movement / Agreement reference / Amount / currency / Review**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Movement reference / Order reference / Amount TND / Evidence reference** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R02 IBM Carbon** — Search/status filters, visible selected count and explicit inspect buttons. No bulk financial or governance changes in the prototype. Limitation: An attractive table does not implement filtering logic, authorization or accessible interaction by itself.
- **R05 Stripe** — Side-by-side evidence matching and explicit confirmed/decided/executed distinctions; no invented refund or deposit percentage. Limitation: Stripe's settlement model, fees, ledger and currencies are not ZAYROVI business rules.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS04 — Catalogue / الكتالوج

**Purpose:** Define once. Reference everywhere.

**Responsibility:** Canonical definitions, taxonomy, attributes, variants and media references

**Users:** Catalogue editor, Publication reviewer. These are functional design personas, not approved production roles.

**Boundary:** Definitions only: no owned stock, reservation, final price or quote authority. Write, approve and archive are independent permissions.

**Inspected starting point:** `src/catalogue/systemOperations.ts`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `catalogue.overview` **Definition studio** — Focus on incomplete product definitions and editorial readiness, not price or inventory. Primary: Create definition. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `catalogue.products` **Product library** — Browse definitions with media, SKU and completeness filters; switch to detailed record review. Primary: Create definition. Surface: Both — mobile task adaptation, not table shrink. Capability: Implemented in source — product list/read capability only.
- `catalogue.detail` **Product definition** — Inspect definition, variant identities, media references and consumers in one record. Primary: Edit definition. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `catalogue.create` **New definition** — Create a definition draft with stable identity and declared attributes only. Primary: Save draft. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `catalogue.variants` **Variant matrix** — Compare SKU, barcode and specification combinations without editing quantities or prices. Primary: Review variant. Surface: Web only. Capability: Partially implemented — redesigned collection proposed.
- `catalogue.media` **Media references** — Inspect public-safe references, primary selection and missing media without deleting private files. Primary: Add media reference. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `catalogue.taxonomy` **Taxonomy tree** — Explore category hierarchy and detect changes that affect mirrored consumer labels. Primary: Review category. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `catalogue.attributes` **Attribute dictionary** — Review declared attribute types, targets and allowed metadata edits without changing used types silently. Primary: Inspect attribute. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `catalogue.quality` **Definition approval** — Check completeness, reference validity and current revision before an independent approval action. Primary: Review approval. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `catalogue.archive` **Archive impact** — Preview dependent content and retained order snapshots before archival, not physical deletion. Primary: Review archive. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `catalogue.activity` **Definition history** — Trace edits, approvals, archival and mirror changes without losing stable identifiers. Primary: Inspect revision. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.

### Main journeys

- **Definition → content reference**: Find sourced observation → Submit evidence, not approval → Create definition draft → Independent definition approval → Review editorial publication. Guard: Neither source availability nor source price becomes stock or a quote.

### Dependency contracts

Related owners: commerce, inventory, cms, discovery. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Product / SKU / Completeness / Variants / Definition state**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Product name / Category reference / Brand reference / Definition description** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R02 IBM Carbon** — Search/status filters, visible selected count and explicit inspect buttons. No bulk financial or governance changes in the prototype. Limitation: An attractive table does not implement filtering logic, authorization or accessible interaction by itself.
- **R04 Shopify Polaris** — Readable resource indexes and contextual action bars. Merchant screens remain explicitly unvalidated concepts. Limitation: Merchant workflows and underlying policies cannot be imported into ZAYROVI; framework adoption is not required.
- **R11 Algolia** — Observation/source/freshness comparison and a visible query/filter context; no claim of connected search provider. Limitation: Search ranking confidence is not product identity approval, owned stock or a trusted commercial quote.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS05 — Inventory / المخزون

**Purpose:** Every quantity has a movement.

**Responsibility:** Owned quantities, reservations and inventory movements

**Users:** Stock operator, Stock reviewer. These are functional design personas, not approved production roles.

**Boundary:** External source availability is not owned stock. Receiving and adjustments need explicit audited operations; no silent quantity overwrite.

**Inspected starting point:** `src/inventory/routes.ts`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `inventory.overview` **Stock operations** — Find reservation pressure and pending movement evidence at a glance. Primary: Inspect SKU. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `inventory.records` **Stock by SKU** — Compare owned, reserved and available quantities without source-availability confusion. Primary: Inspect stock. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `inventory.detail` **SKU stock ledger** — Review stock position, reservations and chronological movement evidence. Primary: Inspect movement. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `inventory.reservations` **Reservation queue** — Trace authorized order-linked reservations and their expiry or release state. Primary: Review reservation. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `inventory.movements` **Movement journal** — Inspect inbound, outbound and corrective movement provenance. Primary: Inspect movement. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `inventory.receiving` **Inbound handoff** — Read accepted Purchasing receipt evidence before Inventory posting design review. Primary: Review receipt. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `inventory.count` **Stock count** — Enter a counted quantity with location and explanation; no automatic adjustment is implied. Primary: Stage count. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `inventory.variance` **Count variance review** — Compare expected and counted quantities before an independently authorized correction. Primary: Review variance. Surface: Web only. Capability: Proposed / not implemented.
- `inventory.locations` **Location directory** — Navigate proposed stock locations and flagged configuration questions. Primary: Inspect location. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `inventory.reports` **Availability & aging** — Inspect illustrative pressure/aging summaries with definition and freshness labels. Primary: Inspect metric. Surface: Web only. Capability: Requires verification — projection or configuration scope.
- `inventory.settings` **Inventory controls** — Review reservation and count policy questions without inventing stock rules. Primary: Record policy question. Surface: Web only. Capability: Requires verification — projection or configuration scope.

### Main journeys

- **Order · Payment · Fulfillment**: Prepare trusted quote → Preserve agreed snapshot → Verify collection evidence → Check approved procurement conditions → Accept receipt evidence → Review Inventory handoff → Authorize dispatch independently. Guard: Deposit ≠ fully paid; receipt ≠ inventory movement; delivered ≠ financially settled.
- **Mobile task → Web handoff**: Choose simulated identity → Discover explicit memberships → Open assigned notification → Recheck action permission → Complex review remains Web. Guard: Mobile sign-in is not a permission grant. Offline effects are not silently queued.

### Dependency contracts

Related owners: catalogue, purchasing, commerce, logistics. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **SKU / Owned / Reserved / Available**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **SKU reference / Location / Quantity units / Movement reason** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R01 SAP Fiori** — Use a common scope/header grammar but a specific workbench for each job. Preserve list context when opening a record. Limitation: A shared floorplan is not a reason to collapse independent domains or reproduce a dense ERP shell on phones.
- **R02 IBM Carbon** — Search/status filters, visible selected count and explicit inspect buttons. No bulk financial or governance changes in the prototype. Limitation: An attractive table does not implement filtering logic, authorization or accessible interaction by itself.
- **R09 Material Design 3** — Four labeled mobile destinations; task actions stay in content/bottom review region, not in navigation. Limitation: A shared HTML demonstration is not a native Android component implementation or TalkBack certification.
- **R13 SAP Receive Products** — Mobile SKU-entry simulation with no camera permission and no automatic stock posting; explicit variance review stays mandatory in the concept. Limitation: This is older versioned guidance, not a current SAP product audit. Trusted auto-posting would be an unapproved ZAYROVI business rule.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS06 — Purchasing / المشتريات

**Purpose:** From authorized need to verified receipt.

**Responsibility:** Suppliers, purchase orders and controlled goods receipts

**Users:** Purchasing operator, Receiving reviewer. These are functional design personas, not approved production roles.

**Boundary:** Procurement follows approved conditions, not an inferred deposit percentage. Receipt acceptance and Inventory movements are related but distinct.

**Inspected starting point:** `src/purchasing/routes.ts`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `purchasing.overview` **Purchasing desk** — Prioritize approved needs, supplier responses and receipt exceptions. Primary: Review need. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `purchasing.needs` **Procurement needs** — Read Commerce-approved requirements with evidence and unresolved-condition blockers. Primary: Inspect need. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `purchasing.suppliers` **Supplier directory** — Find supplier references and contact context without merging them into CRM identities. Primary: Inspect supplier. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `purchasing.detail` **Purchase order workspace** — Read ordered lines, approved terms and expected receipt references. Primary: Review purchase order. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `purchasing.create` **Draft purchase order** — Prepare supplier and SKU requirements while leaving commercial terms explicitly subject to review. Primary: Save draft. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `purchasing.review` **Purchase authorization** — Check current need, supplier and policy evidence before a simulated authorized decision. Primary: Review authorization. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `purchasing.receipts` **Receiving worklist** — Find expected and partial receipts with quantity variance indicators. Primary: Open receipt. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `purchasing.receipt` **Receive goods** — Enter accepted quantities against a purchase reference, with explicit variance handling. Primary: Stage receipt. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `purchasing.variance` **Receipt variance** — Review shortages, excess or damage before Inventory handoff. Primary: Review variance. Surface: Web only. Capability: Proposed / not implemented.
- `purchasing.handoffs` **Inventory handoffs** — Inspect receipt-to-stock posting acknowledgement and failure states. Primary: Inspect handoff. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `purchasing.reports` **Supplier & receipt analysis** — Review illustrative lead times and exception trends without supplier scoring policy assumptions. Primary: Inspect definition. Surface: Web only. Capability: Requires verification — projection or configuration scope.

### Main journeys

- **Order · Payment · Fulfillment**: Prepare trusted quote → Preserve agreed snapshot → Verify collection evidence → Check approved procurement conditions → Accept receipt evidence → Review Inventory handoff → Authorize dispatch independently. Guard: Deposit ≠ fully paid; receipt ≠ inventory movement; delivered ≠ financially settled.

### Dependency contracts

Related owners: catalogue, inventory, commerce, finance, logistics. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Purchase / supplier / Source need / Expected / State**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Supplier reference / Purchase reference / Product / SKU reference / Requested quantity** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R01 SAP Fiori** — Use a common scope/header grammar but a specific workbench for each job. Preserve list context when opening a record. Limitation: A shared floorplan is not a reason to collapse independent domains or reproduce a dense ERP shell on phones.
- **R13 SAP Receive Products** — Mobile SKU-entry simulation with no camera permission and no automatic stock posting; explicit variance review stays mandatory in the concept. Limitation: This is older versioned guidance, not a current SAP product audit. Trusted auto-posting would be an unapproved ZAYROVI business rule.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS07 — Logistics / اللوجستيك

**Purpose:** Fulfillment is its own journey.

**Responsibility:** Fulfillment operations, shipment instructions and tracking

**Users:** Fulfillment operator, Logistics supervisor. These are functional design personas, not approved production roles.

**Boundary:** Delivery state does not prove payment. No fee, refund or procurement policy is inferred from shipment tracking.

**Inspected starting point:** `src/shipping/dhlRoutes.ts`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `logistics.overview` **Fulfillment control** — Review fulfillment milestones and exceptions separately from money collection. Primary: Open fulfillment. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `logistics.records` **Fulfillment queue** — Inspect ready, picking and packing work with explicit Commerce instructions. Primary: Inspect task. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `logistics.detail` **Shipment workspace** — Read parcel, tracking and instruction evidence without changing an order agreement. Primary: Review handling. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `logistics.pick` **Pick & pack checklist** — Demonstrate SKU verification and packing evidence with a manual fallback to scanning. Primary: Stage check. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `logistics.dispatch` **Dispatch review** — Check package evidence and authorized instructions before recording a simulated handoff. Primary: Review dispatch. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `logistics.tracking` **Tracking timeline** — Trace provider-sourced events and expose delayed/unknown observations clearly. Primary: Inspect event. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `logistics.exceptions` **Delivery exceptions** — Route address, missed-delivery and carrier incidents to responsible teams. Primary: Inspect exception. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `logistics.address` **Address clarification** — Propose an order-recipient clarification for Commerce approval, not an identity edit. Primary: Prepare clarification. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `logistics.returns` **Return coordination** — Separate physical return handling from Finance refund decision/execution. Primary: Review return. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `logistics.reports` **Delivery performance** — Inspect synthetic transit and exception summaries with carrier freshness context. Primary: Inspect measure. Surface: Web only. Capability: Requires verification — projection or configuration scope.
- `logistics.settings` **Carrier configuration review** — Review integration responsibility and credential-handling design, never display secrets. Primary: Record question. Surface: Web only. Capability: Requires verification — projection or configuration scope.

### Main journeys

- **Order · Payment · Fulfillment**: Prepare trusted quote → Preserve agreed snapshot → Verify collection evidence → Check approved procurement conditions → Accept receipt evidence → Review Inventory handoff → Authorize dispatch independently. Guard: Deposit ≠ fully paid; receipt ≠ inventory movement; delivered ≠ financially settled.

### Dependency contracts

Related owners: commerce, inventory, purchasing, crm. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Shipment / fulfillment / Destination / Milestone / Exception**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Fulfillment reference / Order reference / Carrier reference / Handling note** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R03 AWS Cloudscape** — Use evidence drawers for inspection, full pages for complex edits, and dedicated mobile task screens. Limitation: A permanent extra panel can overwhelm a simple task and compact screens.
- **R09 Material Design 3** — Four labeled mobile destinations; task actions stay in content/bottom review region, not in navigation. Limitation: A shared HTML demonstration is not a native Android component implementation or TalkBack certification.
- **R13 SAP Receive Products** — Mobile SKU-entry simulation with no camera permission and no automatic stock posting; explicit variance review stays mandatory in the concept. Limitation: This is older versioned guidance, not a current SAP product audit. Trusted auto-posting would be an unapproved ZAYROVI business rule.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS08 — CRM / العلاقات

**Purpose:** Context, continuity, and the next action.

**Responsibility:** Relationships, contacts, activities, notes and follow-ups

**Users:** Relationship operator, CRM reviewer. These are functional design personas, not approved production roles.

**Boundary:** Explicit reference links only. Phone equality never merges identity; CRM does not edit login verification or order recipients and does not expose finance here.

**Inspected starting point:** `src/crm/systemOperations.ts`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `crm.overview` **Relationship desk** — Make overdue follow-ups and relationship context visible without financial leakage. Primary: Create relationship. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `crm.records` **Relationships** — Find people and organizations through explicit records, not implicit phone identity. Primary: Create relationship. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `crm.detail` **Relationship workspace** — Combine contacts, activities, notes and next action around a relational record. Primary: Add follow-up. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `crm.create` **New relationship** — Create a CRM-owned record; explicit account links remain separate decisions. Primary: Save relationship. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `crm.contacts` **Contact directory** — Manage relational contacts while preserving their selected parent relationship. Primary: Inspect contact. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `crm.tasks` **Tasks & follow-ups** — Review due and waiting tasks with valid transitions and current owner context. Primary: Create follow-up. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `crm.activity` **Activity timeline** — Read chronological calls, meetings and status events without attached order balances. Primary: Log activity. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `crm.notes` **Relationship notes** — Prepare a note with pinning and audit context; no cross-domain identity edits. Primary: Save note. Surface: Web only. Capability: Partially implemented — redesigned collection proposed.
- `crm.links` **Explicit reference links** — Inspect account, supplier or commercial identifiers with their authority labels. Primary: Review link. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `crm.contact-edit` **Contact editor** — Edit only this relationship contact and prevent incompatible cross-party binding. Primary: Save contact. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `crm.settings` **Follow-up preferences** — Review personal reminder preferences without promising external notification delivery. Primary: Save preference. Surface: Web only. Capability: Requires verification — projection or configuration scope.

### Main journeys

- **Relationship continuity**: Create relational record → Select parent contact → Assign follow-up → Explicit cross-domain reference → Order recipient stays Commerce. Guard: No automatic identity merge by phone. Login/verification remains identity-owned.

### Dependency contracts

Related owners: commerce, admin, purchasing. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Relationship / Next action / Owner / Relationship state**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Relationship name / Kind / Owner reference / Relationship note** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R06 Salesforce Lightning** — Relationship workspace with explicit links, contacts, notes and follow-ups; chronological access audit in Admin. Limitation: A sales path is not a universal state machine; CRM must not absorb identity or financial authority.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS09 — Discovery / الاستكشاف

**Purpose:** Evidence, not a promise.

**Responsibility:** Source observations and non-binding discovery suggestions

**Users:** Source analyst, Catalogue reviewer. These are functional design personas, not approved production roles.

**Boundary:** Source price is not a trusted quote; external availability is not owned stock. Promotion into Catalogue requires independent approval.

**Inspected starting point:** `src/zsourcing/routes.ts`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `discovery.overview` **Discovery lab** — Explore source evidence with uncertainty and freshness rather than binding prices. Primary: Start research. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `discovery.search` **Source search** — Demonstrate searchable observations and explicit source/category filters without a live provider. Primary: Search demo evidence. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `discovery.detail` **Observation evidence** — Inspect source URL, captured metadata and confidence caveats. Primary: Compare observation. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `discovery.compare` **Candidate comparison** — Compare observed options without selecting a final commercial quote automatically. Primary: Prepare shortlist. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `discovery.shortlist` **Research shortlist** — Organize evidence for Catalogue or Commerce review without publishing products. Primary: Add research note. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `discovery.catalogue-handoff` **Definition proposal** — Review a proposed definition handoff with duplicate-identity checks assigned to Catalogue. Primary: Review handoff. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `discovery.quote-handoff` **Commercial request** — Prepare a source-backed commercial inquiry, leaving trusted quote creation in Commerce. Primary: Prepare inquiry. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `discovery.quality` **Source quality review** — Inspect stale, incomplete and inconsistent evidence instead of silently repairing it. Primary: Inspect evidence. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `discovery.runs` **Research run history** — Explain demo query parameters and results provenance for reproducibility. Primary: Inspect run. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `discovery.reports` **Discovery insights** — Show illustrative coverage trends and gaps without claiming AI accuracy. Primary: Inspect methodology. Surface: Web only. Capability: Requires verification — projection or configuration scope.
- `discovery.settings` **Source policy questions** — Review source rights, retention and provider-budget questions before integration. Primary: Record question. Surface: Web only. Capability: Requires verification — projection or configuration scope.

### Main journeys

- **Definition → content reference**: Find sourced observation → Submit evidence, not approval → Create definition draft → Independent definition approval → Review editorial publication. Guard: Neither source availability nor source price becomes stock or a quote.

### Dependency contracts

Related owners: catalogue, commerce, aywebs-ops. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Observation / Source / Evidence age / Confidence**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Search phrase / Source reference / Observed URL / Analyst note** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R11 Algolia** — Observation/source/freshness comparison and a visible query/filter context; no claim of connected search provider. Limitation: Search ranking confidence is not product identity approval, owned stock or a trusted commercial quote.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS10 — AYWEBS Ops / عمليات AYWEBS

**Purpose:** Execute instructions. Surface exceptions.

**Responsibility:** External shopping execution, source captures and operational exceptions

**Users:** External operations agent, AYWEBS supervisor. These are functional design personas, not approved production roles.

**Boundary:** Operate only authorized instructions. Capture/source price changes cannot silently replace the agreed order snapshot or imply funds settlement.

**Inspected starting point:** `client/src/admin/AyWebsPurchaseQueuePage.tsx`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `aywebs-ops.overview` **Execution desk** — Prioritize authorized external-shopping instructions and unresolved source exceptions. Primary: Inspect instruction. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `aywebs-ops.queue` **Purchase execution queue** — View ready, blocked and awaiting-evidence executions without claiming purchase success. Primary: Open task. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `aywebs-ops.detail` **Execution workspace** — Compare approved instructions with current source variant/price evidence. Primary: Review execution. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `aywebs-ops.capture` **Capture inspection** — Inspect extracted source content alongside an authorized instruction and mark mismatches. Primary: Flag mismatch. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `aywebs-ops.checklist` **Execution checklist** — Stage a documented external action with explicit result and evidence requirements. Primary: Stage evidence. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `aywebs-ops.exceptions` **Operational exceptions** — Escalate unavailable, changed-price and ambiguous-result observations without a duplicate external purchase. Primary: Inspect exception. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `aywebs-ops.proof` **Receipt evidence** — Attach a demonstration receipt reference for later Finance/Commerce verification, not payment confirmation. Primary: Stage evidence. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `aywebs-ops.handoff` **Fulfillment handoff** — Review execution evidence before Logistics consumes the instruction result. Primary: Review handoff. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `aywebs-ops.health` **Capture health** — Read synthetic parser freshness and failure summaries without exposing credentials. Primary: Inspect capture. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `aywebs-ops.history` **Execution history** — Distinguish attempted, observed and reconciled execution events. Primary: Inspect event. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `aywebs-ops.settings` **Execution safeguards** — Document unknown retry/authorization policies before any automatic external effect. Primary: Record safeguard question. Surface: Web only. Capability: Requires verification — projection or configuration scope.

### Main journeys


### Dependency contracts

Related owners: commerce, finance, discovery, purchasing, logistics. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Execution item / Instruction reference / Capture health / State**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Instruction reference / Source URL / Selected variant / Execution note** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R03 AWS Cloudscape** — Use evidence drawers for inspection, full pages for complex edits, and dedicated mobile task screens. Limitation: A permanent extra panel can overwhelm a simple task and compact screens.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS11 — CMS / المحتوى

**Purpose:** Draft with intent. Publish with authority.

**Responsibility:** Editorial content, product references and public media lifecycle

**Users:** Editorial operator, Publisher. These are functional design personas, not approved production roles.

**Boundary:** CMS references products, never owns price or stock. Existing News/Reel, Story expiry and Hero draft/public contracts remain distinct.

**Inspected starting point:** `src/cms/reels.ts`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `cms.overview` **Editorial studio** — Review content by surface with explicit public versus draft visibility. Primary: Create editorial draft. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `cms.news` **News library** — Search and review News drafts, scheduled entries and archived content. Primary: Create News draft. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `cms.editor` **Editorial editor** — Prepare text and references with a preview/review distinction and current revision. Primary: Save editorial draft. Surface: Web only. Capability: Proposed / not implemented.
- `cms.reels` **Reels studio** — Inspect Reel metadata and public-safe references while keeping views/likes read-only. Primary: Create Reel draft. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `cms.stories` **Stories storyboard** — Propose a future story editor while retaining the legacy expiry and editorial JSON contract. Primary: Review storyboard. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `cms.hero` **Hero publication set** — Compare draft and published cards; whole-set publication and async palette work remain a technical gate. Primary: Review draft set. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `cms.media` **Media library** — Inspect reference ownership, missing/private classification and file availability; no destructive cleanup. Primary: Review media reference. Surface: Both — mobile task adaptation, not table shrink. Capability: Existing / redesign needed — legacy scope only.
- `cms.calendar` **Publication calendar** — Review time windows without conflating a chosen time with an accepted schedule. Primary: Review schedule. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `cms.review` **Publication review** — Check content, media, links, dates and independent publish permission before mock confirmation. Primary: Review publication. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `cms.archive` **Archive & expiry** — Review each surface lifecycle explicitly; Story EXPIRED is not silently renamed ARCHIVED. Primary: Inspect lifecycle. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `cms.settings` **Editorial governance** — Review publisher, localization and template questions without changing production policy. Primary: Record decision question. Surface: Web only. Capability: Requires verification — projection or configuration scope.

### Main journeys

- **Definition → content reference**: Find sourced observation → Submit evidence, not approval → Create definition draft → Independent definition approval → Review editorial publication. Guard: Neither source availability nor source price becomes stock or a quote.
- **Advertising hypothesis review**: Draft concept brief → Reference CMS asset → Review measurement hypothesis → Stop at missing spend/consent authority. Guard: No campaign launches, billing, targeting policy or provider integrations are connected.

### Dependency contracts

Related owners: catalogue, commerce, platform. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Content / Surface / Editorial state / Schedule**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Editorial title / Surface / Media reference / Publication date** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R07 Sanity** — Separate save, preview, review and schedule actions. Existing Story expiry and Hero whole-draft-set semantics stay visible. Limitation: Content Releases is described as a paid feature; its grouped-document model does not automatically match legacy ZAYROVI Hero or Story lifecycles.
- **R14 Google Ads** — Concept-only brief, creative reference and hypothesis comparison. Live launch is unavailable pending strategic approval. Limitation: Advertising accounts, budget splitting, success metrics and consent policies are not established for ZAYROVI.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS12 — Merchant Ops / عمليات التجار

**Purpose:** A reserved boundary, made reviewable.

**Responsibility:** Future merchant operations boundary — scope not approved

**Users:** Owner reviewer, Future merchant operator. These are functional design personas, not approved production roles.

**Boundary:** Concept only. No merchant onboarding, commission, payout, tenancy or approval policy is assumed to exist or be approved.

**Inspected starting point:** `shared/independentSystems.ts`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `merchant-ops.overview` **Merchant scope review** — Explore a future merchant boundary without inventing a working merchant service. Primary: Inspect scope question. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `merchant-ops.records` **Merchant concepts** — Organize hypothetical merchant records clearly marked as design-only evidence. Primary: Inspect concept. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `merchant-ops.detail` **Merchant concept profile** — Review identity, responsibility and relationship questions before any implementation. Primary: Add review note. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `merchant-ops.intake` **Intake concept** — Capture an owner-review proposal, not a real merchant application or approval. Primary: Save concept note. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `merchant-ops.catalogue` **Contribution review concept** — Evaluate product contribution boundaries without granting Catalogue publication rights. Primary: Review option. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `merchant-ops.orders` **Merchant order visibility concept** — Evaluate possible scoped order visibility while leaving access rules undecided. Primary: Inspect option. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `merchant-ops.issues` **Merchant support concept** — Explore issue-routing responsibilities without creating merchant entitlements. Primary: Review issue model. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `merchant-ops.settlement` **Settlement boundary review** — Show an unresolved Finance relationship, not a payout ledger or commission formula. Primary: Record question. Surface: Web only. Capability: Proposed future boundary — owner verification required.
- `merchant-ops.reports` **Merchant reporting concept** — Explore necessary measures with unknown data definitions explicitly identified. Primary: Review measure proposal. Surface: Web only. Capability: Proposed future boundary — owner verification required.
- `merchant-ops.access` **Merchant access options** — Compare entitlement options without assuming multitenancy or auto memberships. Primary: Record access question. Surface: Web only. Capability: Proposed future boundary — owner verification required.
- `merchant-ops.settings` **Owner decision checklist** — Collect strategic merchant questions for explicit owner approval. Primary: Record owner question. Surface: Web only. Capability: Proposed future boundary — owner verification required.

### Main journeys

- **Merchant strategic review**: Record concept only → Review tenant/access questions → Resolve financial ownership → Owner sign-off required. Guard: No merchant operating model, fees, commissions or payouts are approved by this prototype.

### Dependency contracts

Related owners: commerce, catalogue, finance, admin. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Concept item / Owner question / Evidence / Review state**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Concept reference / Business owner / Evidence reference / Open question** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R04 Shopify Polaris** — Readable resource indexes and contextual action bars. Merchant screens remain explicitly unvalidated concepts. Limitation: Merchant workflows and underlying policies cannot be imported into ZAYROVI; framework adoption is not required.
- **R05 Stripe** — Side-by-side evidence matching and explicit confirmed/decided/executed distinctions; no invented refund or deposit percentage. Limitation: Stripe's settlement model, fees, ledger and currencies are not ZAYROVI business rules.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS13 — Ads Ops / عمليات الإعلانات

**Purpose:** Separate creative intent from spending authority.

**Responsibility:** Future advertising operations boundary — no live ads integration

**Users:** Owner reviewer, Future campaign reviewer. These are functional design personas, not approved production roles.

**Boundary:** Concept only. Budgets, billing, ad accounts, audience consent and publishing authority are unapproved; no API, spend or campaign launch is connected.

**Inspected starting point:** `shared/independentSystems.ts`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `ads-ops.overview` **Advertising scope review** — Review possible campaign operations while exposing the unapproved boundary. Primary: Inspect scope. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `ads-ops.campaigns` **Campaign concepts** — Browse hypothetical campaign briefs without implying ads accounts or delivery capability. Primary: Inspect concept. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `ads-ops.detail` **Campaign concept workspace** — Separate proposed creative, audience and measurement responsibilities. Primary: Review brief. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `ads-ops.brief` **Campaign brief concept** — Prepare a design-only brief; no budget amount or bid is inferred. Primary: Save concept brief. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `ads-ops.creative` **Creative review concept** — Review referenced CMS assets without taking ownership of editorial publication. Primary: Review creative option. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `ads-ops.audience` **Consent & audience questions** — Explore least-data design without defining legal consent or targeting policy. Primary: Record consent question. Surface: Web only. Capability: Proposed future boundary — owner verification required.
- `ads-ops.experiments` **Experiment comparison concept** — Compare an illustrative baseline and variation without fabricated performance claims. Primary: Review hypothesis. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `ads-ops.review` **Launch governance concept** — Expose missing authority, account, finance and privacy decisions; live launch is unavailable. Primary: Record blocker. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `ads-ops.reports` **Measurement concept** — Show illustrative measures as unvalidated definitions, not campaign results. Primary: Inspect measure. Surface: Web only. Capability: Proposed future boundary — owner verification required.
- `ads-ops.history` **Change review concept** — Explore an audit trail for proposed ad changes, not a connected provider history. Primary: Inspect proposal. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed future boundary — owner verification required.
- `ads-ops.settings` **Advertising decision checklist** — Record owner-reserved budget, billing, scope and integration choices. Primary: Record owner question. Surface: Web only. Capability: Proposed future boundary — owner verification required.

### Main journeys

- **Advertising hypothesis review**: Draft concept brief → Reference CMS asset → Review measurement hypothesis → Stop at missing spend/consent authority. Guard: No campaign launches, billing, targeting policy or provider integrations are connected.

### Dependency contracts

Related owners: cms, finance, intelligence, admin. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Concept campaign / Objective question / Asset owner / Review state**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Concept name / Proposed objective / Asset reference / Owner question** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R07 Sanity** — Separate save, preview, review and schedule actions. Existing Story expiry and Hero whole-draft-set semantics stay visible. Limitation: Content Releases is described as a paid feature; its grouped-document model does not automatically match legacy ZAYROVI Hero or Story lifecycles.
- **R14 Google Ads** — Concept-only brief, creative reference and hypothesis comparison. Live launch is unavailable pending strategic approval. Limitation: Advertising accounts, budget splitting, success metrics and consent policies are not established for ZAYROVI.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS14 — Intelligence / التحليل

**Purpose:** Explain the number before the conclusion.

**Responsibility:** Authorized analytical projections and decision support

**Users:** Analyst, Management reader. These are functional design personas, not approved production roles.

**Boundary:** Projections are not transactional truth. Every metric needs a definition, freshness, scope and currency; never overwrite domain facts from a chart.

**Inspected starting point:** `src/analytics`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `intelligence.overview` **Analysis workspace** — Read cross-domain trends only with source and freshness context. Primary: Inspect analysis. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `intelligence.reports` **Analysis library** — Find analytical views by definition and authorized source scope. Primary: Inspect report. Surface: Web only. Capability: Requires verification — projection or configuration scope.
- `intelligence.detail` **Metric detail** — Explain a measure, its cohort, excluded data and source timestamps. Primary: Review definition. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `intelligence.explore` **Exploration canvas** — Compare synthetic cohorts while preserving scope and selection context. Primary: Compare cohorts. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `intelligence.funnel` **Journey analysis** — Analyze separate commercial, payment and fulfillment milestones without inventing causal claims. Primary: Inspect milestone. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `intelligence.quality` **Data quality review** — Expose missing or stale observations rather than fill gaps with estimated facts. Primary: Inspect gap. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `intelligence.lineage` **Data lineage** — Trace a projection to its source owner and read contract. Primary: Trace source. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `intelligence.annotations` **Analyst annotations** — Attach an interpretive note with an explicit evidence reference and uncertainty. Primary: Save analysis note. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `intelligence.schedules` **Report delivery proposal** — Explore authorized report delivery without promising a working notification job. Primary: Review schedule proposal. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `intelligence.access` **Analytical access scope** — Explain restricted measures and masked financial projections by profile. Primary: Review source scope. Surface: Web only. Capability: Proposed / not implemented.
- `intelligence.settings` **Metric governance** — Review definitions and report-retention questions without granting access through an analysis view. Primary: Record definition question. Surface: Web only. Capability: Requires verification — projection or configuration scope.

### Main journeys

- **Advertising hypothesis review**: Draft concept brief → Reference CMS asset → Review measurement hypothesis → Stop at missing spend/consent authority. Guard: No campaign launches, billing, targeting policy or provider integrations are connected.

### Dependency contracts

Related owners: control, commerce, finance, inventory, discovery. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Analysis / Source domains / Freshness / Definition**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Analysis name / Metric definition / Source domain / Observation note** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R11 Algolia** — Observation/source/freshness comparison and a visible query/filter context; no claim of connected search provider. Limitation: Search ranking confidence is not product identity approval, owned stock or a trusted commercial quote.
- **R12 Datadog** — Timeline, exact runtime identity and recovery evidence in Platform; no destructive operational button on a summary dashboard. Limitation: Only the available public documentation/search excerpt was reviewed; no claim of inspecting a real Datadog account or full current incident UI.
- **R14 Google Ads** — Concept-only brief, creative reference and hypothesis comparison. Live launch is unavailable pending strategic approval. Limitation: Advertising accounts, budget splitting, success metrics and consent policies are not established for ZAYROVI.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS15 — Admin / الإدارة

**Purpose:** One identity. Explicit authority.

**Responsibility:** Dedicated identity, membership, session and access governance proposal — owner review required

**Users:** Identity administrator, Access reviewer, Read-only auditor. These are functional design personas, not approved production roles.

**Boundary:** Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.

**Inspected starting point:** `src/independent-systems/governance.ts`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `admin.overview` **Identity governance** — Review identity health, explicit memberships and outstanding access decisions, not commercial operations. Primary: Review access. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `admin.users` **Identity directory** — Search actual identity concepts and distinguish active account, memberships and sessions. Primary: Inspect identity. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `admin.detail` **Identity workspace** — Inspect one identity, current system memberships and scoped session history. Primary: Review membership. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `admin.user-edit` **Account profile proposal** — Propose administrative account metadata editing without mixing customer recipients or CRM contacts. Primary: Stage profile proposal. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `admin.memberships` **System memberships** — List explicit per-system memberships and versions; never preselect all capabilities. Primary: Prepare membership review. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `admin.membership-edit` **Membership change** — Choose user and system explicitly, review exact operation differences and revocation impact. Primary: Review membership change. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `admin.roles` **Roles & capability matrix** — Review per-operation grants as an illustrative model, not a production policy migration. Primary: Review role proposal. Surface: Web only. Capability: Proposed / not implemented.
- `admin.reviews` **Access review campaign** — Propose recertification with reviewer scope and explicit retain/revoke outcomes. Primary: Review access proposal. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `admin.revocation` **Revocation impact review** — Explain affected system sessions, current revision and reason before a simulated revocation. Primary: Review revocation. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `admin.sessions` **Session directory** — Inspect system, time, device context and revocation state without exposing tokens or secrets. Primary: Inspect session. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `admin.authentication` **Authentication & MFA** — Review shared sign-in assurance and proposed step-up design without displaying or replacing secrets. Primary: Review security question. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `admin.organization` **Organization proposal** — Explore organizational grouping without using it to implicitly inherit domain capabilities. Primary: Record structure question. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `admin.audit` **Access audit trail** — Inspect actor, scope, reason and result of access changes without commercial data leakage. Primary: Inspect audit event. Surface: Both — mobile task adaptation, not table shrink. Capability: Partially implemented — redesigned collection proposed.
- `admin.policies` **Identity policy questions** — Present MFA, delegation, retention and emergency-access options for explicit owner decision. Primary: Record owner question. Surface: Web only. Capability: Proposed / not implemented.
- `admin.mobile-access` **Mobile access relationship** — Explain one identity/multiple interfaces with independent server-side system authorization. Primary: Explore mobile proposal. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `admin.notifications` **Governance notifications** — Review access-change and revoked-session notices with delivery/acknowledgement distinction. Primary: Inspect notice. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `admin.settings` **Admin review checklist** — Collect strategic sign-offs and keep the mockup separate from permission to implement. Primary: Record review decision. Surface: Web only. Capability: Requires verification — projection or configuration scope.

### Main journeys

- **Relationship continuity**: Create relational record → Select parent contact → Assign follow-up → Explicit cross-domain reference → Order recipient stays Commerce. Guard: No automatic identity merge by phone. Login/verification remains identity-owned.
- **Grant → review → revoke**: Select identity explicitly → Scope user/system/operations → Review session impact → Inspect simulated receipt → Verify affected session state. Guard: Prototype roles are examples, not approved grant policy. No implicit all-system role.
- **Contain → restore separately → reconcile**: Identify exact runtime and incident → Contain sensitive effects → Inspect consistent DB + files evidence → Restore to NEW isolated destination → Reconcile newer commands and delivery. Guard: Never overwrite a newer live DB with an older backup.
- **Mobile task → Web handoff**: Choose simulated identity → Discover explicit memberships → Open assigned notification → Recheck action permission → Complex review remains Web. Guard: Mobile sign-in is not a permission grant. Offline effects are not silently queued.
- **Merchant strategic review**: Record concept only → Review tenant/access questions → Resolve financial ownership → Owner sign-off required. Guard: No merchant operating model, fees, commissions or payouts are approved by this prototype.

### Dependency contracts

Related owners: platform, control, commerce, crm. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Identity / access item / System scope / Privileges / State**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Identity reference / System scope / Operation capability / Change reason** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R02 IBM Carbon** — Search/status filters, visible selected count and explicit inspect buttons. No bulk financial or governance changes in the prototype. Limitation: An attractive table does not implement filtering logic, authorization or accessible interaction by itself.
- **R03 AWS Cloudscape** — Use evidence drawers for inspection, full pages for complex edits, and dedicated mobile task screens. Limitation: A permanent extra panel can overwhelm a simple task and compact screens.
- **R06 Salesforce Lightning** — Relationship workspace with explicit links, contacts, notes and follow-ups; chronological access audit in Admin. Limitation: A sales path is not a universal state machine; CRM must not absorb identity or financial authority.
- **R08 Apple Human Interface Guidelines** — Home, Systems, Inbox and Account remain stable; unavailable content explains access status rather than unpredictably removing a tab. Limitation: Apple visual materials are not a reason to sacrifice contrast or impose iOS-only behavior on Android.
- **R10 Microsoft Entra** — Membership difference preview, affected-session impact, reason and audit. Periodic review campaigns are owner-review proposals only. Limitation: Entra roles, licensing, automation and recommended removal rules are not imported into ZAYROVI policy.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.


## IS16 — Platform / المنصّة

**Purpose:** Recover with evidence. Operate with restraint.

**Responsibility:** Technical health, runtime evidence, recovery and operational configuration

**Users:** Platform operator, Incident reviewer. These are functional design personas, not approved production roles.

**Boundary:** Technical access is not financial authority. Never restore old DB over newer transactions; stop sensitive effects, retain receipts and reconcile.

**Inspected starting point:** `src/server.ts`; see repository-inspection.json for exact source fingerprints and route evidence. Legacy source presence is not independent-system completeness.

### Navigation and modules

- `platform.overview` **Platform operations** — Separate readiness, recovery evidence and active incidents from business dashboards. Primary: Inspect runtime. Surface: Both — mobile task adaptation, not table shrink. Capability: Requires verification — projection or configuration scope.
- `platform.runtime` **Runtime identity** — Review exact build, configuration provenance and readiness without assuming GitHub equals deployed host. Primary: Inspect build evidence. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `platform.jobs` **Jobs & delivery** — Inspect attempted versus confirmed external delivery, retry state and reconciliation evidence. Primary: Inspect job. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `platform.incidents` **Incident board** — Coordinate containment and recovery tasks without running a destructive action from a card. Primary: Review incident. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `platform.incident` **Incident timeline** — Trace observations, operator decisions and pending remediation through time. Primary: Add investigation note. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `platform.backups` **Backup evidence** — Review backup consistency, files manifest and verification scope rather than a green backup timestamp alone. Primary: Inspect evidence. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `platform.restore` **Restore rehearsal** — Walk through isolated restore and newer-transaction reconciliation; live restore is unavailable. Primary: Review rehearsal plan. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `platform.integrations` **Integration health** — Show provider capability and freshness without revealing keys or making external calls. Primary: Inspect capability. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `platform.resources` **Capacity & disk** — Inspect synthetic resource measures and missing representative workload evidence. Primary: Inspect scope. Surface: Both — mobile task adaptation, not table shrink. Capability: Proposed / not implemented.
- `platform.flags` **Feature containment** — Review feature-off compatibility and current writers without implying data rollback. Primary: Review containment proposal. Surface: Web only. Capability: Proposed / not implemented.
- `platform.settings` **Operational safeguards** — Collect retention, recovery target and escalation decisions for owner review. Primary: Record operational question. Surface: Web only. Capability: Requires verification — projection or configuration scope.

### Main journeys

- **Grant → review → revoke**: Select identity explicitly → Scope user/system/operations → Review session impact → Inspect simulated receipt → Verify affected session state. Guard: Prototype roles are examples, not approved grant policy. No implicit all-system role.
- **Contain → restore separately → reconcile**: Identify exact runtime and incident → Contain sensitive effects → Inspect consistent DB + files evidence → Restore to NEW isolated destination → Reconcile newer commands and delivery. Guard: Never overwrite a newer live DB with an older backup.

### Dependency contracts

Related owners: admin, control, cms, intelligence. A target system checks its own explicit membership/operation permission; the source view offers no authority to mutate the target. Interface links are not transactional integration proof.

### Collection / object / change pattern

This system's collection columns are **Technical item / Runtime / scope / Last evidence / State**. The authored fixture includes 4 base examples, extended to 18 visibly synthetic rows for pagination. Object tabs retain the owner/reference context. Create/edit fields are **Runtime reference / Evidence reference / Affected scope / Operational reason** unless a screen specifies a narrower set. Required UX validation prevents empty input, negative amounts/quantities and short contextual reasons; it does not replace domain policy.

### States and device behavior

Nine selectable states: default, loading, empty, success, warning, error, restricted, unavailable and stale. Persona denial overrides the content rather than displaying protected tables. Domain writes require an editing persona; independent review requires a separate capability. All effects remain page-memory simulation. Desktop/laptop use a contextual sidebar; tablet/compact widths expose a screen menu; mobile-specific actions are in the separate mobile task study. Dense Web tables scroll within their own region rather than expanding the document.

### Research application

- **R03 AWS Cloudscape** — Use evidence drawers for inspection, full pages for complex edits, and dedicated mobile task screens. Limitation: A permanent extra panel can overwhelm a simple task and compact screens.
- **R10 Microsoft Entra** — Membership difference preview, affected-session impact, reason and audit. Periodic review campaigns are owner-review proposals only. Limitation: Entra roles, licensing, automation and recommended removal rules are not imported into ZAYROVI policy.
- **R12 Datadog** — Timeline, exact runtime identity and recovery evidence in Platform; no destructive operational button on a summary dashboard. Limitation: Only the available public documentation/search excerpt was reviewed; no claim of inspecting a real Datadog account or full current incident UI.

### Owner review / not done

Validate the proposed navigation, vocabulary and task priority with actual operators. Confirm source capability granularity before implementation. Approve any policy, access catalogue or organizational boundary separately. No production data, migrations, provider calls or deployment are part of this proposal.
