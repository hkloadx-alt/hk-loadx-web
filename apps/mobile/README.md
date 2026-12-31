# HK LOADX Android App

Native mobile app workspace, isolated from the existing Next.js website.

## Stack
- Expo SDK 58 (stable) / React Native 0.88
- TypeScript
- Existing HK LOADX Supabase project and role model
- Existing account sign-in (email + password)

## Local setup
1. Install Node.js 22.13+ and Android Studio / Android SDK.
2. Copy `.env.example` to `.env` and set the existing Supabase project URL and public anon key. Never put a service-role key in the app.
3. From this directory run `npm install`.
4. Run `npx expo install --fix`, then `npm run typecheck`.
5. Run `npx expo start` and press `a` for an Android emulator, or use a development build on a physical Android device.

## Current phase
- App identity, Android package ID, dark navy/gold visual foundation.
- Supabase session persistence and email/password sign-in.
- Role lookup from `profiles.role` and role-specific landing shell.
- No operational workflow is exposed as complete yet. Company load creation, order tracking, transporter fleet assignment, driver trip/POD, admin operations and payment screens are the next implementation phases.

## Security
- Only the public Supabase anon key belongs in the app.
- All authorization must remain enforced by Supabase RLS and server-side RPCs. A role-based screen is navigation, not an authorization boundary.
- Never expose company/driver/transporter private contact details across roles.
