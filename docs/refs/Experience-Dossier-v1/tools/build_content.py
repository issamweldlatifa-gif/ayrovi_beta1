#!/usr/bin/env python3
"""Authored UX screen inventory. Emits local file://-compatible data and screen documentation.
This tool writes only its own design dossier. Never imports or boots ZAYROVI application code.
"""
import json, re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SYSTEMS=[]
def system(key,title,ar,motto,owner,users,links,rule,columns,rows,fields,source,raw):
    idx=len(SYSTEMS)+1
    s=dict(key=key,id=f'IS{idx:02}',title=title,ar=ar,motto=motto,owner=owner,users=users.split('|'),links=links.split('|'),rule=rule,columns=columns.split('|'),rows=[r.split('|') for r in rows],fields=fields.split('|'),source=source,screens=[])
    for line in raw.strip().splitlines():
        slug,name,layout,purpose,action,*specific=line.strip().split('~')
        f=(specific[0].split('|') if specific and specific[0] else s['fields'])
        # Screen-specific evidence: default to proposed, never infer all screens from a domain file.
        known={
          'catalogue': {'products','detail','create','variants','media','taxonomy','attributes','quality','archive','activity'},
          'crm': {'records','detail','create','contacts','tasks','activity','notes','contact-edit'},
          'cms': {'news','reels','review'},
          'admin': {'users','memberships','membership-edit','revocation','sessions','audit'},
        }
        legacy={
          'commerce': {'records','detail','recipients'}, 'finance': {'transactions','detail','proofs','balances'},
          'inventory': {'records','detail','reservations','movements'}, 'purchasing': {'suppliers','detail','create','receipts','receipt'},
          'logistics': {'tracking','detail'}, 'aywebs-ops': {'queue','detail'}, 'cms': {'stories','hero','media'},
          'discovery': {'search','detail'},
        }
        status='Proposed / not implemented'
        if slug in known.get(key,set()): status='Partially implemented — redesigned collection proposed'
        if slug in legacy.get(key,set()): status='Existing / redesign needed — legacy scope only'
        if slug in {'reports','settings','overview'}: status='Requires verification — projection or configuration scope'
        if key in {'merchant-ops','ads-ops'}: status='Proposed future boundary — owner verification required'
        if key=='catalogue' and slug=='products': status='Implemented in source — product list/read capability only'
        s['screens'].append(dict(id=f'{key}.{slug}',slug=slug,title=name,layout=layout,purpose=purpose,action=action,fields=f,implementation=status,visualStatus='Proposed design — not production UI',access=f'{key}:read + current explicit membership; action permission separately checked (illustrative mapping)',validation=['Required fields stay visible with inline errors; no silent correction.','References must belong to the selected record and domain.','Reason is required for sensitive simulated changes; review before confirmation.'],states=['default','loading','empty','success','warning','error','restricted','unavailable','stale'],mobile='Web only' if layout in {'matrix','reconcile','editor'} or slug in {'settings','policies','reports'} else 'Both — mobile task adaptation, not table shrink',role=s['users'][0],dependencies=s['links'],businessRule=rule,source=source))
    SYSTEMS.append(s)

system('control','Control','القيادة','See the whole. Act in the right place.','Authorized management projections, not transactional truth','Operations lead|Executive reader','commerce|intelligence|platform','Aggregates link to their owner. Control cannot mark orders paid, move stock or modify identity.','Signal|Owner|Freshness|State', ['Unassigned fulfillment|Logistics|2 min ago|Needs review','Source queue delay|AYWEBS Ops|7 min ago|Attention','Catalogue completeness|Catalogue|5 min ago|Observed','Reconciliation pending|Finance|8 min ago|Review'], 'View name|Source domain|Reporting period|Responsible team','src/back-office/resources.ts', '''
overview~Operational brief~dashboard~Separate urgent cross-domain signals from contextual management indicators.~Inspect signal
signals~Signal inbox~table~Triage exceptions with owner and last-refreshed timestamp, without accepting the underlying transaction.~Assign review
signal~Signal investigation~detail~Inspect a management signal, its freshness and linked source record.~Open source record
journey~Commercial journey~journey~Trace a reference through separate Order, Payment and Fulfillment lanes.~Trace reference
priorities~Priority review~board~Arrange review work by urgency without changing domain statuses.~Review priority
handoffs~Cross-system handoffs~table~Inspect unacknowledged operational handoffs and responsible domains.~Inspect handoff
brief~Daily brief editor~form~Prepare a management note with explicit source links and caveats.~Save brief~Brief title|Source reference|Audience|Commentary
reports~Management views~metrics~Inspect illustrative trends with scope and data freshness labels.~Inspect definition
activity~Coordination history~timeline~Read who acknowledged a signal and where the next action belongs.~Inspect event
settings~View preferences~form~Configure personal management view density and time range, not global business policy.~Save preferences~Preferred view|Time range|Density|Timezone
access~Projection access~matrix~Explain which domain projections may be viewed under each simulated profile.~Review access
''')
system('commerce','Commerce','التجارة','One agreement. Three distinct lifecycles.','Orders, recipients, trusted quotes and agreed commercial snapshots','Commerce operator|Commercial reviewer','catalogue|inventory|purchasing|finance|logistics|crm','Order, Payment and Fulfillment are separate. A deposit is not full payment; fees, deposit rates and procurement conditions remain approved-policy inputs.','Order / quote|Customer reference|Payment|Fulfillment', ['ORD-DEMO-1042|REL-DEMO-21|Partial · 30 TND|Unassigned','ORD-DEMO-1043|REL-DEMO-22|Unconfirmed|On hold','QTE-DEMO-307|REL-DEMO-23|Not applicable|Not started','ORD-DEMO-1044|REL-DEMO-24|Confirmed|Packing'], 'Order reference|Recipient name|Recipient phone|Recipient address','client/src/admin/AdminApp.tsx', '''
overview~Commerce desk~dashboard~Prioritize quotes, order exceptions and fulfillment readiness without conflating their states.~Open order
records~Orders~table~Search order references and filter commercial, payment and fulfillment lanes independently.~Create draft order
detail~Order workspace~order~Review agreed line snapshots, recipient contact and linked payment/fulfillment facts.~Review change
quote~Quote builder~form~Prepare a trusted quotation from source evidence; unresolved fees are left undecided.~Preview quote~Quote reference|Product reference|Agreed amount TND|Validity date
quote-review~Quote review~review~Compare source observations with the proposed agreement before owner-authorized acceptance.~Review quotation
recipients~Order recipient contact~form~Edit only the recipient for the selected order, never login identity or CRM profile.~Review recipient edit~Order reference|Recipient name|Recipient phone|Recipient address
payment-view~Deposit & remaining balance~reconcile~Read amount due, confirmed cash and remaining balance in the agreement currency.~Open Finance review
procurement~Procurement eligibility~review~Show approved-condition evidence or an explicit policy blocker before purchasing handoff.~Review evidence
fulfillment~Fulfillment requests~board~Prepare authorized instructions for Logistics without interpreting partial payment as complete settlement.~Review handoff
exceptions~Commercial exceptions~table~Inspect cancellation, unavailable-source and price-change exceptions while preserving prior agreements.~Inspect exception
policies~Policy questions~editor~Document unanswered fee, deposit and validity decisions without inventing defaults.~Record owner question
''')
system('finance','Finance','المالية','Evidence before settlement.','Collection, financial movements, review and reconciliation','Finance reviewer|Finance reader','commerce|purchasing|admin','Illustrative TND values only: agreement 100, confirmed paid 30, remaining 70. Refund decision is not executed cash; account FK review stays open.','Movement|Agreement reference|Amount / currency|Review', ['PAY-DEMO-018|ORD-DEMO-1042|30.000 TND|Confirmed','PROOF-DEMO-19|ORD-DEMO-1043|Unknown|Needs review','REF-DEMO-007|ORD-DEMO-1038|Decision only|Not executed','RECON-DEMO-04|Statement example|0.000 difference|Matched'], 'Movement reference|Order reference|Amount TND|Evidence reference','src/finance/routes.ts', '''
overview~Financial review desk~dashboard~Surface unreviewed evidence and reconciliation exceptions rather than a decorative revenue total.~Inspect movement
transactions~Transaction register~table~Find confirmed movements with immutable provenance and a consistent currency scope.~Inspect transaction
detail~Movement evidence~detail~Inspect movement references, review context and linked Commerce agreement without rewriting order terms.~Review evidence
proofs~Payment evidence queue~review~Compare submitted proof and an expected agreement before a permitted confirmation.~Review proof
collection~Collection review form~form~Demonstrate evidence capture without contacting a gateway or posting a payment.~Stage review~Order reference|Amount TND|Evidence reference|Review reason
reconciliation~Reconciliation workspace~reconcile~Compare statement and internal movement examples; matching is separate from cash creation.~Preview match
refunds~Refund review~review~Distinguish request, decision and executed movement; never label a decision as money returned.~Review refund evidence
balances~Remaining balances~table~Read outstanding amounts by currency without automatically allocating or converting them.~Open agreement
closing~Period review~editor~Review completeness and unresolved items without introducing an unapproved chart of accounts.~Record review note
reports~Financial reports~metrics~Show sourced per-currency summaries and explicit exclusions; no invented accounting policy.~Inspect report scope
schema-review~Account relationship review~detail~Keep order_refunds.account_id and migration prerequisites visible to the reviewer.~Open decision record
''')
system('catalogue','Catalogue','الكتالوج','Define once. Reference everywhere.','Canonical definitions, taxonomy, attributes, variants and media references','Catalogue editor|Publication reviewer','commerce|inventory|cms|discovery','Definitions only: no owned stock, reservation, final price or quote authority. Write, approve and archive are independent permissions.','Product / SKU|Completeness|Variants|Definition state', ['PRD-DEMO-204 · Studio tote|92% illustrative|3 variants|Draft','PRD-DEMO-205 · Runner 02|Complete|6 variants|Active','PRD-DEMO-206 · Linen shirt|Missing media|4 variants|Draft','PRD-DEMO-207 · Desk light|Complete|2 variants|Archived'], 'Product name|Category reference|Brand reference|Definition description','src/catalogue/systemOperations.ts', '''
overview~Definition studio~catalogue~Focus on incomplete product definitions and editorial readiness, not price or inventory.~Create definition
products~Product library~gallery~Browse definitions with media, SKU and completeness filters; switch to detailed record review.~Create definition
detail~Product definition~product~Inspect definition, variant identities, media references and consumers in one record.~Edit definition
create~New definition~form~Create a definition draft with stable identity and declared attributes only.~Save draft~Product name|Category reference|Brand reference|Definition description
variants~Variant matrix~matrix~Compare SKU, barcode and specification combinations without editing quantities or prices.~Review variant~SKU|Barcode|Size|Colour
media~Media references~gallery~Inspect public-safe references, primary selection and missing media without deleting private files.~Add media reference
taxonomy~Taxonomy tree~tree~Explore category hierarchy and detect changes that affect mirrored consumer labels.~Review category
attributes~Attribute dictionary~table~Review declared attribute types, targets and allowed metadata edits without changing used types silently.~Inspect attribute
quality~Definition approval~review~Check completeness, reference validity and current revision before an independent approval action.~Review approval
archive~Archive impact~review~Preview dependent content and retained order snapshots before archival, not physical deletion.~Review archive
activity~Definition history~timeline~Trace edits, approvals, archival and mirror changes without losing stable identifiers.~Inspect revision
''')
system('inventory','Inventory','المخزون','Every quantity has a movement.','Owned quantities, reservations and inventory movements','Stock operator|Stock reviewer','catalogue|purchasing|commerce|logistics','External source availability is not owned stock. Receiving and adjustments need explicit audited operations; no silent quantity overwrite.','SKU|Owned|Reserved|Available', ['SKU-DEMO-TOTE-M|24 units|6 units|18 units','SKU-DEMO-RUN-42|12 units|4 units|8 units','SKU-DEMO-SHIRT-L|8 units|8 units|0 units','SKU-DEMO-LAMP-BK|5 units|0 units|5 units'], 'SKU reference|Location|Quantity units|Movement reason','src/inventory/routes.ts', '''
overview~Stock operations~stock~Find reservation pressure and pending movement evidence at a glance.~Inspect SKU
records~Stock by SKU~table~Compare owned, reserved and available quantities without source-availability confusion.~Inspect stock
detail~SKU stock ledger~detail~Review stock position, reservations and chronological movement evidence.~Inspect movement
reservations~Reservation queue~board~Trace authorized order-linked reservations and their expiry or release state.~Review reservation
movements~Movement journal~timeline~Inspect inbound, outbound and corrective movement provenance.~Inspect movement
receiving~Inbound handoff~review~Read accepted Purchasing receipt evidence before Inventory posting design review.~Review receipt
count~Stock count~form~Enter a counted quantity with location and explanation; no automatic adjustment is implied.~Stage count~SKU reference|Location|Counted quantity|Count note
variance~Count variance review~reconcile~Compare expected and counted quantities before an independently authorized correction.~Review variance
locations~Location directory~tree~Navigate proposed stock locations and flagged configuration questions.~Inspect location
reports~Availability & aging~metrics~Inspect illustrative pressure/aging summaries with definition and freshness labels.~Inspect metric
settings~Inventory controls~editor~Review reservation and count policy questions without inventing stock rules.~Record policy question
''')
system('purchasing','Purchasing','المشتريات','From authorized need to verified receipt.','Suppliers, purchase orders and controlled goods receipts','Purchasing operator|Receiving reviewer','catalogue|inventory|commerce|finance|logistics','Procurement follows approved conditions, not an inferred deposit percentage. Receipt acceptance and Inventory movements are related but distinct.','Purchase / supplier|Source need|Expected|State', ['PO-DEMO-061 · Atelier North|ORD-DEMO-1042|12 units|Review','PO-DEMO-062 · Studio Supply|ORD-DEMO-1039|8 units|Ordered','GR-DEMO-033 · Atelier North|PO-DEMO-060|4 of 5 units|Variance','SUP-DEMO-08 · Studio Supply|Verified reference|Not applicable|Active'], 'Supplier reference|Purchase reference|Product / SKU reference|Requested quantity','src/purchasing/routes.ts', '''
overview~Purchasing desk~dashboard~Prioritize approved needs, supplier responses and receipt exceptions.~Review need
needs~Procurement needs~table~Read Commerce-approved requirements with evidence and unresolved-condition blockers.~Inspect need
suppliers~Supplier directory~table~Find supplier references and contact context without merging them into CRM identities.~Inspect supplier
detail~Purchase order workspace~order~Read ordered lines, approved terms and expected receipt references.~Review purchase order
create~Draft purchase order~form~Prepare supplier and SKU requirements while leaving commercial terms explicitly subject to review.~Save draft~Supplier reference|Need reference|SKU reference|Requested quantity
review~Purchase authorization~review~Check current need, supplier and policy evidence before a simulated authorized decision.~Review authorization
receipts~Receiving worklist~table~Find expected and partial receipts with quantity variance indicators.~Open receipt
receipt~Receive goods~receiving~Enter accepted quantities against a purchase reference, with explicit variance handling.~Stage receipt~Purchase reference|SKU reference|Received quantity|Variance reason
variance~Receipt variance~reconcile~Review shortages, excess or damage before Inventory handoff.~Review variance
handoffs~Inventory handoffs~table~Inspect receipt-to-stock posting acknowledgement and failure states.~Inspect handoff
reports~Supplier & receipt analysis~metrics~Review illustrative lead times and exception trends without supplier scoring policy assumptions.~Inspect definition
''')
system('logistics','Logistics','اللوجستيك','Fulfillment is its own journey.','Fulfillment operations, shipment instructions and tracking','Fulfillment operator|Logistics supervisor','commerce|inventory|purchasing|crm','Delivery state does not prove payment. No fee, refund or procurement policy is inferred from shipment tracking.','Shipment / fulfillment|Destination|Milestone|Exception', ['FUL-DEMO-441|Tunis|Ready to pick|None','SHP-DEMO-442|Sfax|In transit|Carrier update late','SHP-DEMO-443|Sousse|Delivery attempt|Address clarification','RET-DEMO-21|Tunis|Return requested|Review required'], 'Fulfillment reference|Order reference|Carrier reference|Handling note','src/shipping/dhlRoutes.ts', '''
overview~Fulfillment control~fulfillment~Review fulfillment milestones and exceptions separately from money collection.~Open fulfillment
records~Fulfillment queue~board~Inspect ready, picking and packing work with explicit Commerce instructions.~Inspect task
detail~Shipment workspace~detail~Read parcel, tracking and instruction evidence without changing an order agreement.~Review handling
pick~Pick & pack checklist~receiving~Demonstrate SKU verification and packing evidence with a manual fallback to scanning.~Stage check~Fulfillment reference|SKU reference|Checked quantity|Packing note
dispatch~Dispatch review~review~Check package evidence and authorized instructions before recording a simulated handoff.~Review dispatch
tracking~Tracking timeline~timeline~Trace provider-sourced events and expose delayed/unknown observations clearly.~Inspect event
exceptions~Delivery exceptions~table~Route address, missed-delivery and carrier incidents to responsible teams.~Inspect exception
address~Address clarification~form~Propose an order-recipient clarification for Commerce approval, not an identity edit.~Prepare clarification~Order reference|Recipient address proposal|Evidence reference|Clarification reason
returns~Return coordination~review~Separate physical return handling from Finance refund decision/execution.~Review return
reports~Delivery performance~metrics~Inspect synthetic transit and exception summaries with carrier freshness context.~Inspect measure
settings~Carrier configuration review~editor~Review integration responsibility and credential-handling design, never display secrets.~Record question
''')
system('crm','CRM','العلاقات','Context, continuity, and the next action.','Relationships, contacts, activities, notes and follow-ups','Relationship operator|CRM reviewer','commerce|admin|purchasing','Explicit reference links only. Phone equality never merges identity; CRM does not edit login verification or order recipients and does not expose finance here.','Relationship|Next action|Owner|Relationship state', ['REL-DEMO-21 · Nour Ben Ali|Call tomorrow|Salma|Prospect','REL-DEMO-22 · Atelier Zed|Review contact|Youssef|Active','REL-DEMO-23 · Lina H.|Follow-up due|Salma|Active','REL-DEMO-24 · Studio M|No action yet|Unassigned|Prospect'], 'Relationship name|Kind|Owner reference|Relationship note','src/crm/systemOperations.ts', '''
overview~Relationship desk~crm~Make overdue follow-ups and relationship context visible without financial leakage.~Create relationship
records~Relationships~table~Find people and organizations through explicit records, not implicit phone identity.~Create relationship
detail~Relationship workspace~relationship~Combine contacts, activities, notes and next action around a relational record.~Add follow-up
create~New relationship~form~Create a CRM-owned record; explicit account links remain separate decisions.~Save relationship~Relationship name|Relationship kind|Owner reference|Contact note
contacts~Contact directory~table~Manage relational contacts while preserving their selected parent relationship.~Inspect contact
tasks~Tasks & follow-ups~board~Review due and waiting tasks with valid transitions and current owner context.~Create follow-up
activity~Activity timeline~timeline~Read chronological calls, meetings and status events without attached order balances.~Log activity
notes~Relationship notes~editor~Prepare a note with pinning and audit context; no cross-domain identity edits.~Save note
links~Explicit reference links~table~Inspect account, supplier or commercial identifiers with their authority labels.~Review link
contact-edit~Contact editor~form~Edit only this relationship contact and prevent incompatible cross-party binding.~Save contact~First name|Last name|Relationship reference|Contact phone
settings~Follow-up preferences~form~Review personal reminder preferences without promising external notification delivery.~Save preference~Reminder channel|Quiet hours|Timezone|Preference note
''')
system('discovery','Discovery','الاستكشاف','Evidence, not a promise.','Source observations and non-binding discovery suggestions','Source analyst|Catalogue reviewer','catalogue|commerce|aywebs-ops','Source price is not a trusted quote; external availability is not owned stock. Promotion into Catalogue requires independent approval.','Observation|Source|Evidence age|Confidence', ['OBS-DEMO-771 · Linen tote|Source A|15 min|Needs verification','OBS-DEMO-772 · Runner|Source B|2 h|Illustrative match','OBS-DEMO-773 · Desk lamp|Source A|1 d|Stale evidence','OBS-DEMO-774 · Shirt|Source C|Unknown|Unverified'], 'Search phrase|Source reference|Observed URL|Analyst note','src/zsourcing/routes.ts', '''
overview~Discovery lab~discovery~Explore source evidence with uncertainty and freshness rather than binding prices.~Start research
search~Source search~search~Demonstrate searchable observations and explicit source/category filters without a live provider.~Search demo evidence
detail~Observation evidence~detail~Inspect source URL, captured metadata and confidence caveats.~Compare observation
compare~Candidate comparison~compare~Compare observed options without selecting a final commercial quote automatically.~Prepare shortlist
shortlist~Research shortlist~gallery~Organize evidence for Catalogue or Commerce review without publishing products.~Add research note
catalogue-handoff~Definition proposal~review~Review a proposed definition handoff with duplicate-identity checks assigned to Catalogue.~Review handoff
quote-handoff~Commercial request~form~Prepare a source-backed commercial inquiry, leaving trusted quote creation in Commerce.~Prepare inquiry~Observation reference|Requested quantity|Source URL|Inquiry note
quality~Source quality review~table~Inspect stale, incomplete and inconsistent evidence instead of silently repairing it.~Inspect evidence
runs~Research run history~timeline~Explain demo query parameters and results provenance for reproducibility.~Inspect run
reports~Discovery insights~metrics~Show illustrative coverage trends and gaps without claiming AI accuracy.~Inspect methodology
settings~Source policy questions~editor~Review source rights, retention and provider-budget questions before integration.~Record question
''')
system('aywebs-ops','AYWEBS Ops','عمليات AYWEBS','Execute instructions. Surface exceptions.','External shopping execution, source captures and operational exceptions','External operations agent|AYWEBS supervisor','commerce|finance|discovery|purchasing|logistics','Operate only authorized instructions. Capture/source price changes cannot silently replace the agreed order snapshot or imply funds settlement.','Execution item|Instruction reference|Capture health|State', ['EXEC-DEMO-91|ORD-DEMO-1042|Fresh evidence|Needs review','EXEC-DEMO-92|ORD-DEMO-1043|Variant mismatch|Blocked','CAP-DEMO-08|Source A|Parser warning|Inspection','EXEC-DEMO-93|ORD-DEMO-1044|Receipt reference|Awaiting handoff'], 'Instruction reference|Source URL|Selected variant|Execution note','client/src/admin/AyWebsPurchaseQueuePage.tsx', '''
overview~Execution desk~dashboard~Prioritize authorized external-shopping instructions and unresolved source exceptions.~Inspect instruction
queue~Purchase execution queue~board~View ready, blocked and awaiting-evidence executions without claiming purchase success.~Open task
detail~Execution workspace~order~Compare approved instructions with current source variant/price evidence.~Review execution
capture~Capture inspection~compare~Inspect extracted source content alongside an authorized instruction and mark mismatches.~Flag mismatch
checklist~Execution checklist~receiving~Stage a documented external action with explicit result and evidence requirements.~Stage evidence~Instruction reference|Variant reference|Evidence reference|Result note
exceptions~Operational exceptions~table~Escalate unavailable, changed-price and ambiguous-result observations without a duplicate external purchase.~Inspect exception
proof~Receipt evidence~form~Attach a demonstration receipt reference for later Finance/Commerce verification, not payment confirmation.~Stage evidence~Execution reference|Receipt reference|Observed amount|Currency
handoff~Fulfillment handoff~review~Review execution evidence before Logistics consumes the instruction result.~Review handoff
health~Capture health~metrics~Read synthetic parser freshness and failure summaries without exposing credentials.~Inspect capture
history~Execution history~timeline~Distinguish attempted, observed and reconciled execution events.~Inspect event
settings~Execution safeguards~editor~Document unknown retry/authorization policies before any automatic external effect.~Record safeguard question
''')
system('cms','CMS','المحتوى','Draft with intent. Publish with authority.','Editorial content, product references and public media lifecycle','Editorial operator|Publisher','catalogue|commerce|platform','CMS references products, never owns price or stock. Existing News/Reel, Story expiry and Hero draft/public contracts remain distinct.','Content|Surface|Editorial state|Schedule', ['NEWS-DEMO-42 · Studio notes|News|Draft|Not scheduled','REEL-DEMO-17 · Material story|Reels|Published|29 Nov · 14:00','STORY-DEMO-18 · New arrivals|Stories|Scheduled|30 Nov · 09:00','HERO-DEMO-03 · Winter edit|Hero|Draft changes|Not live'], 'Editorial title|Surface|Media reference|Publication date','src/cms/reels.ts', '''
overview~Editorial studio~cms~Review content by surface with explicit public versus draft visibility.~Create editorial draft
news~News library~table~Search and review News drafts, scheduled entries and archived content.~Create News draft
editor~Editorial editor~editor~Prepare text and references with a preview/review distinction and current revision.~Save editorial draft~Editorial title|Surface|Media reference|Editorial body
reels~Reels studio~gallery~Inspect Reel metadata and public-safe references while keeping views/likes read-only.~Create Reel draft
stories~Stories storyboard~storyboard~Propose a future story editor while retaining the legacy expiry and editorial JSON contract.~Review storyboard
hero~Hero publication set~compare~Compare draft and published cards; whole-set publication and async palette work remain a technical gate.~Review draft set
media~Media library~gallery~Inspect reference ownership, missing/private classification and file availability; no destructive cleanup.~Review media reference
calendar~Publication calendar~calendar~Review time windows without conflating a chosen time with an accepted schedule.~Review schedule
review~Publication review~review~Check content, media, links, dates and independent publish permission before mock confirmation.~Review publication
archive~Archive & expiry~table~Review each surface lifecycle explicitly; Story EXPIRED is not silently renamed ARCHIVED.~Inspect lifecycle
settings~Editorial governance~editor~Review publisher, localization and template questions without changing production policy.~Record decision question
''')
system('merchant-ops','Merchant Ops','عمليات التجار','A reserved boundary, made reviewable.','Future merchant operations boundary — scope not approved','Owner reviewer|Future merchant operator','commerce|catalogue|finance|admin','Concept only. No merchant onboarding, commission, payout, tenancy or approval policy is assumed to exist or be approved.','Concept item|Owner question|Evidence|Review state', ['MER-CONCEPT-01|Merchant identity owner?|Missing decision|Unvalidated','MER-CONCEPT-02|Catalogue contribution rights?|Missing contract|Unvalidated','MER-CONCEPT-03|Settlement responsibility?|Finance review|Unvalidated','MER-CONCEPT-04|Tenant isolation model?|Security review|Unvalidated'], 'Concept reference|Business owner|Evidence reference|Open question','shared/independentSystems.ts', '''
overview~Merchant scope review~dashboard~Explore a future merchant boundary without inventing a working merchant service.~Inspect scope question
records~Merchant concepts~table~Organize hypothetical merchant records clearly marked as design-only evidence.~Inspect concept
detail~Merchant concept profile~detail~Review identity, responsibility and relationship questions before any implementation.~Add review note
intake~Intake concept~form~Capture an owner-review proposal, not a real merchant application or approval.~Save concept note~Concept label|Proposed relationship|Evidence reference|Open question
catalogue~Contribution review concept~review~Evaluate product contribution boundaries without granting Catalogue publication rights.~Review option
orders~Merchant order visibility concept~table~Evaluate possible scoped order visibility while leaving access rules undecided.~Inspect option
issues~Merchant support concept~board~Explore issue-routing responsibilities without creating merchant entitlements.~Review issue model
settlement~Settlement boundary review~reconcile~Show an unresolved Finance relationship, not a payout ledger or commission formula.~Record question
reports~Merchant reporting concept~metrics~Explore necessary measures with unknown data definitions explicitly identified.~Review measure proposal
access~Merchant access options~matrix~Compare entitlement options without assuming multitenancy or auto memberships.~Record access question
settings~Owner decision checklist~editor~Collect strategic merchant questions for explicit owner approval.~Record owner question
''')
system('ads-ops','Ads Ops','عمليات الإعلانات','Separate creative intent from spending authority.','Future advertising operations boundary — no live ads integration','Owner reviewer|Future campaign reviewer','cms|finance|intelligence|admin','Concept only. Budgets, billing, ad accounts, audience consent and publishing authority are unapproved; no API, spend or campaign launch is connected.','Concept campaign|Objective question|Asset owner|Review state', ['ADS-CONCEPT-01|Awareness measurement?|CMS|Unvalidated','ADS-CONCEPT-02|Consent scope?|Admin review|Unvalidated','ADS-CONCEPT-03|Billing authority?|Finance|Unvalidated','ADS-CONCEPT-04|Experiment definition?|Intelligence|Unvalidated'], 'Concept name|Proposed objective|Asset reference|Owner question','shared/independentSystems.ts', '''
overview~Advertising scope review~dashboard~Review possible campaign operations while exposing the unapproved boundary.~Inspect scope
campaigns~Campaign concepts~table~Browse hypothetical campaign briefs without implying ads accounts or delivery capability.~Inspect concept
detail~Campaign concept workspace~detail~Separate proposed creative, audience and measurement responsibilities.~Review brief
brief~Campaign brief concept~form~Prepare a design-only brief; no budget amount or bid is inferred.~Save concept brief~Concept name|Proposed objective|CMS asset reference|Owner question
creative~Creative review concept~gallery~Review referenced CMS assets without taking ownership of editorial publication.~Review creative option
audience~Consent & audience questions~matrix~Explore least-data design without defining legal consent or targeting policy.~Record consent question
experiments~Experiment comparison concept~compare~Compare an illustrative baseline and variation without fabricated performance claims.~Review hypothesis
review~Launch governance concept~review~Expose missing authority, account, finance and privacy decisions; live launch is unavailable.~Record blocker
reports~Measurement concept~metrics~Show illustrative measures as unvalidated definitions, not campaign results.~Inspect measure
history~Change review concept~timeline~Explore an audit trail for proposed ad changes, not a connected provider history.~Inspect proposal
settings~Advertising decision checklist~editor~Record owner-reserved budget, billing, scope and integration choices.~Record owner question
''')
system('intelligence','Intelligence','التحليل','Explain the number before the conclusion.','Authorized analytical projections and decision support','Analyst|Management reader','control|commerce|finance|inventory|discovery','Projections are not transactional truth. Every metric needs a definition, freshness, scope and currency; never overwrite domain facts from a chart.','Analysis|Source domains|Freshness|Definition', ['ANL-DEMO-01 · Journey health|Commerce / Logistics|5 min|Illustrative','ANL-DEMO-02 · Stock pressure|Inventory|8 min|Review required','ANL-DEMO-03 · Source coverage|Discovery|20 min|Illustrative','ANL-DEMO-04 · Collection scope|Finance|Unknown|Restricted'], 'Analysis name|Metric definition|Source domain|Observation note','src/analytics', '''
overview~Analysis workspace~metrics~Read cross-domain trends only with source and freshness context.~Inspect analysis
reports~Analysis library~table~Find analytical views by definition and authorized source scope.~Inspect report
detail~Metric detail~detail~Explain a measure, its cohort, excluded data and source timestamps.~Review definition
explore~Exploration canvas~compare~Compare synthetic cohorts while preserving scope and selection context.~Compare cohorts
funnel~Journey analysis~journey~Analyze separate commercial, payment and fulfillment milestones without inventing causal claims.~Inspect milestone
quality~Data quality review~table~Expose missing or stale observations rather than fill gaps with estimated facts.~Inspect gap
lineage~Data lineage~tree~Trace a projection to its source owner and read contract.~Trace source
annotations~Analyst annotations~form~Attach an interpretive note with an explicit evidence reference and uncertainty.~Save analysis note~Analysis reference|Evidence reference|Observation|Limitation
schedules~Report delivery proposal~calendar~Explore authorized report delivery without promising a working notification job.~Review schedule proposal
access~Analytical access scope~matrix~Explain restricted measures and masked financial projections by profile.~Review source scope
settings~Metric governance~editor~Review definitions and report-retention questions without granting access through an analysis view.~Record definition question
''')
system('admin','Admin','الإدارة','One identity. Explicit authority.','Dedicated identity, membership, session and access governance proposal — owner review required','Identity administrator|Access reviewer|Read-only auditor','platform|control|commerce|crm','Admin does not become an all-domain super-dashboard. Presence in one interface grants no system or operation access. Strategic identity/policy changes require owner approval.','Identity / access item|System scope|Privileges|State', ['USR-DEMO-01 · Salma Mansour|Catalogue / CRM|Edit only|Active','MEM-DEMO-02 · Youssef|Purchasing / Inventory|Review scoped|Active','SES-DEMO-08 · iOS device|CMS only|Read only|Revoked','REV-DEMO-04 · Access review|Administration|Review only|Proposed'], 'Identity reference|System scope|Operation capability|Change reason','src/independent-systems/governance.ts', '''
overview~Identity governance~admin~Review identity health, explicit memberships and outstanding access decisions, not commercial operations.~Review access
users~Identity directory~table~Search actual identity concepts and distinguish active account, memberships and sessions.~Inspect identity
detail~Identity workspace~identity~Inspect one identity, current system memberships and scoped session history.~Review membership
user-edit~Account profile proposal~form~Propose administrative account metadata editing without mixing customer recipients or CRM contacts.~Stage profile proposal~Display name|Professional email|Identity reference|Change reason
memberships~System memberships~table~List explicit per-system memberships and versions; never preselect all capabilities.~Prepare membership review
membership-edit~Membership change~membership~Choose user and system explicitly, review exact operation differences and revocation impact.~Review membership change~Identity reference|System scope|Operation capability|Change reason
roles~Roles & capability matrix~matrix~Review per-operation grants as an illustrative model, not a production policy migration.~Review role proposal
reviews~Access review campaign~review~Propose recertification with reviewer scope and explicit retain/revoke outcomes.~Review access proposal
revocation~Revocation impact review~review~Explain affected system sessions, current revision and reason before a simulated revocation.~Review revocation
sessions~Session directory~table~Inspect system, time, device context and revocation state without exposing tokens or secrets.~Inspect session
authentication~Authentication & MFA~security~Review shared sign-in assurance and proposed step-up design without displaying or replacing secrets.~Review security question
organization~Organization proposal~tree~Explore organizational grouping without using it to implicitly inherit domain capabilities.~Record structure question
audit~Access audit trail~timeline~Inspect actor, scope, reason and result of access changes without commercial data leakage.~Inspect audit event
policies~Identity policy questions~editor~Present MFA, delegation, retention and emergency-access options for explicit owner decision.~Record owner question
mobile-access~Mobile access relationship~mobileplan~Explain one identity/multiple interfaces with independent server-side system authorization.~Explore mobile proposal
notifications~Governance notifications~table~Review access-change and revoked-session notices with delivery/acknowledgement distinction.~Inspect notice
settings~Admin review checklist~editor~Collect strategic sign-offs and keep the mockup separate from permission to implement.~Record review decision
''')
system('platform','Platform','المنصّة','Recover with evidence. Operate with restraint.','Technical health, runtime evidence, recovery and operational configuration','Platform operator|Incident reviewer','admin|control|cms|intelligence','Technical access is not financial authority. Never restore old DB over newer transactions; stop sensitive effects, retain receipts and reconcile.','Technical item|Runtime / scope|Last evidence|State', ['RUN-DEMO-14|beta1 candidate|Not live verified|Review','BKP-DEMO-11|Synthetic restore|Two reopens|Illustrative pass','JOB-DEMO-06|Notification intention|Delivery unknown|Attention','INC-DEMO-09|Preview incident|Owner assigned|Investigating'], 'Runtime reference|Evidence reference|Affected scope|Operational reason','src/server.ts', '''
overview~Platform operations~platform~Separate readiness, recovery evidence and active incidents from business dashboards.~Inspect runtime
runtime~Runtime identity~detail~Review exact build, configuration provenance and readiness without assuming GitHub equals deployed host.~Inspect build evidence
jobs~Jobs & delivery~table~Inspect attempted versus confirmed external delivery, retry state and reconciliation evidence.~Inspect job
incidents~Incident board~board~Coordinate containment and recovery tasks without running a destructive action from a card.~Review incident
incident~Incident timeline~timeline~Trace observations, operator decisions and pending remediation through time.~Add investigation note
backups~Backup evidence~table~Review backup consistency, files manifest and verification scope rather than a green backup timestamp alone.~Inspect evidence
restore~Restore rehearsal~review~Walk through isolated restore and newer-transaction reconciliation; live restore is unavailable.~Review rehearsal plan
integrations~Integration health~table~Show provider capability and freshness without revealing keys or making external calls.~Inspect capability
resources~Capacity & disk~metrics~Inspect synthetic resource measures and missing representative workload evidence.~Inspect scope
flags~Feature containment~matrix~Review feature-off compatibility and current writers without implying data rollback.~Review containment proposal
settings~Operational safeguards~editor~Collect retention, recovery target and escalation decisions for owner review.~Record operational question
''')

MOBILE=[]
for slug,name,kind,purpose,action in [
 ('sign-in','Unified sign-in','signin','Propose one identity entry, then explicitly discover authorized memberships. No real password is collected.','Continue demo'),
 ('home','Your operational brief','home','Prioritize assigned tasks and authorized summaries, not sixteen miniature dashboards.','Open assigned task'),
 ('systems','Authorized systems','systems','Show only simulated memberships; a design-review override never grants runtime access.','Open authorized system'),
 ('inbox','Operational inbox','inbox','Separate unread, acknowledgement, delivery failure and actual task completion.','Inspect notification'),
 ('task','Task detail','task','Show reference, evidence, current revision and the smallest appropriate mobile action.','Review task'),
 ('review','Review & confirmation','review','Review scoped evidence and a reason before a permitted simulated approval.','Confirm demo review'),
 ('scan','Receive / scan concept','scan','Use manual SKU entry as camera fallback; never auto-post a goods receipt on scan.','Stage counted item'),
 ('record','Compact record','record','Display an object summary and owner-labelled cross-system link with authorization rechecked.','Open related system'),
 ('activity','My activity','activity','Read local simulated actions and distinguish uncertain outcomes from accepted transactions.','Inspect result'),
 ('security','Account & sessions','security','Show current identity and scoped sessions; biometric step-up remains a proposal.','Review session'),
 ('denied','Access changed','denied','Clear sensitive context after simulated revocation and preserve a route to safe reauthentication.','Return to sign-in'),
 ('web-handoff','Continue securely on Web','handoff','Explain why bulk permissions, reconciliation and complex configuration belong on Web. No token-bearing QR is created.','Open Web design'),
]:
 MOBILE.append(dict(id='mobile.'+slug,slug=slug,title=name,layout=kind,purpose=purpose,action=action,implementation='Proposed / not implemented',visualStatus='Mobile Admin concept, not existing customer mobile app',access='Explicit simulated memberships + per-operation permission; same proposed server authority as Web',fields=['Demo identity','System scope','Evidence reference','Reason'],validation=['No real credentials or private data.','Offline/uncertain state never queues sensitive financial or governance effects.'],states=['default','loading','empty','success','warning','error','restricted','unavailable','stale'],mobile='Mobile first',role='Assigned operator',dependencies=['admin'],businessRule='Signing in grants no memberships. Native secure storage, passkeys, biometric step-up and push require a separately approved technical contract.'))

FLOWS=[
 dict(id='definition',title='Definition → content reference',systems=['discovery','catalogue','cms'],steps=[['discovery','search','Find sourced observation'],['discovery','catalogue-handoff','Submit evidence, not approval'],['catalogue','create','Create definition draft'],['catalogue','quality','Independent definition approval'],['cms','review','Review editorial publication']],guard='Neither source availability nor source price becomes stock or a quote.'),
 dict(id='order',title='Order · Payment · Fulfillment',systems=['commerce','finance','purchasing','inventory','logistics'],steps=[['commerce','quote','Prepare trusted quote'],['commerce','detail','Preserve agreed snapshot'],['finance','proofs','Verify collection evidence'],['commerce','procurement','Check approved procurement conditions'],['purchasing','receipt','Accept receipt evidence'],['inventory','receiving','Review Inventory handoff'],['logistics','dispatch','Authorize dispatch independently']],guard='Deposit ≠ fully paid; receipt ≠ inventory movement; delivered ≠ financially settled.'),
 dict(id='relationship',title='Relationship continuity',systems=['crm','commerce','admin'],steps=[['crm','create','Create relational record'],['crm','contacts','Select parent contact'],['crm','tasks','Assign follow-up'],['crm','links','Explicit cross-domain reference'],['commerce','recipients','Order recipient stays Commerce']],guard='No automatic identity merge by phone. Login/verification remains identity-owned.'),
 dict(id='governance',title='Grant → review → revoke',systems=['admin','platform'],steps=[['admin','users','Select identity explicitly'],['admin','membership-edit','Scope user/system/operations'],['admin','revocation','Review session impact'],['admin','audit','Inspect simulated receipt'],['admin','sessions','Verify affected session state']],guard='Prototype roles are examples, not approved grant policy. No implicit all-system role.'),
 dict(id='recovery',title='Contain → restore separately → reconcile',systems=['platform','control','admin'],steps=[['platform','incident','Identify exact runtime and incident'],['platform','flags','Contain sensitive effects'],['platform','backups','Inspect consistent DB + files evidence'],['platform','restore','Restore to NEW isolated destination'],['platform','jobs','Reconcile newer commands and delivery']],guard='Never overwrite a newer live DB with an older backup.'),
 dict(id='mobile',title='Mobile task → Web handoff',systems=['admin','inventory'],steps=[['mobile','sign-in','Choose simulated identity'],['mobile','systems','Discover explicit memberships'],['mobile','inbox','Open assigned notification'],['mobile','review','Recheck action permission'],['mobile','web-handoff','Complex review remains Web']],guard='Mobile sign-in is not a permission grant. Offline effects are not silently queued.'),
 dict(id='merchant',title='Merchant strategic review',systems=['merchant-ops','admin','finance'],steps=[['merchant-ops','intake','Record concept only'],['merchant-ops','access','Review tenant/access questions'],['merchant-ops','settlement','Resolve financial ownership'],['merchant-ops','settings','Owner sign-off required']],guard='No merchant operating model, fees, commissions or payouts are approved by this prototype.'),
 dict(id='ads',title='Advertising hypothesis review',systems=['ads-ops','cms','intelligence','finance'],steps=[['ads-ops','brief','Draft concept brief'],['ads-ops','creative','Reference CMS asset'],['ads-ops','experiments','Review measurement hypothesis'],['ads-ops','review','Stop at missing spend/consent authority']],guard='No campaign launches, billing, targeting policy or provider integrations are connected.'),
]
DECISIONS=[
 ['D01','Admin boundary','Retain dedicated governance; do not turn Admin into a merged operations super-system.','Approve navigation grouping only or request alternatives.','Owner strategic review'],
 ['D02','Role / operation catalogue','Demonstration profiles illustrate least privilege; they are not production grants.','Confirm capability ownership, scoping and independent approval/archive.','Owner + security review'],
 ['D03','Unified mobile authentication','One identity across interfaces does not mean reusing browser cookies or granting all memberships.','Evaluate short-lived native session, secure storage, step-up and reauthentication.','Security contract needed'],
 ['D04','Mobile technology','React Native/Expo is a candidate given the existing customer mobile code, not an automatic choice or permission to merge apps.','Compare React Native, Flutter, native Swift/Kotlin and PWA with device/identity proof of concept.','Technical + owner review'],
 ['D05','Deposit / procurement rules','No default percentage, fees, currency conversion or automatic purchasing eligibility.','Resolve approved per-policy conditions and due/collected/refund semantics.','Business decision'],
 ['D06','Finance account linkage','order_refunds.account_id review remains open before affected migration.','Measure lookup/delete plan and index/write cost or document a justified disposition.','Finance migration gate'],
 ['D07','Merchant operations','Future boundary, not implemented merchant onboarding/settlement.','Approve tenancy, identity, catalogue rights, commissions and payout responsibilities first.','Owner strategic review'],
 ['D08','Ads operations','Future boundary, not an approved campaign-spend platform.','Approve ad-account ownership, consent, budget, billing and measurement contracts.','Owner strategic review'],
 ['D09','Offline & notification behavior','No sensitive approval, finance or access mutation silently queued while offline.','Decide low-risk offline notes, retention and reconciliation separately.','Security + operations review'],
 ['D10','CMS legacy cutover','Stories/Hero/public/native consumers and async media contracts remain distinct.','Characterize whole-draft publication and expiry; do not delete legacy tools on the strength of mockups.','Technical gate'],
 ['D11','Emergency access & delegation','No hidden bootstrap, automatic all-capabilities or inherited domain privileges.','Explicitly decide emergency access, delegation limits and audit obligations.','Owner + security review'],
 ['D12','Locale and accessibility acceptance','English prototype copy with Arabic content/RTL preview is not a full localization or accessibility certification.','Review Arabic/French terminology, screen-reader/native behavior and real task studies.','Owner + usability validation'],
]

def main():
    refs=json.loads((ROOT/'content/references.json').read_text())
    inspection=json.loads((ROOT/'content/repository-inspection.json').read_text())
    for s in SYSTEMS:
        for i,sc in enumerate(s['screens']):
            sc['previous']=s['screens'][max(0,i-1)]['id'];sc['next']=s['screens'][min(len(s['screens'])-1,i+1)]['id']
            sc['elements']=[s['columns'],sc['fields'],'Scope/freshness and proposed-status strip','Contextual evidence and related-system links','Documentation drawer and state selector']
            sc['workflow']=[f['id'] for f in FLOWS if s['key'] in f['systems']]
    # Trace all 56 historical entries to a proposed system surface, not a cutover claim.
    legacy=[]
    for row in inspection['historicalScreenMap']['entries']:
        target=next((s for s in SYSTEMS if s['id']==row['approved_primary_target']),None)
        legacy.append({**row,'proposedReviewDestination':target['key']+'.overview' if target else 'owner-verification','mappingGranularity':'system-level review entry; no claim that every legacy widget is redesigned or migrated'})
    data=dict(version='1.0-owner-review',designOnly=True,systems=SYSTEMS,mobile=MOBILE,flows=FLOWS,decisions=DECISIONS,references=refs,legacy=legacy)
    (ROOT/'content/dossier.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    (ROOT/'content/dossier.js').write_text('window.ZAYROVI_DOSSIER='+json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+';\n')
    docs=['# Screen-by-screen specifications\n','All visuals and actions are proposals/simulations. Implementation classification refers to the underlying inspected capability, not the proposed UI. Read-only viewing is never authorization to mutate.\n']
    for s in SYSTEMS+[dict(key='mobile',title='Unified Mobile Admin',screens=MOBILE,owner='Proposed mobile interface, not a seventeenth system')]:
        docs.append(f"\n## {s['title']}\n\nResponsibility: {s['owner']}\n")
        for sc in s['screens']:
            docs.append(f"\n### {sc['id']} — {sc['title']}\n\n- Purpose: {sc['purpose']}\n- Visual status: {sc['visualStatus']}\n- Capability classification: {sc['implementation']}\n- Layout: {sc['layout']}; availability: {sc['mobile']}\n- Primary interaction: **{sc['action']}** (local simulation); inspect context, review, cancel or confirm.\n- Fields: {', '.join(sc['fields'])}. Numeric quantity/amount fields reject negative/non-numeric values; email format is checked where used; required fields and sensitive-change reason block confirmation. No domain policy is invented by these UX constraints.\n- Validation: {' '.join(sc['validation'])}\n- States: {', '.join(sc['states'])}; permission denial explains missing system/operation; stale state preserves input and offers review, not overwrite.\n- Roles / access: {sc['role']}; {sc['access']}. Demo personas are not production roles.\n- Navigation: system sidebar → this screen; previous/next review links; related systems {', '.join(sc['dependencies'])}. Cross-system target checks simulated membership again.\n- Workflow IDs: {', '.join(sc.get('workflow', ['mobile']))}\n- Business boundary: {sc['businessRule']}\n- Evidence: {sc.get('source','Unified mobile is proposed; existing apps/mobile is the customer app, not this admin app.')}\n- UX acceptance: visible scope, distinguish observed and authoritative values, semantic labels, keyboard review and no transaction on navigation. On small screens prioritize task cards; Web-only functions explain the secure handoff.\n")
    (ROOT/'docs/SCREEN-SPECIFICATIONS.md').write_text('\n'.join(docs))
    print(json.dumps({'systems':len(SYSTEMS),'webScreens':sum(len(s['screens'])for s in SYSTEMS),'mobileScreens':len(MOBILE),'historicalEntriesMapped':len(legacy)}))
if __name__=='__main__':main()
