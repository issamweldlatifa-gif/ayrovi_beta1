# TECHNICAL ORDER
## ZAYROVI — Full Platform Discovery, System Inventory & Master Architecture Mapping
**Document:** Technical Order 01  
**Version:** 1.0  
**Date:** 29 November 2026  
**Execution mode:** Read-only discovery and assessment  
**Status:** Proposed order — execution requires explicit approval

---

## 1. Purpose

Conduct a comprehensive, evidence-based discovery and assessment of the entire ZAYROVI project before starting corrective or developmental work on any individual core system.

ZAYROVI must be examined as a complete digital commerce ecosystem, not assumed to be merely a mobile application, website, or a predefined collection of six systems.

The purpose is to establish what ZAYROVI actually owns today, how its components are structured and connected, what is missing, and what architecture and development path are required to support the intended ecosystem.

## 2. Primary rule: discover before changing

This assignment is strictly **READ-ONLY**.

The developer must not:
- modify application code;
- modify database schemas, records, migrations, or production data;
- change hosting, deployment, environment, infrastructure, or production settings;
- install, remove, upgrade, or reconfigure dependencies;
- run migrations or corrective scripts;
- activate integrations or make real payment, purchasing, shipping, or supplier transactions;
- begin implementation of proposed fixes;
- refactor, rename, delete, or reorganize project components.

Safe, non-mutating inspection and isolated read-only tests are permitted. If a test could alter data, trigger external actions, incur costs, or affect production, do not run it. Record it as requiring a separately approved test plan.

If access or evidence is unavailable, mark the relevant point **UNVERIFIED**. Do not infer that a component is absent merely because it was not found in one location.

## 3. Scope of discovery

Inspect the complete accessible ZAYROVI project, including all repositories, branches relevant to the active product, applications, websites, backend services, packages, shared libraries, databases, infrastructure configuration, integrations, documentation, tests, and operational tools.

Identify components by evidence in code, configuration, schemas, deployment manifests, tests, and documentation. Distinguish current implementation from legacy, prototypes, abandoned code, plans, and references.

### A. Full project inventory
Produce an inventory of:
- repositories, branches, applications, websites, and deployable units;
- frontend and backend applications;
- packages, modules, libraries, workers, jobs, and services;
- databases, schemas, tables, storage systems, and data ownership;
- APIs, internal interfaces, events, queues, and webhooks;
- third-party providers and external integrations;
- hosting, runtime, CI/CD, environments, and deployment paths;
- test suites, test environments, and documentation.

For each item include its name, location, purpose, owner/responsible domain if identifiable, implementation status, evidence, dependencies, and confidence.

### B. Core-system discovery
Discover and classify all actual core systems. Do not assume the previously identified six are exhaustive or that each exists as a complete independent system.

Previously identified candidates to verify:
1. ZAYROVI Commerce Core
2. ZAYROVI Product Intelligence Core (ZPIC)
3. ZAYROVI Analytics
4. ZAYROVI AI Core
5. ZDRE
6. ZAYROVI Platform Services

Also identify any other core systems discovered in the project.

For every candidate, state:
- whether it exists in implementation, partially exists, is only documented/planned, is legacy, or is not found;
- its actual responsibilities and boundaries;
- its entry points, outputs, data ownership, and dependencies;
- implemented capabilities versus missing capabilities;
- tests and evidence supporting the assessment;
- overlaps, conflicting ownership, or circular dependencies.

### C. Product, experience, and operational landscape
Map the user-facing products and business/operational domains that are present or planned. Investigate, where applicable:
- customer mobile application and website;
- discovery, search, product intelligence, sourcing, and shopping journeys;
- Z Lens, Z Sourcing, AYWEBS, and related adapters;
- social commerce, publications, reels, stories, live and merchant experiences;
- merchant services and advertising;
- cart, checkout, orders, pricing, payments, refunds, and finance;
- supplier, procurement, brokerage, import, and customs workflows;
- fulfillment, inventory, WHS, packaging, shipping, and delivery;
- CRM, CMS, ERP, customer support, and administration;
- AI agents, tools, model providers, and orchestration;
- analytics, recommendations, data processing, and reporting.

Do not classify a business domain as an implemented system unless implementation evidence supports that classification.

### D. Missing systems and capability gaps
Identify:
- systems not found but apparently required by the intended business model;
- systems that exist only partially;
- capabilities that have no clear owner;
- missing interfaces, workflows, data contracts, or operational controls;
- unimplemented integrations;
- undocumented or unverified capabilities.

For every gap, explain the evidence and business/technical consequence. Separate confirmed absence from not-yet-verified status.

### E. Architecture and dependency mapping
Produce architecture diagrams and written explanations showing:
- applications and user entry points;
- core systems and supporting services;
- data stores and ownership;
- internal APIs, events, and integration paths;
- external providers;
- critical dependencies and direction of communication;
- duplicated responsibilities, tight coupling, and circular dependencies;
- trust, security, and operational boundaries where identifiable.

Use separate diagrams when one diagram becomes too dense.

### F. Technical, functional, security, and operational assessment
Assess, with evidence:
- implementation completeness and maintainability;
- API contracts and error handling;
- identity, authentication, authorization, and tenant/customer boundaries;
- secrets and configuration handling;
- data integrity, migrations, backups, recovery, and retention;
- payment/webhook safety without performing live transactions;
- logging, auditability, monitoring, and alerting;
- performance and reliability risks;
- CI/CD, automated tests, integration tests, and end-to-end coverage;
- deployment and environment separation.

Do not claim a security vulnerability is exploitable or a production incident occurred unless validated evidence proves it. Distinguish code-level risks from verified runtime findings.

## 4. Required deliverables

Deliver one complete ZIP package containing:

1. **Executive Summary**
   - what ZAYROVI currently contains;
   - major confirmed findings;
   - critical unknowns and risks;
   - recommended next decisions.

2. **Full Project Inventory**
   - structured table/CSV or spreadsheet of all discovered components.

3. **Core Systems Register**
   - actual, partial, planned, legacy, missing, and unverified systems.

4. **System and Capability Matrix**
   - implemented / partial / planned / missing / unverified, with evidence.

5. **Master Architecture Blueprint**
   - readable architecture diagram(s), preferably SVG plus PNG or PDF;
   - written explanation of each layer and its boundaries.

6. **Dependency and Integration Register**
   - component-to-component relationships, API/event contracts, external providers, and data flows.

7. **Data Ownership Map**
   - databases, schemas, major entities, authoritative owners, and data flows.

8. **Problems, Risks, and Gaps Register**
   - unique ID, description, evidence/location, impact, affected systems, severity, confidence, and suggested owner.

9. **Target Architecture Recommendations**
   - proposed future architecture and rationale;
   - preserve useful existing implementation;
   - avoid unnecessary rewrites and premature microservice separation;
   - respect the independence of product discovery/search engines where appropriate.

10. **Master Development Roadmap**
    - proposed work packages, priorities, dependencies, sequencing, acceptance criteria, and validation approach.
    - This is a recommendation only; do not execute it.

11. **Evidence Appendix**
    - repository/branch/commit inspected;
    - file paths, line references, schema references, test commands and results;
    - limitations, inaccessible areas, and unverified claims.

## 5. Required status vocabulary

Use these labels consistently:
- **IMPLEMENTED & VERIFIED** — implementation exists and relevant behavior is supported by suitable test evidence.
- **IMPLEMENTED, NOT FULLY VERIFIED** — code exists but runtime/behavioral proof is incomplete.
- **PARTIALLY IMPLEMENTED** — some capabilities exist, others are missing.
- **DOCUMENTED / PLANNED** — appears in documentation or plans but implementation was not found.
- **LEGACY / DEPRECATED** — old or superseded implementation; state evidence.
- **NOT FOUND** — searched relevant project areas and no implementation was found.
- **UNVERIFIED** — evidence or access is insufficient to determine status.

Do not use “complete”, “production-ready”, or “secure” without stating the evidence and scope that support the claim.

## 6. Prioritization framework

Classify findings using:
- **L0 — Critical:** immediate architectural, data-integrity, security, financial, or operational risk requiring a decision before dependent work.
- **L1 — Foundational:** required for correct core workflows or safe integration.
- **L2 — Important:** meaningful capability, reliability, or maintainability improvement.
- **L3 — Future enhancement:** optimization or expansion that is not a prerequisite for foundational correctness.

Severity and priority are not identical. Explain both where necessary.

## 7. Relationship to the existing Commerce Core audit

The existing `ZAYROVI_Commerce_Core_Audit.md` is prior evidence and must be incorporated, not discarded or blindly treated as the full architecture map.

Do not repeat its entire investigation unnecessarily. Verify its findings against the inspected commit and current project state, identify what remains valid, what changed, and what it did not cover.

The existing audit identified real commerce functionality but did not establish a complete, unified commerce lifecycle. Preserve that distinction.

## 8. Acceptance criteria

The assignment is complete only when:
- the inspected project scope and exact commit(s) are recorded;
- every discovered component is listed or explicitly excluded with a reason;
- candidate core systems are verified rather than assumed;
- confirmed findings are separated from hypotheses and unknowns;
- architecture and dependency diagrams are readable and consistent with evidence;
- missing capabilities are distinguished from inaccessible/unverified ones;
- each major issue has evidence and an affected owner/domain;
- the proposed roadmap has dependencies and acceptance criteria;
- no implementation or production changes were made;
- all deliverables are included in the ZIP package.

## 9. Final instruction

This is a discovery, inventory, audit, and architecture-mapping assignment only.

Do not start Commerce Core fixes or any other development task under this order. Submit the report and ZIP package for review. Development orders will be issued separately after ZAYROVI's full architecture and priorities have been reviewed and approved.
