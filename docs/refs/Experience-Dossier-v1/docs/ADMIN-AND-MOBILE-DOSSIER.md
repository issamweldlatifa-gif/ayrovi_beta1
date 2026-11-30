# Dedicated Admin Web + Unified Android/iOS Admin proposal

**Owner-review design dossier — not implementation approval.** Admin remains an independent system, not a super-dashboard containing the other fifteen. This proposal does not change existing identity governance, system boundaries, roles, authentication policy, business rules or deployed code. All personas and operations in `index.html` are synthetic.

## 1. Responsibility and boundaries

Admin should help an authorized identity operator answer: Who is this account? Which independent systems explicitly admit it? Which operations are allowed? Is the session current? Who changed access, why, and what was affected?

**Source-inspected foundations:** `src/independent-systems/routes.ts` contains explicit per-system authentication/membership, protected `/access/users` and `/access/memberships` paths and a feature-gated mount. `access.ts` provides scoped session/membership machinery. `governance.ts` and `governanceUi.ts` provide user, membership, session and access-history review plus guarded membership/session operations. Existing role checks and explicit system capabilities coexist; an illustrative checkbox here is not an exhaustive production permission definition. Route existence is not live deployment evidence.

**Proposed:** the new Web layouts, task-oriented native Admin app, periodic recertification campaigns, organizational grouping, improved role-comparison experience, authentication assurance screens and review notifications. Their strategic responsibilities and policies require owner approval. Account editing, enterprise SSO, invitations, passkeys, emergency access and delegated administration are not implied to be implemented.

**Explicit exclusions:** commercial recipient editing; CRM relationship ownership; Catalogue publication; Finance payment/refund execution; Inventory adjustment; merchant tenancy/commissions; advertising spend. Admin can explain the relevant authorization relationship, not execute every domain action merely because an operator has an Admin session.

## 2. Web information architecture

- **Identity governance:** overview of access-review work, directory, identity detail, account-profile proposal.
- **Explicit assignments:** system membership collection; membership change with identity + system selected explicitly; per-operation capability comparison; owner-review role matrix.
- **Review & revocation:** recertification proposal; revocation impact (target membership/session, other systems unchanged); visible reason, expected revision and receipt/uncertain outcome.
- **Security:** scoped session directory; authentication/MFA design review; shared identity and mobile-interface relationship.
- **Evidence:** chronological access audit; notices distinguish attempted delivery from acknowledgement.
- **Owner-reserved structure:** organization and identity-policy questions; no inherited privilege simply from a team node.

Seventeen screen specifications exist under IDs `admin.*` in the searchable atlas and `SCREEN-SPECIFICATIONS.md`. Every one includes purpose, fields, actions, classification, states, access, navigation, dependencies and business constraints.

## 3. Key screen acceptance details

### Directory → identity workspace

Search name or safe account reference; disclose active identity independently from active memberships. Open one identity without assuming its displayed role label grants all domains. Show explicit stable identifiers and source authority. No password hashes, MFA seeds, recovery codes or token/cookie values. A missing account is not proof it can be created; creation/invitation policy remains unresolved.

### Membership change → review

Select identity deliberately, select one independent system, then load/review its current assignment. Do not preselect all capabilities. Explain which operations change and which other memberships remain untouched. Required reason; current revision; selected capabilities. Checkbox staging is local only. Before actual implementation, preserve existing domain/identity double checks rather than replacing them with this simplified persona model. Real commands require fresh identity/session, per-operation/resource permission, CSRF where relevant, revision conflict protection, atomic audit/receipt and replay-safe result handling.

### Revocation → sessions → audit

Show target user, exact system, affected session scope, reason and expected revision. Revocation is not account deletion and does not erase financial or commercial history. On stale revision retain the draft and require a new comparison. On unknown result reconcile the original command rather than issuing another intent. The prototype only records a local review event; the dedicated mobile revocation demonstration clears synthetic task context and asks for sign-in again.

### Access review campaign

Proposal only: scope, reviewer responsibility, evidence period, retain/revoke options and explicit application of outcomes. Do not make an inactivity heuristic a removal policy. Escalation/delegation and separation of duties require owner/security decisions. Record unresolved reviewers rather than inventing a default approver.

### Authentication / recovery / account status

Present assurance and available recovery options without secrets. Do not invent password lifetime, MFA mandatory thresholds, trust duration or account-recovery identity proof. Step-up for a sensitive action is a design option, not a replacement for operation permission. Keep emergency access and delegation as open decisions.

## 4. Unified mobile Admin — twelve task screens

This is **one proposed application for Android and iOS**, not sixteen apps and not the existing customer mobile application. A single identity discovers only its explicit system memberships; mobile installation or sign-in creates no memberships. The prototype's global owner-review mode can inspect designs but is not an operational native identity.

1. `mobile.sign-in`: synthetic identity chooser; no credential collection.
2. `mobile.home`: personal task brief, context and next action.
3. `mobile.systems`: assigned systems only; stable primary tab remains when content is empty.
4. `mobile.inbox`: assigned notifications; unread vs acknowledged vs actual task completion.
5. `mobile.task`: reference, owner, evidence and current revision.
6. `mobile.review`: reason, evidence review and permission recheck on confirmation; no business approval.
7. `mobile.scan`: receiving concept with manual reference fallback; no camera access or automatic posting.
8. `mobile.record`: compact context with owner-labelled cross-system handoff.
9. `mobile.activity`: local simulated outcomes; not a server audit export.
10. `mobile.security`: account/scope and a simulated session revocation.
11. `mobile.denied`: clear task context, explain changed access and return to sign-in.
12. `mobile.web-handoff`: explain full-Web review; no transferable token/QR or implicit session sharing.

**Navigation:** four persistent labeled destinations, Home / Systems / Inbox / Account. Task actions belong inside a task, not as navigation tabs. Keep state where safe; when access changes clear sensitive context. Android system Back, iOS navigation stack, safe areas, OS text scaling, device biometrics and deep-link cold start require native testing. The platform selector is a presentation-study label, not a claim of two compiled native applications.

## 5. Web / Mobile / Both function matrix

| Function | Surface | Rationale / guardrail |
|---|---|---|
| Sign-in, current identity, access-changed handling | Both | Interface-specific sessions, common reviewed authority; no token sharing assumed |
| View assigned systems and permitted record summary | Both | Membership checked again on destination |
| Assigned alerts and evidence acknowledgement | Both | Receipt/delivery/acknowledgement are different facts |
| Scoped simple review of assigned evidence | Both, proposed | Fresh authorization, online confirmation, step-up if approved; no Finance effects in this demo |
| Contact follow-up / small operational note | Both, proposed | Clear domain owner and no private demo data |
| Read record activity and task result | Both | Never confuse local simulation with server audit |
| Inspect/revoke own scoped session | Both, proposed UX | Revocation scope explicit; real command semantics retained |
| Manual SKU/receipt input and scan concept | Mobile first | Glove/camera/network fallback; no auto-post |
| Identity directory and large access-audit exploration | Web primary; compact read summary mobile | Search/privacy/access policy needed before exposing full directory |
| Bulk memberships and role/capability comparison | Web only | Avoid dense permission grids and accidental multi-system grants on a phone |
| Complex reconciliation, closing and financial policy | Web only | Evidence depth; financial authority stays Finance |
| Organization/identity governance configuration | Web only | Owner-reserved strategic choices and broad consequences |
| Catalogue variant matrix and taxonomy restructuring | Web only | Comparison depth; mobile may read definitions |
| Complex CMS layout/Hero set editing | Web only | Whole-set publication/legacy consumers require explicit characterization |
| Source comparison and bulk analysis | Web primary | Mobile may inspect a selected reference, not an overflowing comparison grid |
| Live restore, payment, refund or provider execution | Neither in prototype | Deliberately disconnected; not valid production tooling |

## 6. Technology options — recommendation, not imposition

| Candidate | Strength for this repository | Risks / investigation | Decision evidence required |
|---|---|---|---|
| React Native / Expo | Existing customer mobile code offers team familiarity and possible non-authoritative design primitives | Do not merge identities/policies/apps by convenience. Secure storage, camera, push, deep links and build lifecycle must be characterized separately | Spike standalone Admin package, auth contract, revoked-session behavior and both OS builds |
| Flutter | Consistent custom UI and one shared task model | New language/toolchain; no assumed repository component reuse; plugin/native accessibility review | Small auth/task/scan spike and accessibility/performance tests |
| Native Swift + Kotlin | Best platform-specific navigation, security APIs and accessibility control | Two codebases and duplicated delivery effort; owner must approve cost | Device security integration, shared API contract tests and delivery capacity |
| Responsive PWA | Fast low-installation-friction pilot, reuse of Web task views | Camera, push, background, secure credential storage and distribution constraints vary by OS/browser | Validate exact target-device capabilities; not equal to a native secure app |

**Provisional preference:** evaluate a separate React Native/Expo Admin proof of concept first because of repository familiarity, with native Swift/Kotlin as a serious alternative for strong platform/security requirements. This is not an architecture decision, dependency change or permission to purchase services. Existing beta1 infrastructure only. No new auth broker, identity migration, domain, hosting or paid subscription is required by this dossier.

## 7. Security, offline and feedback behavior

- One identity does not specify whether Web/native tokens are shared; do **not** assume browser cookies transfer to native.
- Real native credentials must use an approved platform secure-storage/session design, not localStorage. The HTML prototype stores only synthetic page-memory state and no passwords.
- Deep links reauthenticate and reauthorize the target system + resource + operation. A notification is a pointer, not authority.
- No silent offline queue for access changes, publication, financial effects, inventory posting or external shopping. Preserve a non-sensitive draft only if a separate policy is approved.
- Ambiguous result: show uncertainty, retain intent/reference, reconcile. No duplicate execute button presented as a safe generic retry.
- Revocation/logout clear private caches and task context in a future implementation; prototype only demonstrates context clearing, not OS cache/push cleanup.
- Notifications require decisions on data minimization, lock-screen content, retention, permission prompts, receipt and failed-delivery reconciliation. Do not put secret or financial details in notification previews.

## 8. Persona demonstration script

- **Owner design review:** all design routes visible, no domain mutations; not a real SUPER_ADMIN role.
- **Salma:** Catalogue / CRM / CMS; can edit local forms but cannot approve/publish. A Finance cross-link displays denied membership.
- **Youssef:** Inventory / Purchasing / Logistics; can stage receiving; Purchasing review is the only illustrated operational approval capability. It does not imply Finance or procurement-rule authority.
- **Nour:** Admin / Platform read, Admin local edit/review. Platform technical visibility does not grant money movement.
- **Amine:** scoped read-only Control / Commerce / Finance / Intelligence. Confirming mobile review is denied.

Try the Admin membership form as Nour: empty submission blocks; choose user/system and operations individually; enter reason; inspect difference; cancel or confirm local-only note. Switch Salma and navigate Finance to demonstrate denial. In mobile, sign in as Youssef, stage a manual count, inspect activity, then simulate session revocation. This is usability behavior, not a penetration test or a proof of native security.

## 9. Required owner/security decisions

Approve or revise Admin responsibility; operation catalogue and delegation; MFA/recovery/step-up; emergency access; organization versus privilege; review cadence and reviewers; native distribution; secure storage/session contract; offline drafts and private-cache behavior; notification minimization; device support; localization; real Android/iOS usability/accessibility study. Consult `DECISIONS-AND-LIMITATIONS.md` before implementation.
