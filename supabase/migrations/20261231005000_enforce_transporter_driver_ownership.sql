-- Enforce Transporter ownership at fleet assignment and trip GPS boundaries.
create or replace function public.assign_transporter_vehicle_driver(p_vehicle_id uuid, p_driver_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $function$
declare v_transporter_id uuid;
begin
  select t.id into v_transporter_id from public.transporters t where t.user_id = auth.uid() and t.verification_status = 'approved' and t.account_status = 'active';
  if v_transporter_id is null then return false; end if;
  if not exists (select 1 from public.transporter_vehicles v where v.id = p_vehicle_id and v.transporter_id = v_transporter_id and v.verification_status = 'approved') then return false; end if;
  if not exists (select 1 from public.transporter_driver_links l join public.drivers d on d.id = l.driver_id where l.transporter_id = v_transporter_id and l.driver_id = p_driver_id and l.link_status = 'approved' and d.transporter_id = v_transporter_id and d.verification_status = 'approved' and d.account_status = 'active') then return false; end if;
  update public.transporter_vehicles set assigned_driver_id = p_driver_id, availability = true, updated_at = now() where id = p_vehicle_id and transporter_id = v_transporter_id and verification_status = 'approved' and (assigned_driver_id is null or assigned_driver_id = p_driver_id);
  return found;
end;
$function$;
revoke all on function public.assign_transporter_vehicle_driver(uuid, uuid) from public, anon;
grant execute on function public.assign_transporter_vehicle_driver(uuid, uuid) to authenticated;

create or replace function public.transporter_assign_load_to_driver(
  p_load_id uuid,
  p_transporter_vehicle_id uuid,
  p_driver_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_transporter public.transporters%rowtype;
  v_load public.loads%rowtype;
  v_vehicle public.transporter_vehicles%rowtype;
  v_driver public.drivers%rowtype;
  v_payee_id uuid;
  v_required_weight numeric;
  v_weight_text text;
  v_rows integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_transporter
  from public.transporters
  where user_id = v_user_id
    and verification_status = 'approved'
    and account_status = 'active';

  if not found then
    raise exception 'An approved and active Transporter account is required.';
  end if;

  select tp.id into v_payee_id
  from public.transporter_payees tp
  where tp.transporter_id = v_transporter.id
    and tp.is_active = true
  limit 1;

  if v_payee_id is null then
    raise exception 'An active Admin-linked payout account is required before assigning this order.';
  end if;

  select * into v_load
  from public.loads
  where id = p_load_id
    and assigned_transporter_id = v_transporter.id
  for update;

  if not found
    or v_load.status <> 'pending'
    or v_load.assigned_to is not null
    or v_load.assigned_vehicle_id is not null
    or v_load.assigned_transporter_vehicle_id is not null then
    raise exception 'This order is not available for fleet assignment.';
  end if;

  if v_load.rate_negotiation_status <> 'agreed'
    or v_load.final_company_rate is null
    or v_load.final_company_rate <= 0 then
    raise exception 'Final company rate agreement is required.';
  end if;

  if v_load.final_transporter_rate is null
    or v_load.final_transporter_rate <= 0
    or v_load.final_transporter_rate >= v_load.final_company_rate then
    raise exception 'Admin must set a valid Transporter payout rate before fleet assignment.';
  end if;

  if not exists (
    select 1
    from public.load_insurance_documents li
    where li.load_id = v_load.id
      and li.verification_status = 'verified'
      and li.invoice_value = li.insured_value
      and li.policy_start_date <= coalesce(v_load.pickup_date::date, current_date)
      and li.policy_expiry_date >= coalesce(v_load.pickup_date::date, current_date)
  ) then
    raise exception 'Admin-verified, value-matched, valid Goods-in-Transit insurance is required before fleet dispatch.';
  end if;

  select * into v_vehicle
  from public.transporter_vehicles
  where id = p_transporter_vehicle_id
    and transporter_id = v_transporter.id
    and verification_status = 'approved'
    and availability = true
  for update;

  if not found then
    raise exception 'Choose an available, approved vehicle from your own fleet.';
  end if;

  select * into v_driver
  from public.drivers
  where id = p_driver_id
    and transporter_id = v_transporter.id
    and verification_status = 'approved'
    and account_status = 'active'
  for update;

  if not found or not exists (
    select 1 from public.transporter_driver_links tdl
    where tdl.transporter_id = v_transporter.id
      and tdl.driver_id = v_driver.id
      and tdl.link_status = 'approved'
  ) then
    raise exception 'The selected Driver must be approved, active, and linked to your Transporter account.';
  end if;

  if exists (
    select 1 from public.loads active_load
    where active_load.assigned_to = v_driver.user_id
      and active_load.status in ('assigned','accepted','in_transit')
  ) then
    raise exception 'Selected Driver is already assigned to an active order.';
  end if;

  v_weight_text := lower(trim(coalesce(v_load.weight, '')));
  if v_weight_text !~ '^([0-9]+([.][0-9]+)?)[ ]*(t|ton|tons|tonne|tonnes)?$' then
    raise exception 'Load weight needs Admin review before fleet assignment.';
  end if;
  v_required_weight := regexp_replace(v_weight_text, '[^0-9.]', '', 'g')::numeric;

  if v_vehicle.capacity_tonnes is null or v_vehicle.capacity_tonnes <= 0
    or v_vehicle.capacity_tonnes < v_required_weight then
    raise exception 'Selected vehicle capacity is insufficient for this load.';
  end if;

  if lower(trim(v_vehicle.vehicle_type)) <> lower(trim(coalesce(v_load.truck_type, ''))) then
    raise exception 'Selected vehicle type does not match the required truck type. Contact Admin for review.';
  end if;

  update public.loads
  set assigned_to = v_driver.user_id,
      assigned_vehicle_id = null,
      assigned_transporter_vehicle_id = v_vehicle.id,
      status = 'assigned',
      driver_response = 'pending',
      driver_response_at = null,
      payee_type = 'transporter',
      transporter_payee_id = v_payee_id
  where id = p_load_id
    and assigned_transporter_id = v_transporter.id
    and status = 'pending'
    and assigned_to is null
    and assigned_transporter_vehicle_id is null;

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception 'Fleet assignment could not be saved. Refresh and retry.';
  end if;

  -- Sync the chosen per-order Driver with the vehicle record used by trip-start validation.
  update public.transporter_vehicles
  set assigned_driver_id = p_driver_id,
      availability = false,
      updated_at = now()
  where id = v_vehicle.id
    and availability = true;

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception 'Vehicle availability changed. Refresh and select another vehicle.';
  end if;

  return jsonb_build_object('success', true, 'driver_user_id', v_driver.user_id);
end;
$function$;
revoke all on function public.transporter_assign_load_to_driver(uuid, uuid, uuid) from public, anon;
grant execute on function public.transporter_assign_load_to_driver(uuid, uuid, uuid) to authenticated;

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

  if exists (select 1 from public.drivers d where d.user_id = v_user_id and d.transporter_id is not null)
    and v_load.assigned_transporter_vehicle_id is null then
    raise exception 'A Transporter fleet Driver can only start an order assigned through the owning Transporter fleet.';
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
        and d.transporter_id = tr.id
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

  if exists (select 1 from public.drivers d where d.user_id = v_user_id and d.transporter_id is not null)
    and not exists (
      select 1 from public.loads l
      join public.transporter_vehicles tv on tv.id = l.assigned_transporter_vehicle_id
      join public.drivers d on d.user_id = v_user_id
      where l.id = p_load_id and l.assigned_to = v_user_id
        and tv.transporter_id = d.transporter_id
        and tv.assigned_driver_id = d.id
        and tv.verification_status = 'approved'
    ) then
    raise exception 'Transporter fleet ownership or vehicle assignment is no longer valid.';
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
