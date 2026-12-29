-- Driver-initiated, latest-location-only trip tracking for HK LOADX.
-- This migration is prepared on an isolated branch and is NOT applied to the live database.

create table if not exists public.driver_trip_locations (
  load_id uuid primary key references public.loads(id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  accuracy_m double precision not null check (accuracy_m >= 0 and accuracy_m <= 10000),
  heading_deg double precision null check (heading_deg is null or heading_deg between 0 and 360),
  speed_mps double precision null check (speed_mps is null or speed_mps between 0 and 100),
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ended_at timestamptz null
);

comment on table public.driver_trip_locations is
  'Stores only the latest GPS fix for an active HK LOADX trip; access is restricted to the assigned driver, owning company and HK LOADX Admin.';

alter table public.driver_trip_locations enable row level security;

revoke all on table public.driver_trip_locations from public, anon, authenticated;
grant select on table public.driver_trip_locations to authenticated;

drop policy if exists "Admin, assigned driver and owning company view trip location"
  on public.driver_trip_locations;

create policy "Admin, assigned driver and owning company view trip location"
  on public.driver_trip_locations
  for select
  to authenticated
  using (
    public.is_hkloadx_admin()
    or exists (
      select 1
      from public.loads l
      where l.id = driver_trip_locations.load_id
        and l.assigned_to = (select auth.uid())
        and l.status = 'in_transit'
        and exists (
          select 1 from public.drivers d
          where d.user_id = (select auth.uid())
            and d.verification_status = 'approved'
            and d.account_status = 'active'
        )
    )
    or exists (
      select 1
      from public.loads l
      join public.companies c on c.id = l.company_id
      where l.id = driver_trip_locations.load_id
        and c.user_id = (select auth.uid())
        and l.status = 'in_transit'
        and c.verification_status = 'approved'
        and c.account_status = 'active'
    )
  );

create or replace function public.driver_start_trip_with_location(
  p_load_id uuid,
  p_latitude double precision,
  p_longitude double precision,
  p_accuracy_m double precision,
  p_heading_deg double precision default null,
  p_speed_mps double precision default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_load public.loads%rowtype;
  v_company_paid numeric;
  v_required_advance numeric;
  v_rows integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required.';
  end if;

  if p_latitude is null or p_latitude not between -90 and 90
    or p_longitude is null or p_longitude not between -180 and 180
    or p_accuracy_m is null or p_accuracy_m < 0 or p_accuracy_m > 10000
    or (p_heading_deg is not null and p_heading_deg not between 0 and 360)
    or (p_speed_mps is not null and p_speed_mps not between 0 and 100) then
    raise exception 'A valid GPS location is required to start the trip.';
  end if;

  if not exists (
    select 1 from public.drivers d
    where d.user_id = v_user_id
      and d.verification_status = 'approved'
      and d.account_status = 'active'
  ) then
    raise exception 'Driver is not approved or active.';
  end if;

  select * into v_load
  from public.loads
  where id = p_load_id
    and assigned_to = v_user_id
    and status = 'accepted'
    and driver_response = 'accepted'
  for update;

  if not found then
    raise exception 'Load is not ready to start.';
  end if;

  -- Transporter-owned vehicles must still be approved and linked to this Driver
  -- at trip start; a previously assigned but later revoked fleet link cannot dispatch.
  if v_load.assigned_transporter_vehicle_id is not null
    and not exists (
      select 1
      from public.transporter_vehicles tv
      join public.transporters tr on tr.id = tv.transporter_id
      join public.drivers d on d.user_id = v_user_id
      join public.transporter_driver_links tdl
        on tdl.transporter_id = tr.id
       and tdl.driver_id = d.id
      where tv.id = v_load.assigned_transporter_vehicle_id
        and tv.assigned_driver_id = d.id
        and tv.verification_status = 'approved'
        and tr.verification_status = 'approved'
        and tr.account_status = 'active'
        and d.verification_status = 'approved'
        and d.account_status = 'active'
        and tdl.link_status = 'approved'
    ) then
    raise exception 'Transporter vehicle or Driver link is no longer approved.';
  end if;

  select coalesce(sum(amount), 0) into v_company_paid
  from public.payments
  where load_id = p_load_id
    and payment_type = 'company_payment'
    and payment_direction = 'incoming'
    and status = 'paid';

  if v_load.final_company_rate is null or v_load.final_company_rate <= 0 then
    raise exception 'Final company rate must be confirmed before dispatch.';
  end if;

  v_required_advance := v_load.final_company_rate
    * coalesce(v_load.company_advance_percent, 30) / 100;

  if v_company_paid < v_required_advance then
    raise exception 'Company advance must be received and verified before dispatch.';
  end if;

  update public.loads
  set status = 'in_transit'
  where id = p_load_id
    and assigned_to = v_user_id
    and status = 'accepted'
    and driver_response = 'accepted';

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception 'Trip could not be started. Refresh and try again.';
  end if;

  insert into public.driver_trip_locations (
    load_id, latitude, longitude, accuracy_m,
    heading_deg, speed_mps, started_at, updated_at, ended_at
  ) values (
    p_load_id, p_latitude, p_longitude, p_accuracy_m,
    p_heading_deg, p_speed_mps, now(), now(), null
  )
  on conflict (load_id) do update
  set latitude = excluded.latitude,
      longitude = excluded.longitude,
      accuracy_m = excluded.accuracy_m,
      heading_deg = excluded.heading_deg,
      speed_mps = excluded.speed_mps,
      started_at = now(),
      updated_at = now(),
      ended_at = null;

  return jsonb_build_object('success', true, 'action', 'start');
end;
$function$;

revoke all on function public.driver_start_trip_with_location(uuid, double precision, double precision, double precision, double precision, double precision) from public, anon;
grant execute on function public.driver_start_trip_with_location(uuid, double precision, double precision, double precision, double precision, double precision) to authenticated;

create or replace function public.driver_update_trip_location(
  p_load_id uuid,
  p_latitude double precision,
  p_longitude double precision,
  p_accuracy_m double precision,
  p_heading_deg double precision default null,
  p_speed_mps double precision default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_rows integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required.';
  end if;

  if p_latitude is null or p_latitude not between -90 and 90
    or p_longitude is null or p_longitude not between -180 and 180
    or p_accuracy_m is null or p_accuracy_m < 0 or p_accuracy_m > 10000
    or (p_heading_deg is not null and p_heading_deg not between 0 and 360)
    or (p_speed_mps is not null and p_speed_mps not between 0 and 100) then
    raise exception 'Invalid GPS coordinates.';
  end if;

  if not exists (
    select 1 from public.drivers d
    where d.user_id = v_user_id
      and d.verification_status = 'approved'
      and d.account_status = 'active'
  ) then
    raise exception 'Driver is not approved or active.';
  end if;

  update public.driver_trip_locations t
  set latitude = p_latitude,
      longitude = p_longitude,
      accuracy_m = p_accuracy_m,
      heading_deg = p_heading_deg,
      speed_mps = p_speed_mps,
      updated_at = now()
  from public.loads l
  where t.load_id = p_load_id
    and t.ended_at is null
    and l.id = t.load_id
    and l.assigned_to = v_user_id
    and l.status = 'in_transit';

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return jsonb_build_object('success', false, 'message', 'Trip tracking is no longer active.');
  end if;

  return jsonb_build_object('success', true);
end;
$function$;

revoke all on function public.driver_update_trip_location(uuid, double precision, double precision, double precision, double precision, double precision) from public, anon;
grant execute on function public.driver_update_trip_location(uuid, double precision, double precision, double precision, double precision, double precision) to authenticated;

create or replace function public.end_driver_trip_location_after_pod()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.verification_status = 'verified' then
    update public.driver_trip_locations
    set ended_at = coalesce(ended_at, now()),
        updated_at = now()
    where load_id = new.load_id
      and ended_at is null;
  end if;
  return new;
end;
$function$;

revoke all on function public.end_driver_trip_location_after_pod() from public, anon, authenticated;

drop trigger if exists end_trip_location_after_delivery_proof
  on public.load_delivery_proofs;

create trigger end_trip_location_after_delivery_proof
after insert or update of verification_status
on public.load_delivery_proofs
for each row
execute function public.end_driver_trip_location_after_pod();

do $publication$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'driver_trip_locations'
    ) then
    alter publication supabase_realtime add table public.driver_trip_locations;
  end if;
end;
$publication$;
