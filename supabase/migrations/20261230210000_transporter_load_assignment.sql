-- Preserve assigned_vehicle_id for Driver-owned vehicles. Transporter-owned fleet
-- assignments use a separate reference and keep assigned_to as the operating Driver.
alter table public.loads add column if not exists assigned_transporter_vehicle_id uuid
  references public.transporter_vehicles(id) on delete set null;
create index if not exists loads_assigned_transporter_vehicle_idx
  on public.loads(assigned_transporter_vehicle_id) where assigned_transporter_vehicle_id is not null;
-- Database-level protection against two Admins assigning the same fleet vehicle
-- concurrently to multiple active loads.
create unique index if not exists loads_one_active_order_per_transporter_vehicle_idx
  on public.loads(assigned_transporter_vehicle_id)
  where assigned_transporter_vehicle_id is not null
    and status in ('assigned', 'accepted', 'in_transit');

-- Re-validate Transporter-owned fleet and consent after the fleet schema exists.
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
