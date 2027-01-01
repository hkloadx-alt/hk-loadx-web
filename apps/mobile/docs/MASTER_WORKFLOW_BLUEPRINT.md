# HK LOADX Mobile App — Master Workflow Blueprint

**Status:** Planning baseline for Android and iOS  
**Branch:** `feature/mobile-master-blueprint-2027`  
**Scope:** Mobile app workflows, screen structure, motion/interaction rules and acceptance criteria. This document does not authorize production deployment, live database changes, PR merge, or changes to the existing website.

## 1. Product direction

Build one unified HK LOADX mobile app for **Shippers, Drivers, Transporters, Admins and Super Admins**. The app adapts the workspace to the authenticated user's server-authorized role. Admin remains available in the separate secure web dashboard and also receives a complete mobile operations workspace.

The app should feel premium and modern while staying fast, predictable and easy for first-time users. Keep the existing navy/gold brand direction and the existing HK LOADX launch animation as the visual baseline; refine it rather than replacing it with an unrelated animation concept.

## 2. Non-negotiable rules

- Preserve current working flows, data, role identifiers, routes, Supabase project, WhatsApp Support and website integrations.
- Keep customer-facing language as **Shipper** where appropriate; preserve existing database identifiers such as `company`, `companies`, and `company_id` unless a separately approved migration is designed.
- Never reveal direct Driver/Transporter contact details to a Shipper. Communication remains through HK LOADX-controlled support/workflows.
- Shippers request a quote; Admin controls quote approval, final rates, dispatch and payout rules.
- Company advance is Admin-configurable per load (default 30%; supported policy values 20/30/50 as configured). Transporter advance is released only after the Shipper's advance is received. Balance follows delivery and document verification.
- Payments are directed only to official HK LOADX bank/UPI details. Keep incoming payment verification separate from outgoing transporter payout.
- Goods-in-Transit / Marine Cargo insurance is a dispatch gate. Check insurer, policy number, insured value against invoice value, validity and theft cover where applicable. Do not bypass missing or invalid evidence.
- Driver live-trip location requires separate explicit consent for the active trip. Registration location remains optional; skipping it must not block registration.
- Admin/Super Admin controls must be hidden from non-admin roles and protected by server-side authorization, not merely hidden UI.
- Emergency Override is Admin-only, audited and must never falsify KYC, insurance, legal, payment or delivery completion.
- No production deploy, PR merge, live Supabase migration or live data mutation without separate explicit approval.

## 3. Role workspaces and navigation

### 3.1 Shipper

**Primary navigation:** Home · Loads · Payments · Documents · Support · Profile

| Screen | Main actions | Key states |
|---|---|---|
| Home | Post a load, view active order, see pending actions | Draft, awaiting quote, action required, in transit, delivered |
| Post Load | Pickup/drop, material, truck type, weight, date, notes, optional documents | Draft, submitted |
| Quote & Rate | View HK LOADX quote, submit counter-offer where enabled, view negotiation history | Awaiting HK LOADX, offer submitted, agreed, declined/expired |
| Load Details | View order timeline, assigned status and approved tracking view | Under review, insured, assigned, picked up, in transit, delivered |
| Insurance | Upload/resubmit policy and invoice evidence | Missing, pending, verified, rejected with reason |
| Payments | See official payment instructions, submit transaction reference/receipt | Advance due, review pending, paid, balance due, settled |
| Documents | View invoices, receipts, POD status and downloadable documents | Available, processing, unavailable |
| Help & Support | HK LOADX-controlled support and WhatsApp Support entry | Open, in progress, resolved |
| Profile | Business details, KYC, notification/language/location settings | Incomplete, pending, approved, action required |

**Shipper flow**
1. Enter a short load request; do not force a complex company onboarding before a quote request where the current guest-quote policy allows it.
2. Verify email/guest identity using the existing approved flow.
3. HK LOADX Admin reviews the request and confirms missing details.
4. Shipper receives a quote and can accept or counter where permitted.
5. Shipper uploads/updates insurance evidence if required.
6. Admin verifies insurance and completes vehicle/driver assignment.
7. Shipper pays the configured advance to official HK LOADX payment details.
8. Shipper sees dispatch and consent-authorized trip progress.
9. Shipper receives delivery/POD status and invoice.
10. Shipper pays balance; final settlement appears after verification.

### 3.2 Driver

**Primary navigation:** Home · Assigned Loads · Trips · Documents · Earnings · Support · Profile

| Screen | Main actions | Key states |
|---|---|---|
| Home | Online/offline availability, assigned trip, next required action | Unavailable, available, assigned, active trip |
| My Vehicle | Register/update vehicle, upload RC/photo and required documents | Pending, approved, rejected, expired |
| KYC & Documents | Upload licence, identity/address evidence and expiry dates | Missing, pending, approved, rejected, expired |
| Assigned Loads | View only loads assigned to this driver; accept/reject if enabled | Offered, accepted, rejected, cancelled |
| Trip Details | Pickup/drop instructions and order reference | Assigned, accepted, ready for pickup |
| Active Trip | Start trip, optional consent prompt for tracking, trip progress | Not started, active, paused/permission unavailable, completed |
| Delivery Proof | Capture delivery photo, receipt where required, receiver details | Draft, submitted, under review, verified, resubmit |
| Earnings | View verified payout entries and status | Pending, processing, paid |
| Support/Profile | HK LOADX support, language and permission settings | Available |

**Driver flow**
1. Register and choose optional registration location permission (Allow / Skip for now).
2. Complete Driver KYC and register a vehicle.
3. Admin verifies required personal and vehicle documents.
4. Admin matches a compatible approved vehicle/Driver to an eligible load.
5. Driver receives the offer and accepts/rejects if that action is enabled for the assignment.
6. Before live tracking, explain purpose and audience and ask for separate consent. Declining tracking must not silently start it; show the operational next step to contact Admin.
7. Driver starts the trip and updates milestones.
8. Driver submits POD photo, receipt if required, receiver name/mobile.
9. Admin verifies POD; rejected evidence shows a reason and resubmission path.
10. Driver sees payout only when Admin records a valid outgoing payment.

### 3.3 Transporter

**Primary navigation:** Home · Loads · Fleet · Drivers · Payments · Documents · Support · Profile

| Screen | Main actions | Key states |
|---|---|---|
| Home | Fleet availability, assigned work, pending actions | Active, pending, action required |
| Available/Assigned Loads | View only transporter-eligible load information and rate/status | Available, offered, assigned, active, completed |
| Fleet | Add/edit vehicles, availability and document status | Pending, approved, unavailable, expired |
| Drivers | Invite/manage linked drivers and view eligibility | Invited, joined, pending, active, suspended |
| Load Details | Assignment details, operational updates, no direct Shipper contact exposure | Assigned, accepted, in transit, delivered |
| Payments | View advance/balance/payout ledger and transaction references | Not due, eligible, pending, paid |
| Documents | Business KYC, vehicle documents and renewals | Missing, pending, approved, rejected, expired |
| Reports | Fleet use and completed-load summary | Date-filtered summary |
| Support/Profile | HK LOADX support and settings | Available |

**Transporter flow**
1. Register business and submit KYC.
2. Add fleet vehicles and link/invite Drivers.
3. Admin verifies business, vehicle and Driver evidence.
4. Admin offers/matches eligible work; no direct Shipper contact is exposed.
5. Transporter/Driver follows the assignment acceptance process configured by Admin.
6. Track work and submit required operational updates.
7. View payable advance only after the Shipper advance is received and payout conditions are satisfied.
8. View balance after delivery/POD verification and Admin settlement.

### 3.4 Admin and Super Admin

Admin and Super Admin have a dedicated mobile **Operations Control Centre** on Android and iOS, alongside the existing secure web dashboard. The mobile version must provide the same authorized operational capabilities, reorganized for a small screen.

**Primary navigation:** Overview · Orders · Verification · Fleet · Finance · More

| Module | Screens/actions |
|---|---|
| Overview | Business KPIs, new loads, pending KYC, insurance queue, POD queue, payment queue, active trips, exceptions |
| Orders | Search/filter loads, inspect full load details, confirm quote, manage negotiation, assign/reassign, update operational status |
| User Management | Shippers, Drivers, Transporters, Executives; account state and role-aware access |
| KYC & Documents | Personal/business/vehicle document review, expiry checks, approve/reject with mandatory reason |
| Fleet & Matching | Approved Driver/vehicle/transporter availability, compatibility, manual compatible override with reason |
| Rates | Shipper quote, final company rate, transporter/Driver payout rate, negotiation history |
| Insurance | Insurer/policy/value/date/theft-cover checks; reject with reason; block dispatch until valid |
| Finance | Incoming payment review, official payment instructions, configurable advance, outgoing payout, balance and settlement ledger |
| POD & Delivery | Secure evidence review, approve/reject with reason, final delivery gate |
| Live Trips | Authorized active-trip map/list, stale GPS indicator, last update and trip status |
| Complaints & Disputes | Case intake, linked order, notes, evidence, resolution and audit trail |
| Executive Access | Create/manage Executive accounts and granular permissions |
| Super Control | Exceptional Admin-only order handling, gated actions, reason and confirmation |
| Audit Logs | Who, when, order/entity, action, before/after values, reason and outcome |
| Reports & Analytics | Loads, conversion, revenue, payout, fleet performance, pending queues and date filters |
| App Configuration | Approved operational settings, notification templates, language/content settings |
| Security | Session/device controls, role permissions, sensitive-action re-authentication and access review |

**Admin action safeguards**
- Confirm destructive, financial, permission-changing and override actions.
- Re-authenticate for high-risk actions where supported.
- Record actor identity, timestamp, target, exact before/after values, reason and result in a protected audit record.
- Enforce role checks and business rules server-side.
- Executive permissions remain granular; Executive is not equivalent to Admin.
- Super Admin powers are limited to explicitly authorized accounts; never infer Super Admin from a client-side flag.
- Emergency Override may move an order through exceptional operational steps, but cannot mark unfulfilled legal, KYC, insurance, payment or POD requirements as completed. Record each permitted override and any unresolved blocker.

## 4. Canonical load lifecycle

`Request received → Admin review → Quote/rate negotiation → Insurance verification → Driver/vehicle matching → Shipper advance received → Dispatch → Pickup → In transit → Delivery/POD submitted → POD verified → Balance received → Transporter payout/final settlement → Closed`

At every stage show:
- Current status in plain language.
- What has already happened.
- Who must act next (Shipper / Driver / Transporter / Admin).
- Any blocker and a clear next action.
- A timestamp and relevant evidence where available.

Do not allow the UI animation to imply that a business stage has completed before the server confirms it. A failed network request must leave the real status unchanged.

## 5. Premium motion and interaction system

### Brand launch
- Retain the current HK LOADX logo, navy background, gold accent, orbit/glow and tagline direction as the baseline.
- Improve timing, easing, visual hierarchy and responsiveness; avoid replacing it with a different globe/truck concept unless separately approved.
- Keep the launch sequence short and never delay access to the app for decorative animation once initialization is complete.

### In-app motion
- Screen transitions: subtle fade/slide, consistent duration and no disorienting movement.
- Cards: restrained entrance motion; avoid animating every item in long lists.
- Load lifecycle: a clear progress/timeline animation driven by confirmed backend state.
- Live trip: map marker movement only from fresh, authorized location updates; show stale/no-signal states honestly.
- Buttons: immediate press feedback, disabled/loading state and clear success/failure feedback.
- Forms: gentle validation feedback and progress between steps; preserve entered data on recoverable errors.
- Payments: animate only after verified server response; never show a paid/success state optimistically.
- Documents: upload progress, completion and retry states.
- Notifications: brief, non-blocking transitions.

### Performance and accessibility
- Target smooth 60 FPS on supported devices; degrade gracefully on lower-end Android phones.
- Prefer native-driver transforms/opacity for decorative motion; avoid expensive continuous layout animation.
- Avoid large looping effects on dashboard screens and stop animations when screens are unfocused or app is backgrounded.
- Respect Reduce Motion / system accessibility preferences; provide a low-motion path.
- Maintain readable contrast, touch targets, screen-reader labels and text scaling.
- Animation must never delay taps, hide critical information or change business state.

## 6. Global usability standards

- One primary action per screen; secondary actions remain visually quieter.
- Use plain English initially, with Marathi and Hindi localization planned without changing legal/financial meaning.
- Keep common tasks short; use progressive disclosure for advanced/optional fields.
- Use searchable lists, sensible filters, empty states, skeleton loading and clear retry actions.
- Support intermittent networks: show offline/stale state, preserve safe drafts and retry idempotently where supported.
- Use confirmation for irreversible actions; explain why a permission is requested and how to change it later.
- Never display private documents or personal contact details to unauthorized roles.
- Keep support entry discoverable and preserve existing WhatsApp Support behavior.

## 7. Delivery sequence

### Phase 0 — Audit and baseline
- Map current mobile screens, state, queries/RPCs, role guards and existing animation.
- Record existing working behavior and known gaps.
- Confirm Android/iOS configuration and current CI build path.
- No live database or production changes.

### Phase 1 — Navigation and role experience
- Refine role-specific navigation and screen hierarchy.
- Preserve existing role identifiers and backend contracts.
- Add shared loading, empty, error and confirmation patterns.

### Phase 2 — Shipper journey
- Post load, quote/rate, insurance, order timeline, payment and documents.

### Phase 3 — Driver journey
- KYC/vehicle, assignment, acceptance, consent-based active trip, POD and earnings.

### Phase 4 — Transporter journey
- Business KYC, fleet/driver management, assigned loads, documents and payout ledger.

### Phase 5 — Admin/Super Admin mobile control centre
- Mobile-adapted queues and detail screens for all authorized admin functions.
- Audit safeguards, sensitive-action confirmations and server-side authorization.
- Super Control only after its audit and policy gates are verified.

### Phase 6 — Motion, accessibility and resilience
- Polish launch and in-app transitions.
- Add Reduce Motion support, offline/error states and performance checks.

### Phase 7 — Verification
- TypeScript/build checks and CI APK/IPA build checks where configured.
- Role-by-role permission tests, workflow-state tests and regression checks.
- Physical Android and iOS device testing must be recorded separately; CI success is not proof of physical-device validation.
- Present changes for review. No deployment, merge or live migration without separate approval.

## 8. Definition of done

A workflow is complete only when:
1. Its screens and actions work for the intended role.
2. Unauthorized roles cannot access the action or its data through direct requests.
3. Existing website, WhatsApp Support and current mobile workflows still work.
4. Loading, empty, error, offline and success states are clear.
5. Server-confirmed status is the source of truth; animation never fabricates completion.
6. Accessibility and reduced-motion behavior are respected.
7. Build/type checks pass and test evidence is recorded.
8. Any schema or live operational change is separately reviewed and explicitly approved.

## 9. Initial codebase audit notes

The current mobile app already contains a single Expo/React Native entry point with role values including `admin`, `executive`, `company`, `driver`, `transporter` and `pending`; it also contains a `BrandLaunchScreen`, trip-location handling, Admin workspace data loading and role-specific operational state. Therefore, implementation should begin with a careful screen/permission inventory and targeted improvements—not a rewrite or a new parallel app architecture.

This blueprint is the product/workflow baseline. It does not assert that all listed screens are already implemented.
