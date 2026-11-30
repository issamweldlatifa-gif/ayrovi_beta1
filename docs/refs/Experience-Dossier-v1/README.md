# ZAYROVI — Master Experience Dossier

**Owner-review research, visual design and interactive prototype. Not a deployed or production-ready application.**

## Open it

1. Download the ZIP and **extract the entire folder**. Do not open the HTML inside a Drive/ZIP preview.
2. Open **`index.html`** in a modern desktop browser. All interface code, fonts, data, drawings and screen captures are included. There is no installation, backend, database, login service, npm dependency or build requirement.
3. Start with the sixteen-system collection, then **Screen atlas**, **Journeys**, **Research**, **Design system**, **Admin review** or **Mobile Admin**.
4. The top identity selector switches synthetic profiles. **Owner design review is read-only**, not an actual all-access account. To test forms choose the appropriate scoped persona below.
5. Every important screen has **Screen notes** for purpose, fields, validation, access, states, navigation, dependencies, business boundary and evidence classification. A state selector shows loading/empty/success/warning/error/restricted/unavailable/stale examples. All visual design is proposed, even where a bounded source capability exists.

**Optional static serving:** if a browser blocks local file assets, run from this folder:

```sh
python3 -m http.server 4173 --bind 0.0.0.0
```

Open the static preview provided by your environment, or `http://localhost:4173` **on the same computer**. No backend service or API proxy is needed. Never enter private data or real credentials. Internet access is only needed if you deliberately open an external reference link. CSP blocks network connections from the prototype; no analytics, external font, service worker or remote request is used.

### Five-minute review path

- **Overview:** choose Commerce → Order workspace. Inspect three distinct Order/Payment/Fulfillment lanes. Open Deposit & remaining balance; the 100/30/70 TND example is not a deposit-percentage policy.
- **Forms & denial:** choose Salma; open Catalogue → New definition. Submit empty to inspect errors, fill synthetic values, review/cancel/confirm local input. Open Finance: membership is denied. Salma's editing permission does not grant Catalogue approval/publication.
- **Collection behavior:** CRM → Relationships: search, sort, filter, select, page and inspect a row in the evidence drawer. Open a record and switch tabs; use Escape to close overlays.
- **Admin:** choose Nour → Admin → Membership change. User/system/operations are never all preselected. Review exact scope and session impact. A local review note is not an actual grant or a policy decision.
- **Mobile:** Unified sign-in → Youssef → authorized systems → receiving/scan concept → manual synthetic SKU/count → activity → Account → simulate revocation. No camera or stock posting occurs. Sign in as auditor to see read-only review rejection.
- **Owner questions:** review Merchant/Ads concept blockers and `docs/DECISIONS-AND-LIMITATIONS.md` before treating any proposal as an implementation request.

## Delivered inventory

- **16 independent systems**, each with its own responsibilities/navigation/workflows and internal screen collection.
- **182 Web screen proposals**, including **17 dedicated Admin screens**; shared but domain-authored floorplans, not sixteen dashboards.
- **12 unified Android/iOS mobile task-screen proposals**. This is not the repository's existing customer mobile app, nor an APK/IPA.
- **194 total screen specs and default screen captures**, nine inspectable states per screen, a searchable screenshot atlas and separate responsive/RTL captures.
- **8 cross-system journeys**, system relationship and identity-access diagrams, individual journey SVGs.
- **14 primary-source public research references**, mapped to every system and Mobile; observations/strengths/limits/application/evidence quality plus **original pattern drawings, not vendor screenshots**.
- **32 inspected repository/document fingerprints**, **56 historical administrative-section review mappings**. Historical mapping is system-level design orientation, not a widget-level migration proof.
- Complete editable HTML/CSS/JS/JSON/SVG/Markdown, local fonts with license notices, generator tools, automated QA script and raw reports.

## File guide

| Location | Purpose |
|---|---|
| `index.html`, `styles.css`, `app.js` | Direct local interactive application and editable source |
| `content/dossier.json`, `content/dossier.js` | Screen inventory, fields, classifications, systems, journeys, personas' context, reference map; JS wrapper supports `file://` without fetch |
| `content/repository-inspection.json` | Static source fingerprints and historical mapping input; no production data |
| `content/references.json` | Editable reference observations/provenance |
| `content/qa-results.json`, `content/qa-round-*.json` | Latest browser results and retained earlier failure/success evidence |
| `docs/SYSTEM-DOSSIERS.md` | All sixteen purposes, modules, navigation, users, workflows, dependencies and research application |
| `docs/SCREEN-SPECIFICATIONS.md` | All 194 written screen specifications |
| `docs/ADMIN-AND-MOBILE-DOSSIER.md` | Dedicated Admin Web; unified mobile proposal; function matrix; technology alternatives; security/identity decisions |
| `docs/NAVIGATION-AND-WORKFLOWS.md` | Screen hierarchy, transitions and permission-dependent journeys |
| `docs/DESIGN-SYSTEM.md` | Brand, density, components, individual system identities and responsive/accessibility patterns |
| `docs/RESEARCH-LIBRARY.md` | Official URLs, evidence limits and original visual-study provenance |
| `docs/CAPABILITY-TRACEABILITY.md` | Existing/partial/redesign/proposed/verification classification and historical 56-entry map |
| `docs/DECISIONS-AND-LIMITATIONS.md` | Owner-reserved decisions and known incompleteness |
| `docs/QA-REPORT.md` | Exact synthetic validation scope, results and remaining real-device/user gates |
| `docs/DELIVERY-REPORT.md` | Concise delivery summary and preservation finding |
| `diagrams/*.svg` | Editable cross-system, identity and eight journey diagrams |
| `visual-screens/*.png` | Full-page captures by screen ID plus responsive and RTL evidence |
| `visual-screens/index.html` | Standalone gallery linking each captured image to its prototype screen |
| `assets/` | Copied official source mark/fonts + original product silhouettes/editorial/pattern drawings |
| `tools/` | Content/visual/docs generation and reproducible browser validation |
| `MANIFEST.json` | SHA-256 and byte size of packaged files (except itself) |

## Synthetic personas

| Persona | System memberships | Demonstrated operation scope |
|---|---|---|
| Owner design review | All designs viewable | Read-only design inspection, not actual runtime authority |
| Salma | Catalogue, CRM, CMS | Local edit only; no independent approve/publish |
| Youssef | Inventory, Purchasing, Logistics | Local receiving/edit; Purchasing evidence review only |
| Nour | Admin, Platform | Admin local edit/review; Platform read only |
| Amine auditor | Control, Commerce, Finance, Intelligence | Scoped read-only; mobile review denied |

These profiles are examples, not approved production roles. Client-side persona logic is a demonstration, not a security boundary. Underlying inspected source has its own layered identity, resource and operation checks; no policy is replaced by these profiles.

## Edit / regenerate

No regeneration is required to use the package. For authors with Python 3:

```sh
python3 tools/build_content.py
python3 tools/build_visuals.py
python3 tools/build_content.py
python3 tools/build_docs.py
```

`build_content.py` is the authored screen source; `content/references.json` is the research source. `app.js` renders shared floorplans with domain-specific fields/content and local-only behavior. Re-capture screenshots after visual/source changes. Browser QA needs a separately available Playwright and Chromium; see `tools/browser_qa.cjs` header. No browser dependencies or production checkout are included in this deliverable.

## Known limits / status

Static source review and local headless Chromium checks do not prove deployment, production behavior, actual Android/iOS compatibility or human usability. No real operator research, full localization, complete WCAG audit, native build, native secure storage/session sharing, camera/biometric/push integration, merchant/ads policy, financial policy or legacy CMS cutover is delivered. Complex functions intentionally stay Web-first. Merchant/Ads operating models, Admin strategic scope and access/business/architecture changes remain owner-reserved.

All values are synthetic; all feedback/events live only in page memory and disappear on refresh. External reference pages may change and some coverage is partial/versioned; official competitor screenshots are not bundled. Existing production source, approved boundaries and prior sealed packages were not modified for this design study. No deployment or production acceptance is claimed.
