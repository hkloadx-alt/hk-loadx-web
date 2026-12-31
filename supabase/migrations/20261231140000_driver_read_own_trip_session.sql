-- Allow a Driver to restore and monitor only their own active trip session.
-- Company and Admin tracking continues through get_authorized_live_trip_locations().

grant select on public.trip_sessions to authenticated;

drop policy if exists "Drivers read own trip sessions" on public.trip_sessions;
create policy "Drivers read own trip sessions"
on public.trip_sessions
for select
to authenticated
using (
  exists (
    select 1
    from public.drivers d
    where d.id = trip_sessions.driver_id
      and d.user_id = (select auth.uid())
  )
);
