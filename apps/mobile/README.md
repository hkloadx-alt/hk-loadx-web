# HK LOADX Android App

Native Android app workspace, isolated from the existing Next.js website.

## Stack
- Expo SDK 58 / React Native 0.88 / TypeScript
- Existing HK LOADX Supabase project and role model
- Email + password sign-in with persistent mobile sessions
- Private document uploads to the existing `hkloadx-private-documents` bucket

## Local setup
1. Install Node.js 22.13+ and Android Studio / Android SDK.
2. Copy `.env.example` to `.env` and set the existing Supabase project URL and public publishable/anon key. Never put a service-role key in the app.
3. From this directory run `npm install`.
4. Run `npx expo install --check`, `npx expo-doctor`, and `npm run typecheck`.
5. Run `npx expo start` for development, or build a standalone APK with the Android preview workflow.

## Implemented native workflows

### All roles
- HK LOADX navy/gold identity, animated launch screen, secure sign-in, persistent sessions and sign-out.
- Login links to Shipper Quick Load, Individual Driver and Transporter registration routes.
- Role-aware screens for Shipper, Individual Driver, Transporter, Admin and Executive.
- Private document upload with file-type and size checks.

### Shipper
- Load and quote status, rate negotiation, insurance upload/resubmission and verification status.
- Shipper KYC checklist and private document upload.
- Shipper payment submission with advance/full/balance stages, UPI/bank transfer reference and receipt attachment.
- Payment history, invoice list and authorised live trip tracking for the Shipper's own orders.

### Individual Driver
- Assigned trip list, accept/reject and trip start.
- Driver KYC uploads and personal vehicle registration.
- Vehicle RC, insurance, permit and fitness document uploads with expiry checks.
- Explicit location-sharing consent, Android background location foreground-service tracking (with foreground-only fallback), and automatic stop after verified POD.
- Delivery proof photo (JPG/PNG/WEBP, max 5 MB), optional receipt PDF (max 10 MB), receiver name/mobile and rejected-POD resubmission.

### Transporter
- Strict own-fleet-only access; no HK LOADX shared Driver pool or other Transporters' Drivers.
- Business KYC uploads, own vehicle registration, RC/photo and insurance/permit/fitness documents.
- Secure one-time Driver invitation link with seven-day expiry; invited Driver completes their own registration and KYC.
- Admin-assigned orders, selection of only the Transporter's own approved Driver and Vehicle, and payout history.

### Admin
- Shipper/Transporter/Driver account approval gated by verified KYC.
- Shipper, Driver and Transporter KYC document review.
- Individual and Transporter vehicle approval only after RC, insurance, permit and fitness are approved and unexpired.
- Quote/rate negotiation, assignment to an approved independent Driver or approved Transporter, incoming payment review and outgoing payout controls.
- Executive permission management and live GPS view of active trips.

### Executive
- Permission-controlled assigned-order workspace.
- No live GPS access. Live GPS is restricted to HK LOADX Admin and the Shipper owning the order.

## Preview / validation status
- Android preview workflow builds a standalone release APK and checks that the JavaScript bundle is packaged.
- GitHub Actions also runs Expo dependency validation, Expo Doctor and TypeScript checks on the feature branch.
- Physical Android installation, authenticated end-to-end workflows and final location-permission behaviour still require device testing.
- This is a feature-branch preview, not a production release. PR #74 must remain unmerged until reviewed.

## Pending database activation
The following additive migrations are prepared on the feature branch and are **not applied to the live Supabase project**:
- Transporter KYC document register.
- Individual Driver and owned-vehicle KYC document register.
- Shipper KYC document register.
- Driver-only read access to the Driver's own active trip session.
- Live GPS access restriction to HK LOADX Admin and the Shipper owning the order.
- Secure Admin assignment to independent Drivers, with latest Driver/vehicle KYC, insurance, capacity and double-booking checks.
- Secure Transporter fleet assignment, with latest Driver KYC and own-fleet vehicle document/expiry checks.
- Driver KYC and vehicle KYC revalidation again at Driver acceptance and trip start.

KYC upload/review, account approval, assignment and trip-start gates require these migrations to be applied before they can work against the live project. Do not apply them without explicit approval.

## Security
- Only the public Supabase publishable/anon key belongs in the app. Never bundle a service-role or secret key.
- Role-based screens are navigation only; Supabase RLS and server-side RPCs enforce authorization.
- Transporters may only access their own fleet. Shipper users never see Driver/Transporter private contact details.
- Driver GPS starts only after an explicit consent prompt and OS location permission. Coordinates are served only to HK LOADX Admin and the Shipper linked to the load; they are not exposed to Transporters or Executives.
- Background tracking uses an Android foreground-service notification and stops after delivery proof is verified. If background permission is declined, tracking is foreground-only while the app remains open.
