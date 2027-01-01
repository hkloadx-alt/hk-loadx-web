# HK LOADX AI-First Mobile Design System

**Status:** Design and architecture baseline  
**Platforms:** Android and iOS  
**Scope:** Presentation tokens, future AI matching UX contracts and role-based experience. This document does not activate an AI model, change matching/dispatch decisions, alter Supabase, or authorize production deployment.

## 1. Experience direction

HK LOADX should feel like an intelligent logistics network: precise, calm, premium and operationally trustworthy. Retain the established navy/gold identity, use electric blue as a restrained intelligence/data accent, and keep information density readable on phones.

The product should communicate intelligence through useful explanations, clear operational states and timely recommendations—not decorative AI labels, fabricated scores or simulated live activity.

## 2. Shared visual foundation

The first shared token module lives at `apps/mobile/src/theme/tokens.ts`.

- **Navy / deep navy:** primary application surfaces and command areas.
- **Gold:** HK LOADX brand identity, primary emphasis and key actions.
- **Electric blue:** AI assistance, data insight and informational highlights.
- **Green / amber / red:** success, attention and blocked/error states only.
- **Spacing, radius and motion tokens:** consistent touch targets, cards and transitions across role workspaces.

Use semantic tokens rather than scattering new color literals across screens. Keep contrast readable and support system text scaling. Motion must respect Reduce Motion and must never imply that an operation completed when it has not.

## 3. AI-ready matching experience (future capability)

The future matching engine may evaluate eligible options using validated operational inputs such as:

1. Truck type and payload capacity compatibility.
2. Approved vehicle and Driver status.
3. Driver availability and active-trip eligibility.
4. Pickup proximity, only when location is available and permitted.
5. Pickup/drop route suitability and timing.
6. Insurance and other dispatch prerequisites.
7. Operational reliability signals, only where data is accurate, lawful and approved for use.

The engine must distinguish **hard eligibility gates** from **ranking preferences**. An option that fails a mandatory gate must not be promoted as assignable merely because a model gives it a high score.

### Match card contract

A future match card should show:
- Match quality or rank, only when computed by a real, versioned matching service.
- Plain-language reasons for the recommendation.
- Missing or stale signals and their timestamps.
- Mandatory eligibility checks and any blocking reason.
- Alternative eligible options where available.
- A clear Admin review / assign action subject to current permissions.

Do not display invented percentages, fake driver distances, fake availability or fictional AI recommendations in the live app. Until a real matching service is connected, use neutral labels such as **Matching readiness** or **Eligibility checks**, populated only from verified data.

## 4. Role-specific intelligence surfaces

### Shipper
- Guided load entry with clear field validation.
- Quote explanation and transparent negotiation status.
- Shipment timeline with actual verified events.
- Helpful next-action prompts; no exposure of Driver/Transporter direct contact details.

### Driver
- Assignment readiness, trip checklist and document expiry reminders.
- Route/trip assistance only from permitted, current location and trip data.
- Clear GPS consent and tracking state; never imply tracking is active without consent and a confirmed active session.

### Transporter
- Fleet availability and utilization summaries based on actual records.
- Vehicle/Driver eligibility and document renewal reminders.
- Assigned-work and payout insights with traceable source records.

### Admin / Super Admin
- Operations overview with queue counts derived from fetched records.
- Searchable load and verification queues.
- Future match recommendations with reasons, gates and audit trail.
- Admin remains the decision-maker for assignment and financial/exceptional actions unless a separately approved policy changes this.

### Executive
- Show only modules and actions authorized by server-side permission checks.
- Do not treat hidden navigation as an authorization boundary.

## 5. Interaction and state rules

Every data-driven screen should have designed states for loading, refreshing, empty, filtered-empty, error/retry, stale data, pending review, success and blocked action.

- Use skeletons or compact progress indicators without blocking unrelated navigation.
- Explain why an action is unavailable and identify the next safe step.
- Use confirmation for consequential actions; re-authenticate where the existing security policy requires it.
- Keep tap targets comfortable and layouts safe-area aware.
- Use platform-native keyboard, back navigation, accessibility labels and gestures where appropriate.
- Reduce Motion must preserve the same information and action availability without animated transitions.

## 6. Trust, security and audit boundaries

- AI recommendations are advisory until a separately approved automation policy exists.
- Server-side RLS/RPC authorization remains authoritative.
- Admin approval, vehicle/Driver verification, insurance, Shipper advance, Driver acceptance, GPS consent, POD verification and settlement gates remain intact.
- Do not allow a model or UI to fabricate completion of legal, KYC, insurance, payment or delivery requirements.
- Record future consequential Admin actions through the approved append-only audit mechanism.
- Never reveal private Driver/Transporter contact details to Shippers.
- Do not send personal or sensitive data to an external AI provider without an explicit data-governance and security review.

## 7. Delivery sequence

1. Shared tokens and role-screen visual consistency.
2. Premium operational cards, search/filter controls and consistent empty/error/loading states.
3. Verified-data eligibility explanations in Admin workflows.
4. Matching service contract and evaluation dataset, with privacy/security review.
5. Shadow-mode matching recommendations (no automated assignments).
6. Admin-reviewed pilot; measure match quality, false positives, dispatch delays and override reasons.
7. Consider automation only after explicit business, legal, safety and operational approval.

## 8. Definition of done

- Existing workflows, role identifiers, Supabase contracts, WhatsApp Support and website remain unchanged.
- Android and iOS TypeScript/build checks pass.
- No false AI score or simulated operational data.
- Role visibility and server-side permissions remain aligned.
- Accessibility, Reduce Motion, error/retry and small-screen behavior are checked.
- No production deployment, PR merge or live database migration without separate explicit approval.
