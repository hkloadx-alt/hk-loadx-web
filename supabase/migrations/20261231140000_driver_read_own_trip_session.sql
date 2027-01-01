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

create or replace function public.get_my_active_trip_session()
returns table (
  id uuid,
  load_id uuid,
  status text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select s.id, s.load_id, s.status
  from public.trip_sessions s
  join public.drivers d on d.id = s.driver_id
  join public.profiles p on p.id = d.user_id
  where d.user_id = (select auth.uid())
    and p.role = 'driver'
    and d.verification_status = 'approved'
    and d.account_status = 'active'
    and s.status = 'active'
    and s.location_permission_confirmed_at is not null
    and length(trim(coalesce(s.location_consent_version, ''))) > 0
  order by s.started_at desc
  limit 1;
$function$;

revoke all on function public.get_my_active_trip_session() from public, anon;
grant execute on function public.get_my_active_trip_session() to authenticated;

comment on function public.get_my_active_trip_session() is
  'Returns only the authenticated approved Driver own active trip session; no location coordinates are exposed.';
