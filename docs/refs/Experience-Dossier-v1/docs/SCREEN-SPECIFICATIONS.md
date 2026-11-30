# Screen-by-screen specifications

All visuals and actions are proposals/simulations. Implementation classification refers to the underlying inspected capability, not the proposed UI. Read-only viewing is never authorization to mutate.


## Control

Responsibility: Authorized management projections, not transactional truth


### control.overview — Operational brief

- Purpose: Separate urgent cross-domain signals from contextual management indicators.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: dashboard; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect signal** (local simulation); inspect context, review, cancel or confirm.
- Fields: View name, Source domain, Reporting period, Responsible team. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Operations lead; control:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, intelligence, platform. Cross-system target checks simulated membership again.
- Workflow IDs: recovery
- Business boundary: Aggregates link to their owner. Control cannot mark orders paid, move stock or modify identity.
- Evidence: src/back-office/resources.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### control.signals — Signal inbox

- Purpose: Triage exceptions with owner and last-refreshed timestamp, without accepting the underlying transaction.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Assign review** (local simulation); inspect context, review, cancel or confirm.
- Fields: View name, Source domain, Reporting period, Responsible team. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Operations lead; control:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, intelligence, platform. Cross-system target checks simulated membership again.
- Workflow IDs: recovery
- Business boundary: Aggregates link to their owner. Control cannot mark orders paid, move stock or modify identity.
- Evidence: src/back-office/resources.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### control.signal — Signal investigation

- Purpose: Inspect a management signal, its freshness and linked source record.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: detail; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Open source record** (local simulation); inspect context, review, cancel or confirm.
- Fields: View name, Source domain, Reporting period, Responsible team. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Operations lead; control:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, intelligence, platform. Cross-system target checks simulated membership again.
- Workflow IDs: recovery
- Business boundary: Aggregates link to their owner. Control cannot mark orders paid, move stock or modify identity.
- Evidence: src/back-office/resources.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### control.journey — Commercial journey

- Purpose: Trace a reference through separate Order, Payment and Fulfillment lanes.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: journey; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Trace reference** (local simulation); inspect context, review, cancel or confirm.
- Fields: View name, Source domain, Reporting period, Responsible team. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Operations lead; control:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, intelligence, platform. Cross-system target checks simulated membership again.
- Workflow IDs: recovery
- Business boundary: Aggregates link to their owner. Control cannot mark orders paid, move stock or modify identity.
- Evidence: src/back-office/resources.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### control.priorities — Priority review

- Purpose: Arrange review work by urgency without changing domain statuses.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: board; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review priority** (local simulation); inspect context, review, cancel or confirm.
- Fields: View name, Source domain, Reporting period, Responsible team. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Operations lead; control:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, intelligence, platform. Cross-system target checks simulated membership again.
- Workflow IDs: recovery
- Business boundary: Aggregates link to their owner. Control cannot mark orders paid, move stock or modify identity.
- Evidence: src/back-office/resources.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### control.handoffs — Cross-system handoffs

- Purpose: Inspect unacknowledged operational handoffs and responsible domains.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect handoff** (local simulation); inspect context, review, cancel or confirm.
- Fields: View name, Source domain, Reporting period, Responsible team. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Operations lead; control:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, intelligence, platform. Cross-system target checks simulated membership again.
- Workflow IDs: recovery
- Business boundary: Aggregates link to their owner. Control cannot mark orders paid, move stock or modify identity.
- Evidence: src/back-office/resources.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### control.brief — Daily brief editor

- Purpose: Prepare a management note with explicit source links and caveats.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Save brief** (local simulation); inspect context, review, cancel or confirm.
- Fields: Brief title, Source reference, Audience, Commentary. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Operations lead; control:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, intelligence, platform. Cross-system target checks simulated membership again.
- Workflow IDs: recovery
- Business boundary: Aggregates link to their owner. Control cannot mark orders paid, move stock or modify identity.
- Evidence: src/back-office/resources.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### control.reports — Management views

- Purpose: Inspect illustrative trends with scope and data freshness labels.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: metrics; availability: Web only
- Primary interaction: **Inspect definition** (local simulation); inspect context, review, cancel or confirm.
- Fields: View name, Source domain, Reporting period, Responsible team. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Operations lead; control:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, intelligence, platform. Cross-system target checks simulated membership again.
- Workflow IDs: recovery
- Business boundary: Aggregates link to their owner. Control cannot mark orders paid, move stock or modify identity.
- Evidence: src/back-office/resources.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### control.activity — Coordination history

- Purpose: Read who acknowledged a signal and where the next action belongs.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: timeline; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect event** (local simulation); inspect context, review, cancel or confirm.
- Fields: View name, Source domain, Reporting period, Responsible team. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Operations lead; control:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, intelligence, platform. Cross-system target checks simulated membership again.
- Workflow IDs: recovery
- Business boundary: Aggregates link to their owner. Control cannot mark orders paid, move stock or modify identity.
- Evidence: src/back-office/resources.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### control.settings — View preferences

- Purpose: Configure personal management view density and time range, not global business policy.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: form; availability: Web only
- Primary interaction: **Save preferences** (local simulation); inspect context, review, cancel or confirm.
- Fields: Preferred view, Time range, Density, Timezone. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Operations lead; control:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, intelligence, platform. Cross-system target checks simulated membership again.
- Workflow IDs: recovery
- Business boundary: Aggregates link to their owner. Control cannot mark orders paid, move stock or modify identity.
- Evidence: src/back-office/resources.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### control.access — Projection access

- Purpose: Explain which domain projections may be viewed under each simulated profile.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: matrix; availability: Web only
- Primary interaction: **Review access** (local simulation); inspect context, review, cancel or confirm.
- Fields: View name, Source domain, Reporting period, Responsible team. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Operations lead; control:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, intelligence, platform. Cross-system target checks simulated membership again.
- Workflow IDs: recovery
- Business boundary: Aggregates link to their owner. Control cannot mark orders paid, move stock or modify identity.
- Evidence: src/back-office/resources.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## Commerce

Responsibility: Orders, recipients, trusted quotes and agreed commercial snapshots


### commerce.overview — Commerce desk

- Purpose: Prioritize quotes, order exceptions and fulfillment readiness without conflating their states.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: dashboard; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Open order** (local simulation); inspect context, review, cancel or confirm.
- Fields: Order reference, Recipient name, Recipient phone, Recipient address. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Commerce operator; commerce:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, purchasing, finance, logistics, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order, relationship
- Business boundary: Order, Payment and Fulfillment are separate. A deposit is not full payment; fees, deposit rates and procurement conditions remain approved-policy inputs.
- Evidence: client/src/admin/AdminApp.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### commerce.records — Orders

- Purpose: Search order references and filter commercial, payment and fulfillment lanes independently.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Create draft order** (local simulation); inspect context, review, cancel or confirm.
- Fields: Order reference, Recipient name, Recipient phone, Recipient address. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Commerce operator; commerce:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, purchasing, finance, logistics, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order, relationship
- Business boundary: Order, Payment and Fulfillment are separate. A deposit is not full payment; fees, deposit rates and procurement conditions remain approved-policy inputs.
- Evidence: client/src/admin/AdminApp.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### commerce.detail — Order workspace

- Purpose: Review agreed line snapshots, recipient contact and linked payment/fulfillment facts.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: order; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review change** (local simulation); inspect context, review, cancel or confirm.
- Fields: Order reference, Recipient name, Recipient phone, Recipient address. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Commerce operator; commerce:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, purchasing, finance, logistics, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order, relationship
- Business boundary: Order, Payment and Fulfillment are separate. A deposit is not full payment; fees, deposit rates and procurement conditions remain approved-policy inputs.
- Evidence: client/src/admin/AdminApp.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### commerce.quote — Quote builder

- Purpose: Prepare a trusted quotation from source evidence; unresolved fees are left undecided.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Preview quote** (local simulation); inspect context, review, cancel or confirm.
- Fields: Quote reference, Product reference, Agreed amount TND, Validity date. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Commerce operator; commerce:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, purchasing, finance, logistics, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order, relationship
- Business boundary: Order, Payment and Fulfillment are separate. A deposit is not full payment; fees, deposit rates and procurement conditions remain approved-policy inputs.
- Evidence: client/src/admin/AdminApp.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### commerce.quote-review — Quote review

- Purpose: Compare source observations with the proposed agreement before owner-authorized acceptance.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review quotation** (local simulation); inspect context, review, cancel or confirm.
- Fields: Order reference, Recipient name, Recipient phone, Recipient address. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Commerce operator; commerce:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, purchasing, finance, logistics, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order, relationship
- Business boundary: Order, Payment and Fulfillment are separate. A deposit is not full payment; fees, deposit rates and procurement conditions remain approved-policy inputs.
- Evidence: client/src/admin/AdminApp.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### commerce.recipients — Order recipient contact

- Purpose: Edit only the recipient for the selected order, never login identity or CRM profile.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review recipient edit** (local simulation); inspect context, review, cancel or confirm.
- Fields: Order reference, Recipient name, Recipient phone, Recipient address. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Commerce operator; commerce:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, purchasing, finance, logistics, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order, relationship
- Business boundary: Order, Payment and Fulfillment are separate. A deposit is not full payment; fees, deposit rates and procurement conditions remain approved-policy inputs.
- Evidence: client/src/admin/AdminApp.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### commerce.payment-view — Deposit & remaining balance

- Purpose: Read amount due, confirmed cash and remaining balance in the agreement currency.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: reconcile; availability: Web only
- Primary interaction: **Open Finance review** (local simulation); inspect context, review, cancel or confirm.
- Fields: Order reference, Recipient name, Recipient phone, Recipient address. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Commerce operator; commerce:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, purchasing, finance, logistics, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order, relationship
- Business boundary: Order, Payment and Fulfillment are separate. A deposit is not full payment; fees, deposit rates and procurement conditions remain approved-policy inputs.
- Evidence: client/src/admin/AdminApp.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### commerce.procurement — Procurement eligibility

- Purpose: Show approved-condition evidence or an explicit policy blocker before purchasing handoff.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review evidence** (local simulation); inspect context, review, cancel or confirm.
- Fields: Order reference, Recipient name, Recipient phone, Recipient address. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Commerce operator; commerce:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, purchasing, finance, logistics, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order, relationship
- Business boundary: Order, Payment and Fulfillment are separate. A deposit is not full payment; fees, deposit rates and procurement conditions remain approved-policy inputs.
- Evidence: client/src/admin/AdminApp.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### commerce.fulfillment — Fulfillment requests

- Purpose: Prepare authorized instructions for Logistics without interpreting partial payment as complete settlement.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: board; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review handoff** (local simulation); inspect context, review, cancel or confirm.
- Fields: Order reference, Recipient name, Recipient phone, Recipient address. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Commerce operator; commerce:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, purchasing, finance, logistics, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order, relationship
- Business boundary: Order, Payment and Fulfillment are separate. A deposit is not full payment; fees, deposit rates and procurement conditions remain approved-policy inputs.
- Evidence: client/src/admin/AdminApp.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### commerce.exceptions — Commercial exceptions

- Purpose: Inspect cancellation, unavailable-source and price-change exceptions while preserving prior agreements.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect exception** (local simulation); inspect context, review, cancel or confirm.
- Fields: Order reference, Recipient name, Recipient phone, Recipient address. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Commerce operator; commerce:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, purchasing, finance, logistics, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order, relationship
- Business boundary: Order, Payment and Fulfillment are separate. A deposit is not full payment; fees, deposit rates and procurement conditions remain approved-policy inputs.
- Evidence: client/src/admin/AdminApp.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### commerce.policies — Policy questions

- Purpose: Document unanswered fee, deposit and validity decisions without inventing defaults.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: editor; availability: Web only
- Primary interaction: **Record owner question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Order reference, Recipient name, Recipient phone, Recipient address. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Commerce operator; commerce:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, purchasing, finance, logistics, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order, relationship
- Business boundary: Order, Payment and Fulfillment are separate. A deposit is not full payment; fees, deposit rates and procurement conditions remain approved-policy inputs.
- Evidence: client/src/admin/AdminApp.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## Finance

Responsibility: Collection, financial movements, review and reconciliation


### finance.overview — Financial review desk

- Purpose: Surface unreviewed evidence and reconciliation exceptions rather than a decorative revenue total.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: dashboard; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect movement** (local simulation); inspect context, review, cancel or confirm.
- Fields: Movement reference, Order reference, Amount TND, Evidence reference. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Finance reviewer; finance:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, purchasing, admin. Cross-system target checks simulated membership again.
- Workflow IDs: order, merchant, ads
- Business boundary: Illustrative TND values only: agreement 100, confirmed paid 30, remaining 70. Refund decision is not executed cash; account FK review stays open.
- Evidence: src/finance/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### finance.transactions — Transaction register

- Purpose: Find confirmed movements with immutable provenance and a consistent currency scope.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect transaction** (local simulation); inspect context, review, cancel or confirm.
- Fields: Movement reference, Order reference, Amount TND, Evidence reference. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Finance reviewer; finance:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, purchasing, admin. Cross-system target checks simulated membership again.
- Workflow IDs: order, merchant, ads
- Business boundary: Illustrative TND values only: agreement 100, confirmed paid 30, remaining 70. Refund decision is not executed cash; account FK review stays open.
- Evidence: src/finance/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### finance.detail — Movement evidence

- Purpose: Inspect movement references, review context and linked Commerce agreement without rewriting order terms.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: detail; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review evidence** (local simulation); inspect context, review, cancel or confirm.
- Fields: Movement reference, Order reference, Amount TND, Evidence reference. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Finance reviewer; finance:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, purchasing, admin. Cross-system target checks simulated membership again.
- Workflow IDs: order, merchant, ads
- Business boundary: Illustrative TND values only: agreement 100, confirmed paid 30, remaining 70. Refund decision is not executed cash; account FK review stays open.
- Evidence: src/finance/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### finance.proofs — Payment evidence queue

- Purpose: Compare submitted proof and an expected agreement before a permitted confirmation.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review proof** (local simulation); inspect context, review, cancel or confirm.
- Fields: Movement reference, Order reference, Amount TND, Evidence reference. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Finance reviewer; finance:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, purchasing, admin. Cross-system target checks simulated membership again.
- Workflow IDs: order, merchant, ads
- Business boundary: Illustrative TND values only: agreement 100, confirmed paid 30, remaining 70. Refund decision is not executed cash; account FK review stays open.
- Evidence: src/finance/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### finance.collection — Collection review form

- Purpose: Demonstrate evidence capture without contacting a gateway or posting a payment.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Stage review** (local simulation); inspect context, review, cancel or confirm.
- Fields: Order reference, Amount TND, Evidence reference, Review reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Finance reviewer; finance:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, purchasing, admin. Cross-system target checks simulated membership again.
- Workflow IDs: order, merchant, ads
- Business boundary: Illustrative TND values only: agreement 100, confirmed paid 30, remaining 70. Refund decision is not executed cash; account FK review stays open.
- Evidence: src/finance/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### finance.reconciliation — Reconciliation workspace

- Purpose: Compare statement and internal movement examples; matching is separate from cash creation.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: reconcile; availability: Web only
- Primary interaction: **Preview match** (local simulation); inspect context, review, cancel or confirm.
- Fields: Movement reference, Order reference, Amount TND, Evidence reference. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Finance reviewer; finance:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, purchasing, admin. Cross-system target checks simulated membership again.
- Workflow IDs: order, merchant, ads
- Business boundary: Illustrative TND values only: agreement 100, confirmed paid 30, remaining 70. Refund decision is not executed cash; account FK review stays open.
- Evidence: src/finance/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### finance.refunds — Refund review

- Purpose: Distinguish request, decision and executed movement; never label a decision as money returned.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review refund evidence** (local simulation); inspect context, review, cancel or confirm.
- Fields: Movement reference, Order reference, Amount TND, Evidence reference. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Finance reviewer; finance:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, purchasing, admin. Cross-system target checks simulated membership again.
- Workflow IDs: order, merchant, ads
- Business boundary: Illustrative TND values only: agreement 100, confirmed paid 30, remaining 70. Refund decision is not executed cash; account FK review stays open.
- Evidence: src/finance/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### finance.balances — Remaining balances

- Purpose: Read outstanding amounts by currency without automatically allocating or converting them.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Open agreement** (local simulation); inspect context, review, cancel or confirm.
- Fields: Movement reference, Order reference, Amount TND, Evidence reference. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Finance reviewer; finance:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, purchasing, admin. Cross-system target checks simulated membership again.
- Workflow IDs: order, merchant, ads
- Business boundary: Illustrative TND values only: agreement 100, confirmed paid 30, remaining 70. Refund decision is not executed cash; account FK review stays open.
- Evidence: src/finance/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### finance.closing — Period review

- Purpose: Review completeness and unresolved items without introducing an unapproved chart of accounts.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: editor; availability: Web only
- Primary interaction: **Record review note** (local simulation); inspect context, review, cancel or confirm.
- Fields: Movement reference, Order reference, Amount TND, Evidence reference. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Finance reviewer; finance:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, purchasing, admin. Cross-system target checks simulated membership again.
- Workflow IDs: order, merchant, ads
- Business boundary: Illustrative TND values only: agreement 100, confirmed paid 30, remaining 70. Refund decision is not executed cash; account FK review stays open.
- Evidence: src/finance/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### finance.reports — Financial reports

- Purpose: Show sourced per-currency summaries and explicit exclusions; no invented accounting policy.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: metrics; availability: Web only
- Primary interaction: **Inspect report scope** (local simulation); inspect context, review, cancel or confirm.
- Fields: Movement reference, Order reference, Amount TND, Evidence reference. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Finance reviewer; finance:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, purchasing, admin. Cross-system target checks simulated membership again.
- Workflow IDs: order, merchant, ads
- Business boundary: Illustrative TND values only: agreement 100, confirmed paid 30, remaining 70. Refund decision is not executed cash; account FK review stays open.
- Evidence: src/finance/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### finance.schema-review — Account relationship review

- Purpose: Keep order_refunds.account_id and migration prerequisites visible to the reviewer.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: detail; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Open decision record** (local simulation); inspect context, review, cancel or confirm.
- Fields: Movement reference, Order reference, Amount TND, Evidence reference. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Finance reviewer; finance:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, purchasing, admin. Cross-system target checks simulated membership again.
- Workflow IDs: order, merchant, ads
- Business boundary: Illustrative TND values only: agreement 100, confirmed paid 30, remaining 70. Refund decision is not executed cash; account FK review stays open.
- Evidence: src/finance/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## Catalogue

Responsibility: Canonical definitions, taxonomy, attributes, variants and media references


### catalogue.overview — Definition studio

- Purpose: Focus on incomplete product definitions and editorial readiness, not price or inventory.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: catalogue; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Create definition** (local simulation); inspect context, review, cancel or confirm.
- Fields: Product name, Category reference, Brand reference, Definition description. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Catalogue editor; catalogue:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, cms, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Definitions only: no owned stock, reservation, final price or quote authority. Write, approve and archive are independent permissions.
- Evidence: src/catalogue/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### catalogue.products — Product library

- Purpose: Browse definitions with media, SKU and completeness filters; switch to detailed record review.
- Visual status: Proposed design — not production UI
- Capability classification: Implemented in source — product list/read capability only
- Layout: gallery; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Create definition** (local simulation); inspect context, review, cancel or confirm.
- Fields: Product name, Category reference, Brand reference, Definition description. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Catalogue editor; catalogue:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, cms, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Definitions only: no owned stock, reservation, final price or quote authority. Write, approve and archive are independent permissions.
- Evidence: src/catalogue/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### catalogue.detail — Product definition

- Purpose: Inspect definition, variant identities, media references and consumers in one record.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: product; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Edit definition** (local simulation); inspect context, review, cancel or confirm.
- Fields: Product name, Category reference, Brand reference, Definition description. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Catalogue editor; catalogue:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, cms, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Definitions only: no owned stock, reservation, final price or quote authority. Write, approve and archive are independent permissions.
- Evidence: src/catalogue/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### catalogue.create — New definition

- Purpose: Create a definition draft with stable identity and declared attributes only.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Save draft** (local simulation); inspect context, review, cancel or confirm.
- Fields: Product name, Category reference, Brand reference, Definition description. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Catalogue editor; catalogue:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, cms, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Definitions only: no owned stock, reservation, final price or quote authority. Write, approve and archive are independent permissions.
- Evidence: src/catalogue/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### catalogue.variants — Variant matrix

- Purpose: Compare SKU, barcode and specification combinations without editing quantities or prices.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: matrix; availability: Web only
- Primary interaction: **Review variant** (local simulation); inspect context, review, cancel or confirm.
- Fields: SKU, Barcode, Size, Colour. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Catalogue editor; catalogue:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, cms, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Definitions only: no owned stock, reservation, final price or quote authority. Write, approve and archive are independent permissions.
- Evidence: src/catalogue/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### catalogue.media — Media references

- Purpose: Inspect public-safe references, primary selection and missing media without deleting private files.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: gallery; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Add media reference** (local simulation); inspect context, review, cancel or confirm.
- Fields: Product name, Category reference, Brand reference, Definition description. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Catalogue editor; catalogue:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, cms, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Definitions only: no owned stock, reservation, final price or quote authority. Write, approve and archive are independent permissions.
- Evidence: src/catalogue/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### catalogue.taxonomy — Taxonomy tree

- Purpose: Explore category hierarchy and detect changes that affect mirrored consumer labels.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: tree; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review category** (local simulation); inspect context, review, cancel or confirm.
- Fields: Product name, Category reference, Brand reference, Definition description. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Catalogue editor; catalogue:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, cms, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Definitions only: no owned stock, reservation, final price or quote authority. Write, approve and archive are independent permissions.
- Evidence: src/catalogue/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### catalogue.attributes — Attribute dictionary

- Purpose: Review declared attribute types, targets and allowed metadata edits without changing used types silently.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect attribute** (local simulation); inspect context, review, cancel or confirm.
- Fields: Product name, Category reference, Brand reference, Definition description. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Catalogue editor; catalogue:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, cms, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Definitions only: no owned stock, reservation, final price or quote authority. Write, approve and archive are independent permissions.
- Evidence: src/catalogue/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### catalogue.quality — Definition approval

- Purpose: Check completeness, reference validity and current revision before an independent approval action.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review approval** (local simulation); inspect context, review, cancel or confirm.
- Fields: Product name, Category reference, Brand reference, Definition description. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Catalogue editor; catalogue:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, cms, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Definitions only: no owned stock, reservation, final price or quote authority. Write, approve and archive are independent permissions.
- Evidence: src/catalogue/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### catalogue.archive — Archive impact

- Purpose: Preview dependent content and retained order snapshots before archival, not physical deletion.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review archive** (local simulation); inspect context, review, cancel or confirm.
- Fields: Product name, Category reference, Brand reference, Definition description. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Catalogue editor; catalogue:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, cms, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Definitions only: no owned stock, reservation, final price or quote authority. Write, approve and archive are independent permissions.
- Evidence: src/catalogue/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### catalogue.activity — Definition history

- Purpose: Trace edits, approvals, archival and mirror changes without losing stable identifiers.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: timeline; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect revision** (local simulation); inspect context, review, cancel or confirm.
- Fields: Product name, Category reference, Brand reference, Definition description. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Catalogue editor; catalogue:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, cms, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Definitions only: no owned stock, reservation, final price or quote authority. Write, approve and archive are independent permissions.
- Evidence: src/catalogue/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## Inventory

Responsibility: Owned quantities, reservations and inventory movements


### inventory.overview — Stock operations

- Purpose: Find reservation pressure and pending movement evidence at a glance.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: stock; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect SKU** (local simulation); inspect context, review, cancel or confirm.
- Fields: SKU reference, Location, Quantity units, Movement reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Stock operator; inventory:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, purchasing, commerce, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order, mobile
- Business boundary: External source availability is not owned stock. Receiving and adjustments need explicit audited operations; no silent quantity overwrite.
- Evidence: src/inventory/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### inventory.records — Stock by SKU

- Purpose: Compare owned, reserved and available quantities without source-availability confusion.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect stock** (local simulation); inspect context, review, cancel or confirm.
- Fields: SKU reference, Location, Quantity units, Movement reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Stock operator; inventory:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, purchasing, commerce, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order, mobile
- Business boundary: External source availability is not owned stock. Receiving and adjustments need explicit audited operations; no silent quantity overwrite.
- Evidence: src/inventory/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### inventory.detail — SKU stock ledger

- Purpose: Review stock position, reservations and chronological movement evidence.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: detail; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect movement** (local simulation); inspect context, review, cancel or confirm.
- Fields: SKU reference, Location, Quantity units, Movement reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Stock operator; inventory:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, purchasing, commerce, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order, mobile
- Business boundary: External source availability is not owned stock. Receiving and adjustments need explicit audited operations; no silent quantity overwrite.
- Evidence: src/inventory/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### inventory.reservations — Reservation queue

- Purpose: Trace authorized order-linked reservations and their expiry or release state.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: board; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review reservation** (local simulation); inspect context, review, cancel or confirm.
- Fields: SKU reference, Location, Quantity units, Movement reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Stock operator; inventory:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, purchasing, commerce, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order, mobile
- Business boundary: External source availability is not owned stock. Receiving and adjustments need explicit audited operations; no silent quantity overwrite.
- Evidence: src/inventory/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### inventory.movements — Movement journal

- Purpose: Inspect inbound, outbound and corrective movement provenance.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: timeline; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect movement** (local simulation); inspect context, review, cancel or confirm.
- Fields: SKU reference, Location, Quantity units, Movement reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Stock operator; inventory:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, purchasing, commerce, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order, mobile
- Business boundary: External source availability is not owned stock. Receiving and adjustments need explicit audited operations; no silent quantity overwrite.
- Evidence: src/inventory/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### inventory.receiving — Inbound handoff

- Purpose: Read accepted Purchasing receipt evidence before Inventory posting design review.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review receipt** (local simulation); inspect context, review, cancel or confirm.
- Fields: SKU reference, Location, Quantity units, Movement reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Stock operator; inventory:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, purchasing, commerce, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order, mobile
- Business boundary: External source availability is not owned stock. Receiving and adjustments need explicit audited operations; no silent quantity overwrite.
- Evidence: src/inventory/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### inventory.count — Stock count

- Purpose: Enter a counted quantity with location and explanation; no automatic adjustment is implied.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Stage count** (local simulation); inspect context, review, cancel or confirm.
- Fields: SKU reference, Location, Counted quantity, Count note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Stock operator; inventory:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, purchasing, commerce, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order, mobile
- Business boundary: External source availability is not owned stock. Receiving and adjustments need explicit audited operations; no silent quantity overwrite.
- Evidence: src/inventory/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### inventory.variance — Count variance review

- Purpose: Compare expected and counted quantities before an independently authorized correction.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: reconcile; availability: Web only
- Primary interaction: **Review variance** (local simulation); inspect context, review, cancel or confirm.
- Fields: SKU reference, Location, Quantity units, Movement reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Stock operator; inventory:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, purchasing, commerce, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order, mobile
- Business boundary: External source availability is not owned stock. Receiving and adjustments need explicit audited operations; no silent quantity overwrite.
- Evidence: src/inventory/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### inventory.locations — Location directory

- Purpose: Navigate proposed stock locations and flagged configuration questions.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: tree; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect location** (local simulation); inspect context, review, cancel or confirm.
- Fields: SKU reference, Location, Quantity units, Movement reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Stock operator; inventory:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, purchasing, commerce, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order, mobile
- Business boundary: External source availability is not owned stock. Receiving and adjustments need explicit audited operations; no silent quantity overwrite.
- Evidence: src/inventory/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### inventory.reports — Availability & aging

- Purpose: Inspect illustrative pressure/aging summaries with definition and freshness labels.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: metrics; availability: Web only
- Primary interaction: **Inspect metric** (local simulation); inspect context, review, cancel or confirm.
- Fields: SKU reference, Location, Quantity units, Movement reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Stock operator; inventory:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, purchasing, commerce, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order, mobile
- Business boundary: External source availability is not owned stock. Receiving and adjustments need explicit audited operations; no silent quantity overwrite.
- Evidence: src/inventory/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### inventory.settings — Inventory controls

- Purpose: Review reservation and count policy questions without inventing stock rules.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: editor; availability: Web only
- Primary interaction: **Record policy question** (local simulation); inspect context, review, cancel or confirm.
- Fields: SKU reference, Location, Quantity units, Movement reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Stock operator; inventory:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, purchasing, commerce, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order, mobile
- Business boundary: External source availability is not owned stock. Receiving and adjustments need explicit audited operations; no silent quantity overwrite.
- Evidence: src/inventory/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## Purchasing

Responsibility: Suppliers, purchase orders and controlled goods receipts


### purchasing.overview — Purchasing desk

- Purpose: Prioritize approved needs, supplier responses and receipt exceptions.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: dashboard; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review need** (local simulation); inspect context, review, cancel or confirm.
- Fields: Supplier reference, Purchase reference, Product / SKU reference, Requested quantity. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Purchasing operator; purchasing:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, commerce, finance, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Procurement follows approved conditions, not an inferred deposit percentage. Receipt acceptance and Inventory movements are related but distinct.
- Evidence: src/purchasing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### purchasing.needs — Procurement needs

- Purpose: Read Commerce-approved requirements with evidence and unresolved-condition blockers.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect need** (local simulation); inspect context, review, cancel or confirm.
- Fields: Supplier reference, Purchase reference, Product / SKU reference, Requested quantity. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Purchasing operator; purchasing:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, commerce, finance, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Procurement follows approved conditions, not an inferred deposit percentage. Receipt acceptance and Inventory movements are related but distinct.
- Evidence: src/purchasing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### purchasing.suppliers — Supplier directory

- Purpose: Find supplier references and contact context without merging them into CRM identities.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect supplier** (local simulation); inspect context, review, cancel or confirm.
- Fields: Supplier reference, Purchase reference, Product / SKU reference, Requested quantity. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Purchasing operator; purchasing:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, commerce, finance, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Procurement follows approved conditions, not an inferred deposit percentage. Receipt acceptance and Inventory movements are related but distinct.
- Evidence: src/purchasing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### purchasing.detail — Purchase order workspace

- Purpose: Read ordered lines, approved terms and expected receipt references.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: order; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review purchase order** (local simulation); inspect context, review, cancel or confirm.
- Fields: Supplier reference, Purchase reference, Product / SKU reference, Requested quantity. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Purchasing operator; purchasing:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, commerce, finance, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Procurement follows approved conditions, not an inferred deposit percentage. Receipt acceptance and Inventory movements are related but distinct.
- Evidence: src/purchasing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### purchasing.create — Draft purchase order

- Purpose: Prepare supplier and SKU requirements while leaving commercial terms explicitly subject to review.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Save draft** (local simulation); inspect context, review, cancel or confirm.
- Fields: Supplier reference, Need reference, SKU reference, Requested quantity. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Purchasing operator; purchasing:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, commerce, finance, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Procurement follows approved conditions, not an inferred deposit percentage. Receipt acceptance and Inventory movements are related but distinct.
- Evidence: src/purchasing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### purchasing.review — Purchase authorization

- Purpose: Check current need, supplier and policy evidence before a simulated authorized decision.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review authorization** (local simulation); inspect context, review, cancel or confirm.
- Fields: Supplier reference, Purchase reference, Product / SKU reference, Requested quantity. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Purchasing operator; purchasing:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, commerce, finance, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Procurement follows approved conditions, not an inferred deposit percentage. Receipt acceptance and Inventory movements are related but distinct.
- Evidence: src/purchasing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### purchasing.receipts — Receiving worklist

- Purpose: Find expected and partial receipts with quantity variance indicators.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Open receipt** (local simulation); inspect context, review, cancel or confirm.
- Fields: Supplier reference, Purchase reference, Product / SKU reference, Requested quantity. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Purchasing operator; purchasing:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, commerce, finance, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Procurement follows approved conditions, not an inferred deposit percentage. Receipt acceptance and Inventory movements are related but distinct.
- Evidence: src/purchasing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### purchasing.receipt — Receive goods

- Purpose: Enter accepted quantities against a purchase reference, with explicit variance handling.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: receiving; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Stage receipt** (local simulation); inspect context, review, cancel or confirm.
- Fields: Purchase reference, SKU reference, Received quantity, Variance reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Purchasing operator; purchasing:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, commerce, finance, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Procurement follows approved conditions, not an inferred deposit percentage. Receipt acceptance and Inventory movements are related but distinct.
- Evidence: src/purchasing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### purchasing.variance — Receipt variance

- Purpose: Review shortages, excess or damage before Inventory handoff.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: reconcile; availability: Web only
- Primary interaction: **Review variance** (local simulation); inspect context, review, cancel or confirm.
- Fields: Supplier reference, Purchase reference, Product / SKU reference, Requested quantity. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Purchasing operator; purchasing:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, commerce, finance, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Procurement follows approved conditions, not an inferred deposit percentage. Receipt acceptance and Inventory movements are related but distinct.
- Evidence: src/purchasing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### purchasing.handoffs — Inventory handoffs

- Purpose: Inspect receipt-to-stock posting acknowledgement and failure states.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect handoff** (local simulation); inspect context, review, cancel or confirm.
- Fields: Supplier reference, Purchase reference, Product / SKU reference, Requested quantity. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Purchasing operator; purchasing:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, commerce, finance, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Procurement follows approved conditions, not an inferred deposit percentage. Receipt acceptance and Inventory movements are related but distinct.
- Evidence: src/purchasing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### purchasing.reports — Supplier & receipt analysis

- Purpose: Review illustrative lead times and exception trends without supplier scoring policy assumptions.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: metrics; availability: Web only
- Primary interaction: **Inspect definition** (local simulation); inspect context, review, cancel or confirm.
- Fields: Supplier reference, Purchase reference, Product / SKU reference, Requested quantity. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Purchasing operator; purchasing:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, inventory, commerce, finance, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Procurement follows approved conditions, not an inferred deposit percentage. Receipt acceptance and Inventory movements are related but distinct.
- Evidence: src/purchasing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## Logistics

Responsibility: Fulfillment operations, shipment instructions and tracking


### logistics.overview — Fulfillment control

- Purpose: Review fulfillment milestones and exceptions separately from money collection.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: fulfillment; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Open fulfillment** (local simulation); inspect context, review, cancel or confirm.
- Fields: Fulfillment reference, Order reference, Carrier reference, Handling note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Fulfillment operator; logistics:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, purchasing, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Delivery state does not prove payment. No fee, refund or procurement policy is inferred from shipment tracking.
- Evidence: src/shipping/dhlRoutes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### logistics.records — Fulfillment queue

- Purpose: Inspect ready, picking and packing work with explicit Commerce instructions.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: board; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect task** (local simulation); inspect context, review, cancel or confirm.
- Fields: Fulfillment reference, Order reference, Carrier reference, Handling note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Fulfillment operator; logistics:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, purchasing, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Delivery state does not prove payment. No fee, refund or procurement policy is inferred from shipment tracking.
- Evidence: src/shipping/dhlRoutes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### logistics.detail — Shipment workspace

- Purpose: Read parcel, tracking and instruction evidence without changing an order agreement.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: detail; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review handling** (local simulation); inspect context, review, cancel or confirm.
- Fields: Fulfillment reference, Order reference, Carrier reference, Handling note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Fulfillment operator; logistics:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, purchasing, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Delivery state does not prove payment. No fee, refund or procurement policy is inferred from shipment tracking.
- Evidence: src/shipping/dhlRoutes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### logistics.pick — Pick & pack checklist

- Purpose: Demonstrate SKU verification and packing evidence with a manual fallback to scanning.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: receiving; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Stage check** (local simulation); inspect context, review, cancel or confirm.
- Fields: Fulfillment reference, SKU reference, Checked quantity, Packing note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Fulfillment operator; logistics:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, purchasing, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Delivery state does not prove payment. No fee, refund or procurement policy is inferred from shipment tracking.
- Evidence: src/shipping/dhlRoutes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### logistics.dispatch — Dispatch review

- Purpose: Check package evidence and authorized instructions before recording a simulated handoff.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review dispatch** (local simulation); inspect context, review, cancel or confirm.
- Fields: Fulfillment reference, Order reference, Carrier reference, Handling note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Fulfillment operator; logistics:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, purchasing, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Delivery state does not prove payment. No fee, refund or procurement policy is inferred from shipment tracking.
- Evidence: src/shipping/dhlRoutes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### logistics.tracking — Tracking timeline

- Purpose: Trace provider-sourced events and expose delayed/unknown observations clearly.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: timeline; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect event** (local simulation); inspect context, review, cancel or confirm.
- Fields: Fulfillment reference, Order reference, Carrier reference, Handling note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Fulfillment operator; logistics:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, purchasing, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Delivery state does not prove payment. No fee, refund or procurement policy is inferred from shipment tracking.
- Evidence: src/shipping/dhlRoutes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### logistics.exceptions — Delivery exceptions

- Purpose: Route address, missed-delivery and carrier incidents to responsible teams.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect exception** (local simulation); inspect context, review, cancel or confirm.
- Fields: Fulfillment reference, Order reference, Carrier reference, Handling note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Fulfillment operator; logistics:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, purchasing, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Delivery state does not prove payment. No fee, refund or procurement policy is inferred from shipment tracking.
- Evidence: src/shipping/dhlRoutes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### logistics.address — Address clarification

- Purpose: Propose an order-recipient clarification for Commerce approval, not an identity edit.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Prepare clarification** (local simulation); inspect context, review, cancel or confirm.
- Fields: Order reference, Recipient address proposal, Evidence reference, Clarification reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Fulfillment operator; logistics:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, purchasing, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Delivery state does not prove payment. No fee, refund or procurement policy is inferred from shipment tracking.
- Evidence: src/shipping/dhlRoutes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### logistics.returns — Return coordination

- Purpose: Separate physical return handling from Finance refund decision/execution.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review return** (local simulation); inspect context, review, cancel or confirm.
- Fields: Fulfillment reference, Order reference, Carrier reference, Handling note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Fulfillment operator; logistics:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, purchasing, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Delivery state does not prove payment. No fee, refund or procurement policy is inferred from shipment tracking.
- Evidence: src/shipping/dhlRoutes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### logistics.reports — Delivery performance

- Purpose: Inspect synthetic transit and exception summaries with carrier freshness context.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: metrics; availability: Web only
- Primary interaction: **Inspect measure** (local simulation); inspect context, review, cancel or confirm.
- Fields: Fulfillment reference, Order reference, Carrier reference, Handling note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Fulfillment operator; logistics:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, purchasing, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Delivery state does not prove payment. No fee, refund or procurement policy is inferred from shipment tracking.
- Evidence: src/shipping/dhlRoutes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### logistics.settings — Carrier configuration review

- Purpose: Review integration responsibility and credential-handling design, never display secrets.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: editor; availability: Web only
- Primary interaction: **Record question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Fulfillment reference, Order reference, Carrier reference, Handling note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Fulfillment operator; logistics:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, inventory, purchasing, crm. Cross-system target checks simulated membership again.
- Workflow IDs: order
- Business boundary: Delivery state does not prove payment. No fee, refund or procurement policy is inferred from shipment tracking.
- Evidence: src/shipping/dhlRoutes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## CRM

Responsibility: Relationships, contacts, activities, notes and follow-ups


### crm.overview — Relationship desk

- Purpose: Make overdue follow-ups and relationship context visible without financial leakage.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: crm; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Create relationship** (local simulation); inspect context, review, cancel or confirm.
- Fields: Relationship name, Kind, Owner reference, Relationship note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Relationship operator; crm:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, admin, purchasing. Cross-system target checks simulated membership again.
- Workflow IDs: relationship
- Business boundary: Explicit reference links only. Phone equality never merges identity; CRM does not edit login verification or order recipients and does not expose finance here.
- Evidence: src/crm/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### crm.records — Relationships

- Purpose: Find people and organizations through explicit records, not implicit phone identity.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Create relationship** (local simulation); inspect context, review, cancel or confirm.
- Fields: Relationship name, Kind, Owner reference, Relationship note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Relationship operator; crm:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, admin, purchasing. Cross-system target checks simulated membership again.
- Workflow IDs: relationship
- Business boundary: Explicit reference links only. Phone equality never merges identity; CRM does not edit login verification or order recipients and does not expose finance here.
- Evidence: src/crm/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### crm.detail — Relationship workspace

- Purpose: Combine contacts, activities, notes and next action around a relational record.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: relationship; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Add follow-up** (local simulation); inspect context, review, cancel or confirm.
- Fields: Relationship name, Kind, Owner reference, Relationship note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Relationship operator; crm:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, admin, purchasing. Cross-system target checks simulated membership again.
- Workflow IDs: relationship
- Business boundary: Explicit reference links only. Phone equality never merges identity; CRM does not edit login verification or order recipients and does not expose finance here.
- Evidence: src/crm/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### crm.create — New relationship

- Purpose: Create a CRM-owned record; explicit account links remain separate decisions.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Save relationship** (local simulation); inspect context, review, cancel or confirm.
- Fields: Relationship name, Relationship kind, Owner reference, Contact note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Relationship operator; crm:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, admin, purchasing. Cross-system target checks simulated membership again.
- Workflow IDs: relationship
- Business boundary: Explicit reference links only. Phone equality never merges identity; CRM does not edit login verification or order recipients and does not expose finance here.
- Evidence: src/crm/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### crm.contacts — Contact directory

- Purpose: Manage relational contacts while preserving their selected parent relationship.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect contact** (local simulation); inspect context, review, cancel or confirm.
- Fields: Relationship name, Kind, Owner reference, Relationship note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Relationship operator; crm:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, admin, purchasing. Cross-system target checks simulated membership again.
- Workflow IDs: relationship
- Business boundary: Explicit reference links only. Phone equality never merges identity; CRM does not edit login verification or order recipients and does not expose finance here.
- Evidence: src/crm/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### crm.tasks — Tasks & follow-ups

- Purpose: Review due and waiting tasks with valid transitions and current owner context.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: board; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Create follow-up** (local simulation); inspect context, review, cancel or confirm.
- Fields: Relationship name, Kind, Owner reference, Relationship note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Relationship operator; crm:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, admin, purchasing. Cross-system target checks simulated membership again.
- Workflow IDs: relationship
- Business boundary: Explicit reference links only. Phone equality never merges identity; CRM does not edit login verification or order recipients and does not expose finance here.
- Evidence: src/crm/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### crm.activity — Activity timeline

- Purpose: Read chronological calls, meetings and status events without attached order balances.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: timeline; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Log activity** (local simulation); inspect context, review, cancel or confirm.
- Fields: Relationship name, Kind, Owner reference, Relationship note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Relationship operator; crm:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, admin, purchasing. Cross-system target checks simulated membership again.
- Workflow IDs: relationship
- Business boundary: Explicit reference links only. Phone equality never merges identity; CRM does not edit login verification or order recipients and does not expose finance here.
- Evidence: src/crm/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### crm.notes — Relationship notes

- Purpose: Prepare a note with pinning and audit context; no cross-domain identity edits.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: editor; availability: Web only
- Primary interaction: **Save note** (local simulation); inspect context, review, cancel or confirm.
- Fields: Relationship name, Kind, Owner reference, Relationship note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Relationship operator; crm:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, admin, purchasing. Cross-system target checks simulated membership again.
- Workflow IDs: relationship
- Business boundary: Explicit reference links only. Phone equality never merges identity; CRM does not edit login verification or order recipients and does not expose finance here.
- Evidence: src/crm/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### crm.links — Explicit reference links

- Purpose: Inspect account, supplier or commercial identifiers with their authority labels.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review link** (local simulation); inspect context, review, cancel or confirm.
- Fields: Relationship name, Kind, Owner reference, Relationship note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Relationship operator; crm:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, admin, purchasing. Cross-system target checks simulated membership again.
- Workflow IDs: relationship
- Business boundary: Explicit reference links only. Phone equality never merges identity; CRM does not edit login verification or order recipients and does not expose finance here.
- Evidence: src/crm/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### crm.contact-edit — Contact editor

- Purpose: Edit only this relationship contact and prevent incompatible cross-party binding.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Save contact** (local simulation); inspect context, review, cancel or confirm.
- Fields: First name, Last name, Relationship reference, Contact phone. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Relationship operator; crm:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, admin, purchasing. Cross-system target checks simulated membership again.
- Workflow IDs: relationship
- Business boundary: Explicit reference links only. Phone equality never merges identity; CRM does not edit login verification or order recipients and does not expose finance here.
- Evidence: src/crm/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### crm.settings — Follow-up preferences

- Purpose: Review personal reminder preferences without promising external notification delivery.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: form; availability: Web only
- Primary interaction: **Save preference** (local simulation); inspect context, review, cancel or confirm.
- Fields: Reminder channel, Quiet hours, Timezone, Preference note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Relationship operator; crm:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, admin, purchasing. Cross-system target checks simulated membership again.
- Workflow IDs: relationship
- Business boundary: Explicit reference links only. Phone equality never merges identity; CRM does not edit login verification or order recipients and does not expose finance here.
- Evidence: src/crm/systemOperations.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## Discovery

Responsibility: Source observations and non-binding discovery suggestions


### discovery.overview — Discovery lab

- Purpose: Explore source evidence with uncertainty and freshness rather than binding prices.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: discovery; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Start research** (local simulation); inspect context, review, cancel or confirm.
- Fields: Search phrase, Source reference, Observed URL, Analyst note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Source analyst; discovery:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, aywebs-ops. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Source price is not a trusted quote; external availability is not owned stock. Promotion into Catalogue requires independent approval.
- Evidence: src/zsourcing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### discovery.search — Source search

- Purpose: Demonstrate searchable observations and explicit source/category filters without a live provider.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: search; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Search demo evidence** (local simulation); inspect context, review, cancel or confirm.
- Fields: Search phrase, Source reference, Observed URL, Analyst note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Source analyst; discovery:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, aywebs-ops. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Source price is not a trusted quote; external availability is not owned stock. Promotion into Catalogue requires independent approval.
- Evidence: src/zsourcing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### discovery.detail — Observation evidence

- Purpose: Inspect source URL, captured metadata and confidence caveats.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: detail; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Compare observation** (local simulation); inspect context, review, cancel or confirm.
- Fields: Search phrase, Source reference, Observed URL, Analyst note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Source analyst; discovery:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, aywebs-ops. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Source price is not a trusted quote; external availability is not owned stock. Promotion into Catalogue requires independent approval.
- Evidence: src/zsourcing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### discovery.compare — Candidate comparison

- Purpose: Compare observed options without selecting a final commercial quote automatically.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: compare; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Prepare shortlist** (local simulation); inspect context, review, cancel or confirm.
- Fields: Search phrase, Source reference, Observed URL, Analyst note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Source analyst; discovery:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, aywebs-ops. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Source price is not a trusted quote; external availability is not owned stock. Promotion into Catalogue requires independent approval.
- Evidence: src/zsourcing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### discovery.shortlist — Research shortlist

- Purpose: Organize evidence for Catalogue or Commerce review without publishing products.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: gallery; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Add research note** (local simulation); inspect context, review, cancel or confirm.
- Fields: Search phrase, Source reference, Observed URL, Analyst note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Source analyst; discovery:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, aywebs-ops. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Source price is not a trusted quote; external availability is not owned stock. Promotion into Catalogue requires independent approval.
- Evidence: src/zsourcing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### discovery.catalogue-handoff — Definition proposal

- Purpose: Review a proposed definition handoff with duplicate-identity checks assigned to Catalogue.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review handoff** (local simulation); inspect context, review, cancel or confirm.
- Fields: Search phrase, Source reference, Observed URL, Analyst note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Source analyst; discovery:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, aywebs-ops. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Source price is not a trusted quote; external availability is not owned stock. Promotion into Catalogue requires independent approval.
- Evidence: src/zsourcing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### discovery.quote-handoff — Commercial request

- Purpose: Prepare a source-backed commercial inquiry, leaving trusted quote creation in Commerce.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Prepare inquiry** (local simulation); inspect context, review, cancel or confirm.
- Fields: Observation reference, Requested quantity, Source URL, Inquiry note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Source analyst; discovery:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, aywebs-ops. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Source price is not a trusted quote; external availability is not owned stock. Promotion into Catalogue requires independent approval.
- Evidence: src/zsourcing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### discovery.quality — Source quality review

- Purpose: Inspect stale, incomplete and inconsistent evidence instead of silently repairing it.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect evidence** (local simulation); inspect context, review, cancel or confirm.
- Fields: Search phrase, Source reference, Observed URL, Analyst note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Source analyst; discovery:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, aywebs-ops. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Source price is not a trusted quote; external availability is not owned stock. Promotion into Catalogue requires independent approval.
- Evidence: src/zsourcing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### discovery.runs — Research run history

- Purpose: Explain demo query parameters and results provenance for reproducibility.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: timeline; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect run** (local simulation); inspect context, review, cancel or confirm.
- Fields: Search phrase, Source reference, Observed URL, Analyst note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Source analyst; discovery:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, aywebs-ops. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Source price is not a trusted quote; external availability is not owned stock. Promotion into Catalogue requires independent approval.
- Evidence: src/zsourcing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### discovery.reports — Discovery insights

- Purpose: Show illustrative coverage trends and gaps without claiming AI accuracy.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: metrics; availability: Web only
- Primary interaction: **Inspect methodology** (local simulation); inspect context, review, cancel or confirm.
- Fields: Search phrase, Source reference, Observed URL, Analyst note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Source analyst; discovery:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, aywebs-ops. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Source price is not a trusted quote; external availability is not owned stock. Promotion into Catalogue requires independent approval.
- Evidence: src/zsourcing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### discovery.settings — Source policy questions

- Purpose: Review source rights, retention and provider-budget questions before integration.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: editor; availability: Web only
- Primary interaction: **Record question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Search phrase, Source reference, Observed URL, Analyst note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Source analyst; discovery:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, aywebs-ops. Cross-system target checks simulated membership again.
- Workflow IDs: definition
- Business boundary: Source price is not a trusted quote; external availability is not owned stock. Promotion into Catalogue requires independent approval.
- Evidence: src/zsourcing/routes.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## AYWEBS Ops

Responsibility: External shopping execution, source captures and operational exceptions


### aywebs-ops.overview — Execution desk

- Purpose: Prioritize authorized external-shopping instructions and unresolved source exceptions.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: dashboard; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect instruction** (local simulation); inspect context, review, cancel or confirm.
- Fields: Instruction reference, Source URL, Selected variant, Execution note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: External operations agent; aywebs-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, finance, discovery, purchasing, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: 
- Business boundary: Operate only authorized instructions. Capture/source price changes cannot silently replace the agreed order snapshot or imply funds settlement.
- Evidence: client/src/admin/AyWebsPurchaseQueuePage.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### aywebs-ops.queue — Purchase execution queue

- Purpose: View ready, blocked and awaiting-evidence executions without claiming purchase success.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: board; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Open task** (local simulation); inspect context, review, cancel or confirm.
- Fields: Instruction reference, Source URL, Selected variant, Execution note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: External operations agent; aywebs-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, finance, discovery, purchasing, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: 
- Business boundary: Operate only authorized instructions. Capture/source price changes cannot silently replace the agreed order snapshot or imply funds settlement.
- Evidence: client/src/admin/AyWebsPurchaseQueuePage.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### aywebs-ops.detail — Execution workspace

- Purpose: Compare approved instructions with current source variant/price evidence.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: order; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review execution** (local simulation); inspect context, review, cancel or confirm.
- Fields: Instruction reference, Source URL, Selected variant, Execution note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: External operations agent; aywebs-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, finance, discovery, purchasing, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: 
- Business boundary: Operate only authorized instructions. Capture/source price changes cannot silently replace the agreed order snapshot or imply funds settlement.
- Evidence: client/src/admin/AyWebsPurchaseQueuePage.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### aywebs-ops.capture — Capture inspection

- Purpose: Inspect extracted source content alongside an authorized instruction and mark mismatches.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: compare; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Flag mismatch** (local simulation); inspect context, review, cancel or confirm.
- Fields: Instruction reference, Source URL, Selected variant, Execution note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: External operations agent; aywebs-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, finance, discovery, purchasing, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: 
- Business boundary: Operate only authorized instructions. Capture/source price changes cannot silently replace the agreed order snapshot or imply funds settlement.
- Evidence: client/src/admin/AyWebsPurchaseQueuePage.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### aywebs-ops.checklist — Execution checklist

- Purpose: Stage a documented external action with explicit result and evidence requirements.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: receiving; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Stage evidence** (local simulation); inspect context, review, cancel or confirm.
- Fields: Instruction reference, Variant reference, Evidence reference, Result note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: External operations agent; aywebs-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, finance, discovery, purchasing, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: 
- Business boundary: Operate only authorized instructions. Capture/source price changes cannot silently replace the agreed order snapshot or imply funds settlement.
- Evidence: client/src/admin/AyWebsPurchaseQueuePage.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### aywebs-ops.exceptions — Operational exceptions

- Purpose: Escalate unavailable, changed-price and ambiguous-result observations without a duplicate external purchase.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect exception** (local simulation); inspect context, review, cancel or confirm.
- Fields: Instruction reference, Source URL, Selected variant, Execution note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: External operations agent; aywebs-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, finance, discovery, purchasing, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: 
- Business boundary: Operate only authorized instructions. Capture/source price changes cannot silently replace the agreed order snapshot or imply funds settlement.
- Evidence: client/src/admin/AyWebsPurchaseQueuePage.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### aywebs-ops.proof — Receipt evidence

- Purpose: Attach a demonstration receipt reference for later Finance/Commerce verification, not payment confirmation.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Stage evidence** (local simulation); inspect context, review, cancel or confirm.
- Fields: Execution reference, Receipt reference, Observed amount, Currency. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: External operations agent; aywebs-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, finance, discovery, purchasing, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: 
- Business boundary: Operate only authorized instructions. Capture/source price changes cannot silently replace the agreed order snapshot or imply funds settlement.
- Evidence: client/src/admin/AyWebsPurchaseQueuePage.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### aywebs-ops.handoff — Fulfillment handoff

- Purpose: Review execution evidence before Logistics consumes the instruction result.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review handoff** (local simulation); inspect context, review, cancel or confirm.
- Fields: Instruction reference, Source URL, Selected variant, Execution note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: External operations agent; aywebs-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, finance, discovery, purchasing, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: 
- Business boundary: Operate only authorized instructions. Capture/source price changes cannot silently replace the agreed order snapshot or imply funds settlement.
- Evidence: client/src/admin/AyWebsPurchaseQueuePage.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### aywebs-ops.health — Capture health

- Purpose: Read synthetic parser freshness and failure summaries without exposing credentials.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: metrics; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect capture** (local simulation); inspect context, review, cancel or confirm.
- Fields: Instruction reference, Source URL, Selected variant, Execution note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: External operations agent; aywebs-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, finance, discovery, purchasing, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: 
- Business boundary: Operate only authorized instructions. Capture/source price changes cannot silently replace the agreed order snapshot or imply funds settlement.
- Evidence: client/src/admin/AyWebsPurchaseQueuePage.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### aywebs-ops.history — Execution history

- Purpose: Distinguish attempted, observed and reconciled execution events.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: timeline; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect event** (local simulation); inspect context, review, cancel or confirm.
- Fields: Instruction reference, Source URL, Selected variant, Execution note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: External operations agent; aywebs-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, finance, discovery, purchasing, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: 
- Business boundary: Operate only authorized instructions. Capture/source price changes cannot silently replace the agreed order snapshot or imply funds settlement.
- Evidence: client/src/admin/AyWebsPurchaseQueuePage.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### aywebs-ops.settings — Execution safeguards

- Purpose: Document unknown retry/authorization policies before any automatic external effect.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: editor; availability: Web only
- Primary interaction: **Record safeguard question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Instruction reference, Source URL, Selected variant, Execution note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: External operations agent; aywebs-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, finance, discovery, purchasing, logistics. Cross-system target checks simulated membership again.
- Workflow IDs: 
- Business boundary: Operate only authorized instructions. Capture/source price changes cannot silently replace the agreed order snapshot or imply funds settlement.
- Evidence: client/src/admin/AyWebsPurchaseQueuePage.tsx
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## CMS

Responsibility: Editorial content, product references and public media lifecycle


### cms.overview — Editorial studio

- Purpose: Review content by surface with explicit public versus draft visibility.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: cms; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Create editorial draft** (local simulation); inspect context, review, cancel or confirm.
- Fields: Editorial title, Surface, Media reference, Publication date. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Editorial operator; cms:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, platform. Cross-system target checks simulated membership again.
- Workflow IDs: definition, ads
- Business boundary: CMS references products, never owns price or stock. Existing News/Reel, Story expiry and Hero draft/public contracts remain distinct.
- Evidence: src/cms/reels.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### cms.news — News library

- Purpose: Search and review News drafts, scheduled entries and archived content.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Create News draft** (local simulation); inspect context, review, cancel or confirm.
- Fields: Editorial title, Surface, Media reference, Publication date. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Editorial operator; cms:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, platform. Cross-system target checks simulated membership again.
- Workflow IDs: definition, ads
- Business boundary: CMS references products, never owns price or stock. Existing News/Reel, Story expiry and Hero draft/public contracts remain distinct.
- Evidence: src/cms/reels.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### cms.editor — Editorial editor

- Purpose: Prepare text and references with a preview/review distinction and current revision.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: editor; availability: Web only
- Primary interaction: **Save editorial draft** (local simulation); inspect context, review, cancel or confirm.
- Fields: Editorial title, Surface, Media reference, Editorial body. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Editorial operator; cms:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, platform. Cross-system target checks simulated membership again.
- Workflow IDs: definition, ads
- Business boundary: CMS references products, never owns price or stock. Existing News/Reel, Story expiry and Hero draft/public contracts remain distinct.
- Evidence: src/cms/reels.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### cms.reels — Reels studio

- Purpose: Inspect Reel metadata and public-safe references while keeping views/likes read-only.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: gallery; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Create Reel draft** (local simulation); inspect context, review, cancel or confirm.
- Fields: Editorial title, Surface, Media reference, Publication date. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Editorial operator; cms:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, platform. Cross-system target checks simulated membership again.
- Workflow IDs: definition, ads
- Business boundary: CMS references products, never owns price or stock. Existing News/Reel, Story expiry and Hero draft/public contracts remain distinct.
- Evidence: src/cms/reels.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### cms.stories — Stories storyboard

- Purpose: Propose a future story editor while retaining the legacy expiry and editorial JSON contract.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: storyboard; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review storyboard** (local simulation); inspect context, review, cancel or confirm.
- Fields: Editorial title, Surface, Media reference, Publication date. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Editorial operator; cms:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, platform. Cross-system target checks simulated membership again.
- Workflow IDs: definition, ads
- Business boundary: CMS references products, never owns price or stock. Existing News/Reel, Story expiry and Hero draft/public contracts remain distinct.
- Evidence: src/cms/reels.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### cms.hero — Hero publication set

- Purpose: Compare draft and published cards; whole-set publication and async palette work remain a technical gate.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: compare; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review draft set** (local simulation); inspect context, review, cancel or confirm.
- Fields: Editorial title, Surface, Media reference, Publication date. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Editorial operator; cms:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, platform. Cross-system target checks simulated membership again.
- Workflow IDs: definition, ads
- Business boundary: CMS references products, never owns price or stock. Existing News/Reel, Story expiry and Hero draft/public contracts remain distinct.
- Evidence: src/cms/reels.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### cms.media — Media library

- Purpose: Inspect reference ownership, missing/private classification and file availability; no destructive cleanup.
- Visual status: Proposed design — not production UI
- Capability classification: Existing / redesign needed — legacy scope only
- Layout: gallery; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review media reference** (local simulation); inspect context, review, cancel or confirm.
- Fields: Editorial title, Surface, Media reference, Publication date. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Editorial operator; cms:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, platform. Cross-system target checks simulated membership again.
- Workflow IDs: definition, ads
- Business boundary: CMS references products, never owns price or stock. Existing News/Reel, Story expiry and Hero draft/public contracts remain distinct.
- Evidence: src/cms/reels.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### cms.calendar — Publication calendar

- Purpose: Review time windows without conflating a chosen time with an accepted schedule.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: calendar; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review schedule** (local simulation); inspect context, review, cancel or confirm.
- Fields: Editorial title, Surface, Media reference, Publication date. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Editorial operator; cms:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, platform. Cross-system target checks simulated membership again.
- Workflow IDs: definition, ads
- Business boundary: CMS references products, never owns price or stock. Existing News/Reel, Story expiry and Hero draft/public contracts remain distinct.
- Evidence: src/cms/reels.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### cms.review — Publication review

- Purpose: Check content, media, links, dates and independent publish permission before mock confirmation.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review publication** (local simulation); inspect context, review, cancel or confirm.
- Fields: Editorial title, Surface, Media reference, Publication date. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Editorial operator; cms:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, platform. Cross-system target checks simulated membership again.
- Workflow IDs: definition, ads
- Business boundary: CMS references products, never owns price or stock. Existing News/Reel, Story expiry and Hero draft/public contracts remain distinct.
- Evidence: src/cms/reels.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### cms.archive — Archive & expiry

- Purpose: Review each surface lifecycle explicitly; Story EXPIRED is not silently renamed ARCHIVED.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect lifecycle** (local simulation); inspect context, review, cancel or confirm.
- Fields: Editorial title, Surface, Media reference, Publication date. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Editorial operator; cms:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, platform. Cross-system target checks simulated membership again.
- Workflow IDs: definition, ads
- Business boundary: CMS references products, never owns price or stock. Existing News/Reel, Story expiry and Hero draft/public contracts remain distinct.
- Evidence: src/cms/reels.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### cms.settings — Editorial governance

- Purpose: Review publisher, localization and template questions without changing production policy.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: editor; availability: Web only
- Primary interaction: **Record decision question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Editorial title, Surface, Media reference, Publication date. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Editorial operator; cms:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems catalogue, commerce, platform. Cross-system target checks simulated membership again.
- Workflow IDs: definition, ads
- Business boundary: CMS references products, never owns price or stock. Existing News/Reel, Story expiry and Hero draft/public contracts remain distinct.
- Evidence: src/cms/reels.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## Merchant Ops

Responsibility: Future merchant operations boundary — scope not approved


### merchant-ops.overview — Merchant scope review

- Purpose: Explore a future merchant boundary without inventing a working merchant service.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: dashboard; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect scope question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept reference, Business owner, Evidence reference, Open question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; merchant-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, catalogue, finance, admin. Cross-system target checks simulated membership again.
- Workflow IDs: merchant
- Business boundary: Concept only. No merchant onboarding, commission, payout, tenancy or approval policy is assumed to exist or be approved.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### merchant-ops.records — Merchant concepts

- Purpose: Organize hypothetical merchant records clearly marked as design-only evidence.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect concept** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept reference, Business owner, Evidence reference, Open question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; merchant-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, catalogue, finance, admin. Cross-system target checks simulated membership again.
- Workflow IDs: merchant
- Business boundary: Concept only. No merchant onboarding, commission, payout, tenancy or approval policy is assumed to exist or be approved.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### merchant-ops.detail — Merchant concept profile

- Purpose: Review identity, responsibility and relationship questions before any implementation.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: detail; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Add review note** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept reference, Business owner, Evidence reference, Open question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; merchant-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, catalogue, finance, admin. Cross-system target checks simulated membership again.
- Workflow IDs: merchant
- Business boundary: Concept only. No merchant onboarding, commission, payout, tenancy or approval policy is assumed to exist or be approved.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### merchant-ops.intake — Intake concept

- Purpose: Capture an owner-review proposal, not a real merchant application or approval.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Save concept note** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept label, Proposed relationship, Evidence reference, Open question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; merchant-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, catalogue, finance, admin. Cross-system target checks simulated membership again.
- Workflow IDs: merchant
- Business boundary: Concept only. No merchant onboarding, commission, payout, tenancy or approval policy is assumed to exist or be approved.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### merchant-ops.catalogue — Contribution review concept

- Purpose: Evaluate product contribution boundaries without granting Catalogue publication rights.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review option** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept reference, Business owner, Evidence reference, Open question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; merchant-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, catalogue, finance, admin. Cross-system target checks simulated membership again.
- Workflow IDs: merchant
- Business boundary: Concept only. No merchant onboarding, commission, payout, tenancy or approval policy is assumed to exist or be approved.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### merchant-ops.orders — Merchant order visibility concept

- Purpose: Evaluate possible scoped order visibility while leaving access rules undecided.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect option** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept reference, Business owner, Evidence reference, Open question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; merchant-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, catalogue, finance, admin. Cross-system target checks simulated membership again.
- Workflow IDs: merchant
- Business boundary: Concept only. No merchant onboarding, commission, payout, tenancy or approval policy is assumed to exist or be approved.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### merchant-ops.issues — Merchant support concept

- Purpose: Explore issue-routing responsibilities without creating merchant entitlements.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: board; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review issue model** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept reference, Business owner, Evidence reference, Open question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; merchant-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, catalogue, finance, admin. Cross-system target checks simulated membership again.
- Workflow IDs: merchant
- Business boundary: Concept only. No merchant onboarding, commission, payout, tenancy or approval policy is assumed to exist or be approved.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### merchant-ops.settlement — Settlement boundary review

- Purpose: Show an unresolved Finance relationship, not a payout ledger or commission formula.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: reconcile; availability: Web only
- Primary interaction: **Record question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept reference, Business owner, Evidence reference, Open question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; merchant-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, catalogue, finance, admin. Cross-system target checks simulated membership again.
- Workflow IDs: merchant
- Business boundary: Concept only. No merchant onboarding, commission, payout, tenancy or approval policy is assumed to exist or be approved.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### merchant-ops.reports — Merchant reporting concept

- Purpose: Explore necessary measures with unknown data definitions explicitly identified.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: metrics; availability: Web only
- Primary interaction: **Review measure proposal** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept reference, Business owner, Evidence reference, Open question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; merchant-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, catalogue, finance, admin. Cross-system target checks simulated membership again.
- Workflow IDs: merchant
- Business boundary: Concept only. No merchant onboarding, commission, payout, tenancy or approval policy is assumed to exist or be approved.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### merchant-ops.access — Merchant access options

- Purpose: Compare entitlement options without assuming multitenancy or auto memberships.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: matrix; availability: Web only
- Primary interaction: **Record access question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept reference, Business owner, Evidence reference, Open question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; merchant-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, catalogue, finance, admin. Cross-system target checks simulated membership again.
- Workflow IDs: merchant
- Business boundary: Concept only. No merchant onboarding, commission, payout, tenancy or approval policy is assumed to exist or be approved.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### merchant-ops.settings — Owner decision checklist

- Purpose: Collect strategic merchant questions for explicit owner approval.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: editor; availability: Web only
- Primary interaction: **Record owner question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept reference, Business owner, Evidence reference, Open question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; merchant-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems commerce, catalogue, finance, admin. Cross-system target checks simulated membership again.
- Workflow IDs: merchant
- Business boundary: Concept only. No merchant onboarding, commission, payout, tenancy or approval policy is assumed to exist or be approved.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## Ads Ops

Responsibility: Future advertising operations boundary — no live ads integration


### ads-ops.overview — Advertising scope review

- Purpose: Review possible campaign operations while exposing the unapproved boundary.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: dashboard; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect scope** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept name, Proposed objective, Asset reference, Owner question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; ads-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems cms, finance, intelligence, admin. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Concept only. Budgets, billing, ad accounts, audience consent and publishing authority are unapproved; no API, spend or campaign launch is connected.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### ads-ops.campaigns — Campaign concepts

- Purpose: Browse hypothetical campaign briefs without implying ads accounts or delivery capability.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect concept** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept name, Proposed objective, Asset reference, Owner question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; ads-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems cms, finance, intelligence, admin. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Concept only. Budgets, billing, ad accounts, audience consent and publishing authority are unapproved; no API, spend or campaign launch is connected.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### ads-ops.detail — Campaign concept workspace

- Purpose: Separate proposed creative, audience and measurement responsibilities.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: detail; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review brief** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept name, Proposed objective, Asset reference, Owner question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; ads-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems cms, finance, intelligence, admin. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Concept only. Budgets, billing, ad accounts, audience consent and publishing authority are unapproved; no API, spend or campaign launch is connected.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### ads-ops.brief — Campaign brief concept

- Purpose: Prepare a design-only brief; no budget amount or bid is inferred.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Save concept brief** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept name, Proposed objective, CMS asset reference, Owner question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; ads-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems cms, finance, intelligence, admin. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Concept only. Budgets, billing, ad accounts, audience consent and publishing authority are unapproved; no API, spend or campaign launch is connected.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### ads-ops.creative — Creative review concept

- Purpose: Review referenced CMS assets without taking ownership of editorial publication.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: gallery; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review creative option** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept name, Proposed objective, Asset reference, Owner question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; ads-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems cms, finance, intelligence, admin. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Concept only. Budgets, billing, ad accounts, audience consent and publishing authority are unapproved; no API, spend or campaign launch is connected.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### ads-ops.audience — Consent & audience questions

- Purpose: Explore least-data design without defining legal consent or targeting policy.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: matrix; availability: Web only
- Primary interaction: **Record consent question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept name, Proposed objective, Asset reference, Owner question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; ads-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems cms, finance, intelligence, admin. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Concept only. Budgets, billing, ad accounts, audience consent and publishing authority are unapproved; no API, spend or campaign launch is connected.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### ads-ops.experiments — Experiment comparison concept

- Purpose: Compare an illustrative baseline and variation without fabricated performance claims.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: compare; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review hypothesis** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept name, Proposed objective, Asset reference, Owner question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; ads-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems cms, finance, intelligence, admin. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Concept only. Budgets, billing, ad accounts, audience consent and publishing authority are unapproved; no API, spend or campaign launch is connected.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### ads-ops.review — Launch governance concept

- Purpose: Expose missing authority, account, finance and privacy decisions; live launch is unavailable.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Record blocker** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept name, Proposed objective, Asset reference, Owner question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; ads-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems cms, finance, intelligence, admin. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Concept only. Budgets, billing, ad accounts, audience consent and publishing authority are unapproved; no API, spend or campaign launch is connected.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### ads-ops.reports — Measurement concept

- Purpose: Show illustrative measures as unvalidated definitions, not campaign results.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: metrics; availability: Web only
- Primary interaction: **Inspect measure** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept name, Proposed objective, Asset reference, Owner question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; ads-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems cms, finance, intelligence, admin. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Concept only. Budgets, billing, ad accounts, audience consent and publishing authority are unapproved; no API, spend or campaign launch is connected.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### ads-ops.history — Change review concept

- Purpose: Explore an audit trail for proposed ad changes, not a connected provider history.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: timeline; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect proposal** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept name, Proposed objective, Asset reference, Owner question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; ads-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems cms, finance, intelligence, admin. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Concept only. Budgets, billing, ad accounts, audience consent and publishing authority are unapproved; no API, spend or campaign launch is connected.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### ads-ops.settings — Advertising decision checklist

- Purpose: Record owner-reserved budget, billing, scope and integration choices.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed future boundary — owner verification required
- Layout: editor; availability: Web only
- Primary interaction: **Record owner question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Concept name, Proposed objective, Asset reference, Owner question. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Owner reviewer; ads-ops:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems cms, finance, intelligence, admin. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Concept only. Budgets, billing, ad accounts, audience consent and publishing authority are unapproved; no API, spend or campaign launch is connected.
- Evidence: shared/independentSystems.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## Intelligence

Responsibility: Authorized analytical projections and decision support


### intelligence.overview — Analysis workspace

- Purpose: Read cross-domain trends only with source and freshness context.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: metrics; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect analysis** (local simulation); inspect context, review, cancel or confirm.
- Fields: Analysis name, Metric definition, Source domain, Observation note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Analyst; intelligence:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems control, commerce, finance, inventory, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Projections are not transactional truth. Every metric needs a definition, freshness, scope and currency; never overwrite domain facts from a chart.
- Evidence: src/analytics
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### intelligence.reports — Analysis library

- Purpose: Find analytical views by definition and authorized source scope.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: table; availability: Web only
- Primary interaction: **Inspect report** (local simulation); inspect context, review, cancel or confirm.
- Fields: Analysis name, Metric definition, Source domain, Observation note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Analyst; intelligence:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems control, commerce, finance, inventory, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Projections are not transactional truth. Every metric needs a definition, freshness, scope and currency; never overwrite domain facts from a chart.
- Evidence: src/analytics
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### intelligence.detail — Metric detail

- Purpose: Explain a measure, its cohort, excluded data and source timestamps.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: detail; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review definition** (local simulation); inspect context, review, cancel or confirm.
- Fields: Analysis name, Metric definition, Source domain, Observation note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Analyst; intelligence:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems control, commerce, finance, inventory, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Projections are not transactional truth. Every metric needs a definition, freshness, scope and currency; never overwrite domain facts from a chart.
- Evidence: src/analytics
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### intelligence.explore — Exploration canvas

- Purpose: Compare synthetic cohorts while preserving scope and selection context.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: compare; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Compare cohorts** (local simulation); inspect context, review, cancel or confirm.
- Fields: Analysis name, Metric definition, Source domain, Observation note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Analyst; intelligence:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems control, commerce, finance, inventory, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Projections are not transactional truth. Every metric needs a definition, freshness, scope and currency; never overwrite domain facts from a chart.
- Evidence: src/analytics
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### intelligence.funnel — Journey analysis

- Purpose: Analyze separate commercial, payment and fulfillment milestones without inventing causal claims.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: journey; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect milestone** (local simulation); inspect context, review, cancel or confirm.
- Fields: Analysis name, Metric definition, Source domain, Observation note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Analyst; intelligence:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems control, commerce, finance, inventory, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Projections are not transactional truth. Every metric needs a definition, freshness, scope and currency; never overwrite domain facts from a chart.
- Evidence: src/analytics
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### intelligence.quality — Data quality review

- Purpose: Expose missing or stale observations rather than fill gaps with estimated facts.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect gap** (local simulation); inspect context, review, cancel or confirm.
- Fields: Analysis name, Metric definition, Source domain, Observation note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Analyst; intelligence:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems control, commerce, finance, inventory, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Projections are not transactional truth. Every metric needs a definition, freshness, scope and currency; never overwrite domain facts from a chart.
- Evidence: src/analytics
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### intelligence.lineage — Data lineage

- Purpose: Trace a projection to its source owner and read contract.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: tree; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Trace source** (local simulation); inspect context, review, cancel or confirm.
- Fields: Analysis name, Metric definition, Source domain, Observation note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Analyst; intelligence:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems control, commerce, finance, inventory, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Projections are not transactional truth. Every metric needs a definition, freshness, scope and currency; never overwrite domain facts from a chart.
- Evidence: src/analytics
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### intelligence.annotations — Analyst annotations

- Purpose: Attach an interpretive note with an explicit evidence reference and uncertainty.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Save analysis note** (local simulation); inspect context, review, cancel or confirm.
- Fields: Analysis reference, Evidence reference, Observation, Limitation. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Analyst; intelligence:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems control, commerce, finance, inventory, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Projections are not transactional truth. Every metric needs a definition, freshness, scope and currency; never overwrite domain facts from a chart.
- Evidence: src/analytics
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### intelligence.schedules — Report delivery proposal

- Purpose: Explore authorized report delivery without promising a working notification job.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: calendar; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review schedule proposal** (local simulation); inspect context, review, cancel or confirm.
- Fields: Analysis name, Metric definition, Source domain, Observation note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Analyst; intelligence:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems control, commerce, finance, inventory, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Projections are not transactional truth. Every metric needs a definition, freshness, scope and currency; never overwrite domain facts from a chart.
- Evidence: src/analytics
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### intelligence.access — Analytical access scope

- Purpose: Explain restricted measures and masked financial projections by profile.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: matrix; availability: Web only
- Primary interaction: **Review source scope** (local simulation); inspect context, review, cancel or confirm.
- Fields: Analysis name, Metric definition, Source domain, Observation note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Analyst; intelligence:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems control, commerce, finance, inventory, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Projections are not transactional truth. Every metric needs a definition, freshness, scope and currency; never overwrite domain facts from a chart.
- Evidence: src/analytics
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### intelligence.settings — Metric governance

- Purpose: Review definitions and report-retention questions without granting access through an analysis view.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: editor; availability: Web only
- Primary interaction: **Record definition question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Analysis name, Metric definition, Source domain, Observation note. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Analyst; intelligence:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems control, commerce, finance, inventory, discovery. Cross-system target checks simulated membership again.
- Workflow IDs: ads
- Business boundary: Projections are not transactional truth. Every metric needs a definition, freshness, scope and currency; never overwrite domain facts from a chart.
- Evidence: src/analytics
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## Admin

Responsibility: Dedicated identity, membership, session and access governance proposal — owner review required


### admin.overview — Identity governance

- Purpose: Review identity health, explicit memberships and outstanding access decisions, not commercial operations.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: admin; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review access** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.users — Identity directory

- Purpose: Search actual identity concepts and distinguish active account, memberships and sessions.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect identity** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.detail — Identity workspace

- Purpose: Inspect one identity, current system memberships and scoped session history.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: identity; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review membership** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.user-edit — Account profile proposal

- Purpose: Propose administrative account metadata editing without mixing customer recipients or CRM contacts.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: form; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Stage profile proposal** (local simulation); inspect context, review, cancel or confirm.
- Fields: Display name, Professional email, Identity reference, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.memberships — System memberships

- Purpose: List explicit per-system memberships and versions; never preselect all capabilities.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Prepare membership review** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.membership-edit — Membership change

- Purpose: Choose user and system explicitly, review exact operation differences and revocation impact.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: membership; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review membership change** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.roles — Roles & capability matrix

- Purpose: Review per-operation grants as an illustrative model, not a production policy migration.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: matrix; availability: Web only
- Primary interaction: **Review role proposal** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.reviews — Access review campaign

- Purpose: Propose recertification with reviewer scope and explicit retain/revoke outcomes.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review access proposal** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.revocation — Revocation impact review

- Purpose: Explain affected system sessions, current revision and reason before a simulated revocation.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review revocation** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.sessions — Session directory

- Purpose: Inspect system, time, device context and revocation state without exposing tokens or secrets.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect session** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.authentication — Authentication & MFA

- Purpose: Review shared sign-in assurance and proposed step-up design without displaying or replacing secrets.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: security; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review security question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.organization — Organization proposal

- Purpose: Explore organizational grouping without using it to implicitly inherit domain capabilities.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: tree; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Record structure question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.audit — Access audit trail

- Purpose: Inspect actor, scope, reason and result of access changes without commercial data leakage.
- Visual status: Proposed design — not production UI
- Capability classification: Partially implemented — redesigned collection proposed
- Layout: timeline; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect audit event** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.policies — Identity policy questions

- Purpose: Present MFA, delegation, retention and emergency-access options for explicit owner decision.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: editor; availability: Web only
- Primary interaction: **Record owner question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.mobile-access — Mobile access relationship

- Purpose: Explain one identity/multiple interfaces with independent server-side system authorization.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: mobileplan; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Explore mobile proposal** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.notifications — Governance notifications

- Purpose: Review access-change and revoked-session notices with delivery/acknowledgement distinction.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect notice** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### admin.settings — Admin review checklist

- Purpose: Collect strategic sign-offs and keep the mockup separate from permission to implement.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: editor; availability: Web only
- Primary interaction: **Record review decision** (local simulation); inspect context, review, cancel or confirm.
- Fields: Identity reference, System scope, Operation capability, Change reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Identity administrator; admin:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems platform, control, commerce, crm. Cross-system target checks simulated membership again.
- Workflow IDs: relationship, governance, recovery, mobile, merchant
- Business boundary: Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.
- Evidence: src/independent-systems/governance.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## Platform

Responsibility: Technical health, runtime evidence, recovery and operational configuration


### platform.overview — Platform operations

- Purpose: Separate readiness, recovery evidence and active incidents from business dashboards.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: platform; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect runtime** (local simulation); inspect context, review, cancel or confirm.
- Fields: Runtime reference, Evidence reference, Affected scope, Operational reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Platform operator; platform:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin, control, cms, intelligence. Cross-system target checks simulated membership again.
- Workflow IDs: governance, recovery
- Business boundary: Technical access is not financial authority. Never restore old DB over newer transactions; stop sensitive effects, retain receipts and reconcile.
- Evidence: src/server.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### platform.runtime — Runtime identity

- Purpose: Review exact build, configuration provenance and readiness without assuming GitHub equals deployed host.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: detail; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect build evidence** (local simulation); inspect context, review, cancel or confirm.
- Fields: Runtime reference, Evidence reference, Affected scope, Operational reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Platform operator; platform:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin, control, cms, intelligence. Cross-system target checks simulated membership again.
- Workflow IDs: governance, recovery
- Business boundary: Technical access is not financial authority. Never restore old DB over newer transactions; stop sensitive effects, retain receipts and reconcile.
- Evidence: src/server.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### platform.jobs — Jobs & delivery

- Purpose: Inspect attempted versus confirmed external delivery, retry state and reconciliation evidence.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect job** (local simulation); inspect context, review, cancel or confirm.
- Fields: Runtime reference, Evidence reference, Affected scope, Operational reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Platform operator; platform:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin, control, cms, intelligence. Cross-system target checks simulated membership again.
- Workflow IDs: governance, recovery
- Business boundary: Technical access is not financial authority. Never restore old DB over newer transactions; stop sensitive effects, retain receipts and reconcile.
- Evidence: src/server.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### platform.incidents — Incident board

- Purpose: Coordinate containment and recovery tasks without running a destructive action from a card.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: board; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review incident** (local simulation); inspect context, review, cancel or confirm.
- Fields: Runtime reference, Evidence reference, Affected scope, Operational reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Platform operator; platform:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin, control, cms, intelligence. Cross-system target checks simulated membership again.
- Workflow IDs: governance, recovery
- Business boundary: Technical access is not financial authority. Never restore old DB over newer transactions; stop sensitive effects, retain receipts and reconcile.
- Evidence: src/server.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### platform.incident — Incident timeline

- Purpose: Trace observations, operator decisions and pending remediation through time.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: timeline; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Add investigation note** (local simulation); inspect context, review, cancel or confirm.
- Fields: Runtime reference, Evidence reference, Affected scope, Operational reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Platform operator; platform:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin, control, cms, intelligence. Cross-system target checks simulated membership again.
- Workflow IDs: governance, recovery
- Business boundary: Technical access is not financial authority. Never restore old DB over newer transactions; stop sensitive effects, retain receipts and reconcile.
- Evidence: src/server.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### platform.backups — Backup evidence

- Purpose: Review backup consistency, files manifest and verification scope rather than a green backup timestamp alone.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect evidence** (local simulation); inspect context, review, cancel or confirm.
- Fields: Runtime reference, Evidence reference, Affected scope, Operational reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Platform operator; platform:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin, control, cms, intelligence. Cross-system target checks simulated membership again.
- Workflow IDs: governance, recovery
- Business boundary: Technical access is not financial authority. Never restore old DB over newer transactions; stop sensitive effects, retain receipts and reconcile.
- Evidence: src/server.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### platform.restore — Restore rehearsal

- Purpose: Walk through isolated restore and newer-transaction reconciliation; live restore is unavailable.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: review; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Review rehearsal plan** (local simulation); inspect context, review, cancel or confirm.
- Fields: Runtime reference, Evidence reference, Affected scope, Operational reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Platform operator; platform:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin, control, cms, intelligence. Cross-system target checks simulated membership again.
- Workflow IDs: governance, recovery
- Business boundary: Technical access is not financial authority. Never restore old DB over newer transactions; stop sensitive effects, retain receipts and reconcile.
- Evidence: src/server.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### platform.integrations — Integration health

- Purpose: Show provider capability and freshness without revealing keys or making external calls.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: table; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect capability** (local simulation); inspect context, review, cancel or confirm.
- Fields: Runtime reference, Evidence reference, Affected scope, Operational reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Platform operator; platform:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin, control, cms, intelligence. Cross-system target checks simulated membership again.
- Workflow IDs: governance, recovery
- Business boundary: Technical access is not financial authority. Never restore old DB over newer transactions; stop sensitive effects, retain receipts and reconcile.
- Evidence: src/server.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### platform.resources — Capacity & disk

- Purpose: Inspect synthetic resource measures and missing representative workload evidence.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: metrics; availability: Both — mobile task adaptation, not table shrink
- Primary interaction: **Inspect scope** (local simulation); inspect context, review, cancel or confirm.
- Fields: Runtime reference, Evidence reference, Affected scope, Operational reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Platform operator; platform:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin, control, cms, intelligence. Cross-system target checks simulated membership again.
- Workflow IDs: governance, recovery
- Business boundary: Technical access is not financial authority. Never restore old DB over newer transactions; stop sensitive effects, retain receipts and reconcile.
- Evidence: src/server.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### platform.flags — Feature containment

- Purpose: Review feature-off compatibility and current writers without implying data rollback.
- Visual status: Proposed design — not production UI
- Capability classification: Proposed / not implemented
- Layout: matrix; availability: Web only
- Primary interaction: **Review containment proposal** (local simulation); inspect context, review, cancel or confirm.
- Fields: Runtime reference, Evidence reference, Affected scope, Operational reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Platform operator; platform:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin, control, cms, intelligence. Cross-system target checks simulated membership again.
- Workflow IDs: governance, recovery
- Business boundary: Technical access is not financial authority. Never restore old DB over newer transactions; stop sensitive effects, retain receipts and reconcile.
- Evidence: src/server.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### platform.settings — Operational safeguards

- Purpose: Collect retention, recovery target and escalation decisions for owner review.
- Visual status: Proposed design — not production UI
- Capability classification: Requires verification — projection or configuration scope
- Layout: editor; availability: Web only
- Primary interaction: **Record operational question** (local simulation); inspect context, review, cancel or confirm.
- Fields: Runtime reference, Evidence reference, Affected scope, Operational reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: Required fields stay visible with inline errors; no silent correction. References must belong to the selected record and domain. Reason is required for sensitive simulated changes; review before confirmation.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Platform operator; platform:read + current explicit membership; action permission separately checked (illustrative mapping). Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin, control, cms, intelligence. Cross-system target checks simulated membership again.
- Workflow IDs: governance, recovery
- Business boundary: Technical access is not financial authority. Never restore old DB over newer transactions; stop sensitive effects, retain receipts and reconcile.
- Evidence: src/server.ts
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


## Unified Mobile Admin

Responsibility: Proposed mobile interface, not a seventeenth system


### mobile.sign-in — Unified sign-in

- Purpose: Propose one identity entry, then explicitly discover authorized memberships. No real password is collected.
- Visual status: Mobile Admin concept, not existing customer mobile app
- Capability classification: Proposed / not implemented
- Layout: signin; availability: Mobile first
- Primary interaction: **Continue demo** (local simulation); inspect context, review, cancel or confirm.
- Fields: Demo identity, System scope, Evidence reference, Reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: No real credentials or private data. Offline/uncertain state never queues sensitive financial or governance effects.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Assigned operator; Explicit simulated memberships + per-operation permission; same proposed server authority as Web. Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin. Cross-system target checks simulated membership again.
- Workflow IDs: mobile
- Business boundary: Signing in grants no memberships. Native secure storage, passkeys, biometric step-up and push require a separately approved technical contract.
- Evidence: Unified mobile is proposed; existing apps/mobile is the customer app, not this admin app.
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### mobile.home — Your operational brief

- Purpose: Prioritize assigned tasks and authorized summaries, not sixteen miniature dashboards.
- Visual status: Mobile Admin concept, not existing customer mobile app
- Capability classification: Proposed / not implemented
- Layout: home; availability: Mobile first
- Primary interaction: **Open assigned task** (local simulation); inspect context, review, cancel or confirm.
- Fields: Demo identity, System scope, Evidence reference, Reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: No real credentials or private data. Offline/uncertain state never queues sensitive financial or governance effects.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Assigned operator; Explicit simulated memberships + per-operation permission; same proposed server authority as Web. Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin. Cross-system target checks simulated membership again.
- Workflow IDs: mobile
- Business boundary: Signing in grants no memberships. Native secure storage, passkeys, biometric step-up and push require a separately approved technical contract.
- Evidence: Unified mobile is proposed; existing apps/mobile is the customer app, not this admin app.
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### mobile.systems — Authorized systems

- Purpose: Show only simulated memberships; a design-review override never grants runtime access.
- Visual status: Mobile Admin concept, not existing customer mobile app
- Capability classification: Proposed / not implemented
- Layout: systems; availability: Mobile first
- Primary interaction: **Open authorized system** (local simulation); inspect context, review, cancel or confirm.
- Fields: Demo identity, System scope, Evidence reference, Reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: No real credentials or private data. Offline/uncertain state never queues sensitive financial or governance effects.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Assigned operator; Explicit simulated memberships + per-operation permission; same proposed server authority as Web. Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin. Cross-system target checks simulated membership again.
- Workflow IDs: mobile
- Business boundary: Signing in grants no memberships. Native secure storage, passkeys, biometric step-up and push require a separately approved technical contract.
- Evidence: Unified mobile is proposed; existing apps/mobile is the customer app, not this admin app.
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### mobile.inbox — Operational inbox

- Purpose: Separate unread, acknowledgement, delivery failure and actual task completion.
- Visual status: Mobile Admin concept, not existing customer mobile app
- Capability classification: Proposed / not implemented
- Layout: inbox; availability: Mobile first
- Primary interaction: **Inspect notification** (local simulation); inspect context, review, cancel or confirm.
- Fields: Demo identity, System scope, Evidence reference, Reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: No real credentials or private data. Offline/uncertain state never queues sensitive financial or governance effects.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Assigned operator; Explicit simulated memberships + per-operation permission; same proposed server authority as Web. Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin. Cross-system target checks simulated membership again.
- Workflow IDs: mobile
- Business boundary: Signing in grants no memberships. Native secure storage, passkeys, biometric step-up and push require a separately approved technical contract.
- Evidence: Unified mobile is proposed; existing apps/mobile is the customer app, not this admin app.
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### mobile.task — Task detail

- Purpose: Show reference, evidence, current revision and the smallest appropriate mobile action.
- Visual status: Mobile Admin concept, not existing customer mobile app
- Capability classification: Proposed / not implemented
- Layout: task; availability: Mobile first
- Primary interaction: **Review task** (local simulation); inspect context, review, cancel or confirm.
- Fields: Demo identity, System scope, Evidence reference, Reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: No real credentials or private data. Offline/uncertain state never queues sensitive financial or governance effects.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Assigned operator; Explicit simulated memberships + per-operation permission; same proposed server authority as Web. Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin. Cross-system target checks simulated membership again.
- Workflow IDs: mobile
- Business boundary: Signing in grants no memberships. Native secure storage, passkeys, biometric step-up and push require a separately approved technical contract.
- Evidence: Unified mobile is proposed; existing apps/mobile is the customer app, not this admin app.
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### mobile.review — Review & confirmation

- Purpose: Review scoped evidence and a reason before a permitted simulated approval.
- Visual status: Mobile Admin concept, not existing customer mobile app
- Capability classification: Proposed / not implemented
- Layout: review; availability: Mobile first
- Primary interaction: **Confirm demo review** (local simulation); inspect context, review, cancel or confirm.
- Fields: Demo identity, System scope, Evidence reference, Reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: No real credentials or private data. Offline/uncertain state never queues sensitive financial or governance effects.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Assigned operator; Explicit simulated memberships + per-operation permission; same proposed server authority as Web. Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin. Cross-system target checks simulated membership again.
- Workflow IDs: mobile
- Business boundary: Signing in grants no memberships. Native secure storage, passkeys, biometric step-up and push require a separately approved technical contract.
- Evidence: Unified mobile is proposed; existing apps/mobile is the customer app, not this admin app.
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### mobile.scan — Receive / scan concept

- Purpose: Use manual SKU entry as camera fallback; never auto-post a goods receipt on scan.
- Visual status: Mobile Admin concept, not existing customer mobile app
- Capability classification: Proposed / not implemented
- Layout: scan; availability: Mobile first
- Primary interaction: **Stage counted item** (local simulation); inspect context, review, cancel or confirm.
- Fields: Demo identity, System scope, Evidence reference, Reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: No real credentials or private data. Offline/uncertain state never queues sensitive financial or governance effects.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Assigned operator; Explicit simulated memberships + per-operation permission; same proposed server authority as Web. Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin. Cross-system target checks simulated membership again.
- Workflow IDs: mobile
- Business boundary: Signing in grants no memberships. Native secure storage, passkeys, biometric step-up and push require a separately approved technical contract.
- Evidence: Unified mobile is proposed; existing apps/mobile is the customer app, not this admin app.
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### mobile.record — Compact record

- Purpose: Display an object summary and owner-labelled cross-system link with authorization rechecked.
- Visual status: Mobile Admin concept, not existing customer mobile app
- Capability classification: Proposed / not implemented
- Layout: record; availability: Mobile first
- Primary interaction: **Open related system** (local simulation); inspect context, review, cancel or confirm.
- Fields: Demo identity, System scope, Evidence reference, Reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: No real credentials or private data. Offline/uncertain state never queues sensitive financial or governance effects.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Assigned operator; Explicit simulated memberships + per-operation permission; same proposed server authority as Web. Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin. Cross-system target checks simulated membership again.
- Workflow IDs: mobile
- Business boundary: Signing in grants no memberships. Native secure storage, passkeys, biometric step-up and push require a separately approved technical contract.
- Evidence: Unified mobile is proposed; existing apps/mobile is the customer app, not this admin app.
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### mobile.activity — My activity

- Purpose: Read local simulated actions and distinguish uncertain outcomes from accepted transactions.
- Visual status: Mobile Admin concept, not existing customer mobile app
- Capability classification: Proposed / not implemented
- Layout: activity; availability: Mobile first
- Primary interaction: **Inspect result** (local simulation); inspect context, review, cancel or confirm.
- Fields: Demo identity, System scope, Evidence reference, Reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: No real credentials or private data. Offline/uncertain state never queues sensitive financial or governance effects.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Assigned operator; Explicit simulated memberships + per-operation permission; same proposed server authority as Web. Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin. Cross-system target checks simulated membership again.
- Workflow IDs: mobile
- Business boundary: Signing in grants no memberships. Native secure storage, passkeys, biometric step-up and push require a separately approved technical contract.
- Evidence: Unified mobile is proposed; existing apps/mobile is the customer app, not this admin app.
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### mobile.security — Account & sessions

- Purpose: Show current identity and scoped sessions; biometric step-up remains a proposal.
- Visual status: Mobile Admin concept, not existing customer mobile app
- Capability classification: Proposed / not implemented
- Layout: security; availability: Mobile first
- Primary interaction: **Review session** (local simulation); inspect context, review, cancel or confirm.
- Fields: Demo identity, System scope, Evidence reference, Reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: No real credentials or private data. Offline/uncertain state never queues sensitive financial or governance effects.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Assigned operator; Explicit simulated memberships + per-operation permission; same proposed server authority as Web. Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin. Cross-system target checks simulated membership again.
- Workflow IDs: mobile
- Business boundary: Signing in grants no memberships. Native secure storage, passkeys, biometric step-up and push require a separately approved technical contract.
- Evidence: Unified mobile is proposed; existing apps/mobile is the customer app, not this admin app.
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### mobile.denied — Access changed

- Purpose: Clear sensitive context after simulated revocation and preserve a route to safe reauthentication.
- Visual status: Mobile Admin concept, not existing customer mobile app
- Capability classification: Proposed / not implemented
- Layout: denied; availability: Mobile first
- Primary interaction: **Return to sign-in** (local simulation); inspect context, review, cancel or confirm.
- Fields: Demo identity, System scope, Evidence reference, Reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: No real credentials or private data. Offline/uncertain state never queues sensitive financial or governance effects.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Assigned operator; Explicit simulated memberships + per-operation permission; same proposed server authority as Web. Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin. Cross-system target checks simulated membership again.
- Workflow IDs: mobile
- Business boundary: Signing in grants no memberships. Native secure storage, passkeys, biometric step-up and push require a separately approved technical contract.
- Evidence: Unified mobile is proposed; existing apps/mobile is the customer app, not this admin app.
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.


### mobile.web-handoff — Continue securely on Web

- Purpose: Explain why bulk permissions, reconciliation and complex configuration belong on Web. No token-bearing QR is created.
- Visual status: Mobile Admin concept, not existing customer mobile app
- Capability classification: Proposed / not implemented
- Layout: handoff; availability: Mobile first
- Primary interaction: **Open Web design** (local simulation); inspect context, review, cancel or confirm.
- Fields: Demo identity, System scope, Evidence reference, Reason. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.
- Validation: No real credentials or private data. Offline/uncertain state never queues sensitive financial or governance effects.
- States: default, loading, empty, success, warning, error, restricted, unavailable, stale; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.
- Roles / access: Assigned operator; Explicit simulated memberships + per-operation permission; same proposed server authority as Web. Demo personas are not production roles.
- Navigation: system sidebar → this screen; previous/next review links; related systems admin. Cross-system target checks simulated membership again.
- Workflow IDs: mobile
- Business boundary: Signing in grants no memberships. Native secure storage, passkeys, biometric step-up and push require a separately approved technical contract.
- Evidence: Unified mobile is proposed; existing apps/mobile is the customer app, not this admin app.
- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.
