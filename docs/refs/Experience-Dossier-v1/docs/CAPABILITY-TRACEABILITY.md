# Existing capability versus proposed design

The entire delivered UI is a **new design prototype**. Labels below classify its source capability, not the existence of the mock visual or its full feature set. All source findings are static inspection, not deployment or current production acceptance.

## Classification counts (182 Web screens)

- Requires verification — projection or configuration scope: 31
- Proposed / not implemented: 77
- Existing / redesign needed — legacy scope only: 25
- Implemented in source — product list/read capability only: 1
- Partially implemented — redesigned collection proposed: 26
- Proposed future boundary — owner verification required: 22

## Definitions

- **Implemented in source:** narrowly evidenced list/read endpoint; no live-host claim.
- **Partially implemented:** bounded underlying source capability exists, but its proposed consolidated screen/flow is not complete or deployed.
- **Existing / redesign needed:** inspected legacy operation/UI; not a claim of new independent-system cutover.
- **Proposed / not implemented:** new design collection/interaction lacking screen-level implementation proof.
- **Requires verification:** a projection/configuration feature is not sufficiently traced to an equivalent working screen.
- **Future boundary:** Merchant Ops / Ads Ops are explicit strategic proposals, not approved operating models.

## Source evidence and limits

`content/repository-inspection.json` contains 32 inspected input fingerprints, line counts and route evidence where applicable. `content/dossier.json` contains screen-level sources/classifications. Some source references point to a domain module rather than proof of every field; conservative partial/proposed labels are intentional. `src/analytics` is a module-family pointer, not a claim that the proposed Intelligence reports exist.

The independent systems mount is feature-gated; `/workspace` explicitly reports `operationalMigrationComplete: false`. Catalogue/CRM/CMS and Admin have bounded new domain/governance operations, while legacy/public/customer-mobile consumers coexist. Stories/Hero/public layout/publisher cutover remains incomplete. A source command is not permission to publish a redesign or alter runtime policy.

## Historical 56-section transition ledger

The entries below preserve the approved map input, with a **system-level review destination**. This is not a widget-by-widget redesign, removal plan, data migration or approved legacy-route redirect. Production route-specific transition testing remains separate.

| Historical entry | Primary target | Proposed review destination |
|---|---|---|
| dashboard | IS01 | control.overview |
| crm-dashboard | IS08 | crm.overview |
| customers | IS08 | crm.overview |
| crm-parties | IS08 | crm.overview |
| crm-contacts | IS08 | crm.overview |
| crm-activities | IS08 | crm.overview |
| crm-tasks | IS08 | crm.overview |
| crm-issues | IS08 | crm.overview |
| assistant-support | IS08 | crm.overview |
| lens-requests | IS09 | discovery.overview |
| arrival-ingestion | IS07 | logistics.overview |
| orders | IS02 | commerce.overview |
| aywebs-purchases | IS10 | aywebs-ops.overview |
| catalogue-products | IS04 | catalogue.overview |
| catalogue-categories | IS04 | catalogue.overview |
| catalogue-brands | IS04 | catalogue.overview |
| inventory | IS05 | inventory.overview |
| inventory-movements | IS05 | inventory.overview |
| inventory-stocktakes | IS05 | inventory.overview |
| purchasing | IS06 | purchasing.overview |
| purchasing-orders | IS06 | purchasing.overview |
| purchasing-receipts | IS06 | purchasing.overview |
| pricing | IS02 | commerce.overview |
| promos | IS02 | commerce.overview |
| erp-employees | IS15 | admin.overview |
| erp-organization | IS15 | admin.overview |
| reports | IS03 | finance.overview |
| zayrovi-news | IS11 | cms.overview |
| zayrovi-highlights | IS11 | cms.overview |
| news | IS11 | cms.overview |
| magazine-agent | IS11 | cms.overview |
| social | IS11 | cms.overview |
| stories | IS11 | cms.overview |
| hero | IS11 | cms.overview |
| home-featured | IS11 | cms.overview |
| home-sections | IS11 | cms.overview |
| public-nav | IS11 | cms.overview |
| lens-section | IS11 | cms.overview |
| arrivals | IS11 | cms.overview |
| promotions | IS11 | cms.overview |
| interface | IS11 | cms.overview |
| design | IS11 | cms.overview |
| products | IS04 | catalogue.overview |
| brands | IS04 | catalogue.overview |
| users | IS15 | admin.overview |
| erp-permissions | IS15 | admin.overview |
| erp-audit | IS15 | admin.overview |
| audit | IS15 | admin.overview |
| erp-events | IS16 | platform.overview |
| erp-environment | IS16 | platform.overview |
| settings | IS16 | platform.overview |
| assistant | IS14 | intelligence.overview |
| discovery-sources | IS09 | discovery.overview |
| discovery-markets | IS09 | discovery.overview |
| lens-lab | IS09 | discovery.overview |
| ai-discovery | IS14 | intelligence.overview |
