# HK LOADX Android App

Native Android app workspace, isolated from the existing Next.js website.

## Stack
- Expo SDK 58 / React Native 0.88 / TypeScript
- Existing HK LOADX Supabase project and role model
- Existing email + password sign-in with persistent mobile sessions

## Local setup
1. Install Node.js 22.13+ and Android Studio / Android SDK.
2. Copy `.env.example` to `.env` and set the existing Supabase project URL and public anon key. Never put a service-role key in the app.
3. From this directory run `npm install`.
4. Run `npx expo install --check`, `npx expo-doctor`, and `npm run typecheck`.
5. Run `npx expo start` for development, or build a standalone APK with the Android preview workflow.

## Implemented foundation
- HK LOADX navy/gold app identity and animated launch screen.
- Supabase email/password authentication, persistent session, role lookup and sign-out.
- Role-aware landing shells for Company, Individual Driver, Transporter, Admin and Executive.
- Driver: assigned-load list, accept/reject actions, and foreground GPS capture when starting an accepted trip.
- Transporter: own-fleet-only data loading, approved Driver/Vehicle selection, assignment of its own fleet to Admin-assigned loads, and business/vehicle KYC status checklist.
- Android preview workflow builds a release APK and verifies that the JavaScript bundle is packaged before publishing the artifact.

## Not yet complete
- Company: quote/load creation, order tracking, insurance uploads and payment screens.
- Transporter: actual KYC file picker/upload, vehicle registration and driver onboarding/invitation.
- Driver: KYC/licence upload, complete trip lifecycle and proof-of-delivery upload.
- Admin/Executive: operational load assignment, document review, payment and payout controls.
- End-to-end validation against the approved live Supabase schema and on physical Android devices.

The current preview APK is not a production-ready app. The trip GPS and Transporter KYC SQL migrations are prepared on the feature branch only; they have not been applied to the live database.

## Security
- Only the public Supabase anon key belongs in the app.
- All authorization must remain enforced by Supabase RLS and server-side RPCs. A role-based screen is navigation, not an authorization boundary.
- Transporters may only access their own fleet. Never expose company/driver/transporter private contact details across roles.
- GPS is requested only when the Driver starts a trip; no background tracking is implemented.
