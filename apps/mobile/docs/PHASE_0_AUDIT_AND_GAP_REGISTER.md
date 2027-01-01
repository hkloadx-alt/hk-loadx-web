# HK LOADX Mobile App — Phase 0 Audit & Gap Register

**Audit date:** 2027-01-01  
**Branch:** `feature/mobile-master-blueprint-2027`  
**Scope:** Read-only source audit of the mobile app, role flows, Supabase calls/migration prerequisites, app configuration and CI.  
**Safety:** No live Supabase project, production website, user data, or production deployment was changed.

## 1. Baseline

- One Expo / React Native app, with role identifiers `admin`, `executive`, `company` (customer-facing Shipper), `driver`, `transporter`, and `pending`.
- Main implementation currently lives in `apps/mobile/App.tsx` (about 3,566 lines); supporting modules are `QuickLoadRequest.tsx`, `ConnectLoadWhatsApp.tsx`, and `src/lib/supabase.ts`.
- Supabase client uses the existing project URL and public anon/publishable key; invalid configuration fails safely without crashing app initialization.
- Existing WhatsApp Support / load-connect component is present and must be preserved.
- The preferred brand launch animation includes globe/orbit glow, truck reveal and bob, spinning wheels, moving road dashes, logo reveal, tagline and progress. This is the existing visual direction, not a replacement concept.
- Android Expo configuration exists. The current workflows build an Android preview APK and run dependency/Expo Doctor/TypeScript checks.

## 2. Existing workflow coverage found

| Area | Existing implementation evidence | Audit status |
|---|---|---|
| Authentication | Persistent Supabase session, role lookup from `profiles`, sign-in, password reset, sign-out | Present; needs end-to-end role testing |
| Shipper | Load request, quote negotiation, insurance, KYC, payments/receipt, invoices, delivery status and own-order GPS access | Substantial coverage; needs workflow/state tests |
| Driver | Assigned loads, accept/reject, vehicle/KYC, active trip GPS consent, background tracking, POD photo/receipt and resubmission, payout view | Substantial coverage; needs permission and device tests |
| Transporter | Business KYC, own fleet, own Drivers/invites, assigned loads, vehicle assignment, payout history | Substantial coverage; needs ownership/negative-access tests |
| Admin | Load/quote queue, KYC review, vehicle review, insurance/POD/payment review, Driver/Transporter assignment, rate controls, outgoing payouts, Executive permissions, live-trip list/map link | Partial Operations Centre; missing several blueprint modules |
| Executive | Server permission lookups and assigned operations list | Basic; granular action screens need verification |
| WhatsApp | Existing Connect Load WhatsApp modal and deep link | Present; preserve unchanged |
| Launch animation | Restored globe/orbit/truck/road/logo animation on the feature branch | Present in source; build/device verification pending |

## 3. Confirmed gaps against the blueprint

1. **Navigation / information architecture:** the app is still primarily a long, role-conditional scroll workspace rather than the planned role-specific mobile navigation with clear Home, Orders, Documents, Payments, Fleet, Support and Profile destinations.
2. **Admin Operations Control Centre:** operational queues exist, but the blueprint's dedicated Overview/KPI dashboard, searchable/filterable Orders, structured User Management, Disputes, Audit Logs, Reports/Analytics, App Configuration and Security/Device controls are not yet complete as dedicated modules.
3. **Super Control mobile workflow:** database migrations define an Admin-checked, append-only audit foundation and a guarded status-transition RPC. The mobile app still needs a complete, reason-required review/action/audit UI wired to those exact server contracts. No client-side bypass should be introduced.
4. **In-app live map:** Admin and Shipper currently receive authorized location rows, with a link to open an external Google Maps URL. A native in-app map, freshness indicator, marker interpolation and clear offline/stale presentation remain outstanding. Do not invent GPS points.
5. **Notifications:** there is no complete in-app notification centre or push-notification workflow in the current mobile package/source.
6. **Resilience and accessibility:** systematic offline/draft/retry states, Reduce Motion handling, screen-reader coverage, text scaling and reduced-motion/performance checks remain to be implemented and tested.
7. **iOS verification:** Expo app configuration includes iOS location permission settings, but the inspected CI workflow only produces Android APKs. An iOS build/check path and physical iOS testing are outstanding.
8. **Automated tests:** current CI runs Expo dependency validation, Expo Doctor and TypeScript; no role-permission, RPC contract, state-machine or end-to-end tests were found in the mobile package.

## 4. Backend / security prerequisites

- Mobile role visibility is not an authorization boundary. Every privileged operation must continue to rely on Supabase RLS and server-side RPC authorization.
- The branch contains prepared additive migrations for KYC, Driver/vehicle assignment, GPS authorization, verified POD and Super Control. The README explicitly records that these are not applied to the live Supabase project.
- Do not activate a screen that depends on an unapplied migration and claim it is operational against production. Implement against verified contracts, keep it safely unavailable until the corresponding separately approved migration is applied, and never make a live schema change without explicit approval.
- Super Control may change workflow sequencing only where its database function permits. It must never manufacture Driver acceptance, GPS consent, insurance approval, KYC, verified POD or payment facts.
- Keep Driver GPS opt-in separate from registration location; stop active tracking after verified delivery as the backend and task contract require.
- Preserve Shipper privacy: no direct Driver/Transporter contact details. Transporter access remains limited to its own fleet and linked Drivers. Executive access remains permission-scoped and excludes live GPS unless separately authorized.

## 5. CI configuration issue corrected

The mobile CI and Android APK preview workflows did not include `feature/mobile-master-blueprint-2027` in their push branch filters. Both workflows now include this feature branch. A CI run and an Android APK preview run were triggered by those commits; their results are pending at the time of this audit.

## 6. Implementation order

1. Complete role/navigation structure without changing role IDs, routes or existing backend contracts.
2. Close Shipper gaps and verify load → quote → insurance → assignment → advance → trip → POD → balance/settlement.
3. Close Driver gaps and verify KYC/vehicle → assignment → acceptance → consent-based GPS → POD → earnings.
4. Close Transporter gaps and verify business KYC → own fleet/Drivers → assignment → payout.
5. Complete Admin mobile Operations Control Centre, Executive permission boundaries, audit and Super Control only against approved/available server functions.
6. Add native live map and notification centre only with authorized fresh server data and explicit permissions.
7. Add reduced-motion, accessibility, offline/error/retry handling and responsive polish.
8. Add automated workflow/security tests, Android APK and iOS build checks; record physical device testing separately.

## 7. Verification boundary

This audit is based on source inspection and migration-file review. It does not claim that the app has been installed on a physical Android/iOS device, that all authenticated Supabase operations succeed against the live project, or that any pending migration is active. CI results and device tests must be recorded when completed.
