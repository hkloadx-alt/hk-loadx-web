-- GPS coordinates are visible only to HK LOADX Admin and the Company owning the order.
-- Executives and Transporters must not receive driver live-location data.

create or replace function public.get_authorized_live_trip_locations()
returns table (
  trip_id uuid,
  load_id uuid,
  pickup_city text,
  drop_city text,
  trip_status text,
  trip_started_at timestamptz,
  latitude double precision,
  longitude double precision,
  accuracy_m numeric,
  speed_mps numeric,
  heading_degrees numeric,
  location_captured_at timestamptz,
  location_received_at timestamptz,
  location_status text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    s.id,
    s.load_id,
    l.pickup_city,
    l.drop_city,
    s.status,
    s.started_at,
    loc.latitude,
    loc.longitude,
    loc.accuracy_m,
    loc.speed_mps,
    loc.heading_degrees,
    loc.captured_at,
    loc.received_at,
    case
      when loc.trip_id is null then 'waiting_for_gps'
      when loc.captured_at < now() - interval '90 seconds' then 'stale'
      else 'live'
    end
  from public.trip_sessions s
  join public.loads l on l.id = s.load_id
  left join public.trip_live_locations loc on loc.trip_id = s.id
  where s.status = 'active'
    and s.location_permission_confirmed_at is not null
    and length(trim(coalesce(s.location_consent_version, ''))) > 0
    and (select auth.uid()) is not null
    and (
      public.is_hkloadx_admin()
      or exists (
        select 1
        from public.companies c
        join public.profiles p on p.id = c.user_id
        where c.id = l.company_id
          and c.user_id = (select auth.uid())
          and c.verification_status = 'approved'
          and c.account_status = 'active'
          and p.role = 'company'
      )
    )
  order by s.started_at desc;
$function$;

revoke all on function public.get_authorized_live_trip_locations() from public, anon;
grant execute on function public.get_authorized_live_trip_locations() to authenticated;

comment on function public.get_authorized_live_trip_locations() is
  'Returns active trip GPS only to HK LOADX Admin and the Company owning each load. Executives and Transporters are excluded.';
