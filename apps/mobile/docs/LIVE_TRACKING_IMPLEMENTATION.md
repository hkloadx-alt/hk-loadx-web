# HK LOADX Live Trip Tracking

## Current implementation

- Drivers start GPS sharing only after the explicit active-trip consent prompt.
- The existing background location task sends authenticated GPS batches through `sync_trip_location_batch`.
- The database RPC validates the active trip, assigned Driver, consent version, coordinate ranges, and capture time.
- Shipper and Admin screens read only the rows returned by `get_authorized_live_trip_locations`.
- The mobile screens now subscribe to Supabase Realtime changes for `trip_live_locations`, with a slower 30-second refresh as a recovery path.
- Shipper and Admin can expand an in-app native map for the latest authorised GPS point. iOS uses Apple Maps; Android uses Google Maps.

## Required activation steps

1. Review and approve `supabase/migrations/20270102090000_enable_authorized_live_trip_realtime.sql`.
2. Apply that migration to a non-production test database first. It grants authenticated SELECT only through the existing Admin/owning-Shipper authorisation RPC and adds the live-location table to `supabase_realtime`.
3. Verify RLS and Realtime delivery with separate Admin, owning Shipper, unrelated Shipper, Driver, and signed-out test accounts.
4. Before the Android map can load Google tiles, create a restricted Google Maps Android SDK key for package `com.hkloadx.app` and add it as the GitHub Actions repository secret `GOOGLE_MAPS_API_KEY`. Restrict it to the Android package and the relevant signing-certificate SHA-1 fingerprint. Do not commit the key.
5. Build and test the Android APK and an iOS build on real devices. Confirm foreground/background behaviour, stale GPS handling, app restart recovery, and stop-after-delivery behaviour.

## Not yet enabled

- The Realtime migration is prepared on this feature branch only. It has **not** been applied to the production Supabase project.
- No production deployment has been performed.
- Android Google Maps tiles require the restricted API key above. iOS uses the native Apple Maps provider.
- A live location is marked stale by the existing database RPC when the latest GPS capture is older than 90 seconds. The UI must never imply a live fix when the database reports stale or waiting-for-GPS.
- Transporter-specific location access remains restricted until a separately reviewed ownership policy is implemented. The existing authorised feed exposes active trip locations only to HK LOADX Admin and the owning Shipper.
