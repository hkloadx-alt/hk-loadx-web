-- Enable secure Supabase Realtime delivery for authorised active-trip GPS fixes.
-- This migration is prepared on the feature branch only; it is not applied to production.

grant select on table public.trip_live_locations to authenticated;

drop policy if exists "Authorised users read active trip live locations"
  on public.trip_live_locations;

create policy "Authorised users read active trip live locations"
  on public.trip_live_locations
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.get_authorized_live_trip_locations() authorised
      where authorised.trip_id = trip_live_locations.trip_id
    )
  );

do $publication$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'trip_live_locations'
  ) then
    alter publication supabase_realtime
      add table public.trip_live_locations;
  end if;
end;
$publication$;
