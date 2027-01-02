# HK LOADX Live Trip Tracking

## Current implementation

- Drivers start GPS sharing only after the explicit active-trip consent prompt.
- The existing background location task sends authenticated GPS batches through `sync_trip_location_batch`.
- The database RPC validates the active trip, assigned Driver, consent version, coordinate ranges, and capture time.
- Shipper and Admin screens read only the rows returned by `get_authorized_live_trip_locations`.
- The mobile screens subscribe to Supabase Realtime changes for `trip_live_locations`, with a slower 30-second refresh as a recovery path.
- iOS shows an embedded native Apple Maps view for the latest authorised GPS point.
- Android shows the verified latest GPS coordinates and opens the location in the user's installed map app through a standard Maps URL. This avoids the Google Maps Android SDK key and Google Maps Platform billing requirement. The map app may be Google Maps or another compatible app installed by the user.

## Required activation steps

1. Review and approve `supabase/migrations/20270102090000_enable_authorized_live_trip_realtime.sql`.
2. Apply that migration to a non-production test database first. It grants authenticated SELECT only through the existing Admin/owning-Shipper authorisation RPC and adds the live-location table to `supabase_realtime`.
3. Verify RLS and Realtime delivery with separate Admin, owning Shipper, unrelated Shipper, Driver, and signed-out test accounts.
4. Build and test the Android APK and an iOS build on real devices. Confirm foreground/background behaviour, stale GPS handling, app restart recovery, map-app handoff, and stop-after-delivery behaviour.

## Not yet enabled

- The Realtime migration is prepared on this feature branch only. It has **not** been applied to the production Supabase project.
- No production deployment has been performed.
- Android does not require a Google Maps SDK key for the external map handoff. No Google Cloud Billing setup is needed for this Android location-opening flow.
- iOS uses the native Apple Maps provider.
- A live location is marked stale by the existing database RPC when the latest GPS capture is older than 90 seconds. The UI must never imply a live fix when the database reports stale or waiting-for-GPS.
- Transporter-specific location access remains restricted until a separately reviewed ownership policy is implemented. The existing authorised feed exposes active trip locations only to HK LOADX Admin and the owning Shipper.

## Cost and provider notes

- The Android map handoff uses a standard URL and does not call the Google Maps SDK or Google Maps Platform Maps API. No Google Cloud project, API key, or Billing setup is required for this flow.
- Opening a third-party map app may use the user's mobile data and is subject to that app's own terms.
- This design avoids introducing a paid tile-hosting dependency. Embedded, unlimited, commercial map tiles cannot be promised at zero cost without a separately verified provider or self-hosting plan.
