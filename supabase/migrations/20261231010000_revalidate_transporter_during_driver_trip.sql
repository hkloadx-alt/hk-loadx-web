-- Re-check active Transporter ownership when a fleet Driver accepts or streams GPS.
create or replace function public.driver_update_load_status(p_load_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid;
  v_rows integer;
  v_transporter_vehicle_id uuid;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_action not in ('accept','reject') then
    raise exception 'Invalid action. Trip start requires a valid GPS location.';
  end if;

  if not exists (
    select 1 from public.drivers
    where user_id = v_user_id
      and verification_status = 'approved'
      and account_status = 'active'
  ) then
    raise exception 'Driver is not approved or active';
  end if;

  if exists (
    select 1 from public.drivers d
    where d.user_id = v_user_id and d.transporter_id is not null
  ) and not exists (
    select 1
    from public.loads l
    join public.transporter_vehicles tv on tv.id = l.assigned_transporter_vehicle_id
    join public.drivers d on d.user_id = v_user_id
    where l.id = p_load_id
      and l.assigned_to = v_user_id
      and tv.transporter_id = d.transporter_id
      and tv.assigned_driver_id = d.id
      and tv.verification_status = 'approved'
  ) then
    raise exception 'This Driver can act only on orders assigned through their own Transporter fleet.';
  end if;

  if exists (
    select 1 from public.drivers d
    where d.user_id = v_user_id and d.transporter_id is null
  ) and exists (
    select 1 from public.loads l
    where l.id = p_load_id and l.assigned_transporter_vehicle_id is not null
  ) then
    raise exception 'This order belongs to a Transporter fleet Driver.';
  end if;

  if p_action = 'accept'
    and exists (
      select 1 from public.drivers d
      where d.user_id = v_user_id and d.transporter_id is not null
    )
    and not exists (
      select 1
      from public.drivers d
      join public.transporter_vehicles tv
        on tv.transporter_id = d.transporter_id
       and tv.assigned_driver_id = d.id
      join public.transporters tr on tr.id = d.transporter_id
      join public.transporter_driver_links tdl
        on tdl.transporter_id = tr.id and tdl.driver_id = d.id
      join public.loads l on l.assigned_transporter_vehicle_id = tv.id
      where d.user_id = v_user_id
        and l.id = p_load_id
        and l.assigned_to = v_user_id
        and tv.verification_status = 'approved'
        and tr.verification_status = 'approved'
        and tr.account_status = 'active'
        and tdl.link_status = 'approved'
    ) then
    raise exception 'The owning Transporter, Driver link, and fleet vehicle must remain approved before accepting an order.';
  end if;

  -- Preserve the vehicle reference before rejection clears it from the load.
  if p_action = 'reject' then
    select assigned_transporter_vehicle_id
      into v_transporter_vehicle_id
    from public.loads
    where id = p_load_id
      and assigned_to = v_user_id
      and status = 'assigned'
      and driver_response = 'pending'
    for update;
  end if;

  update public.loads
  set status = case
        when p_action = 'accept' then 'accepted'
        when p_action = 'reject' then 'pending'
      end,
      driver_response = case
        when p_action = 'accept' then 'accepted'
        when p_action = 'reject' then 'rejected'
      end,
      driver_response_at = now(),
      assigned_to = case when p_action = 'reject' then null else assigned_to end,
      assigned_vehicle_id = case when p_action = 'reject' then null else assigned_vehicle_id end,
      assigned_transporter_vehicle_id = case when p_action = 'reject' then null else assigned_transporter_vehicle_id end,
      payee_type = case when p_action = 'reject' then null else payee_type end,
      transporter_payee_id = case when p_action = 'reject' then null else transporter_payee_id end
  where id = p_load_id
    and assigned_to = v_user_id
    and status = 'assigned'
    and driver_response = 'pending';

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception 'Load not found or action not allowed';
  end if;

  -- Release only the exact vehicle captured from this successfully rejected load.
  if p_action = 'reject' and v_transporter_vehicle_id is not null then
    update public.transporter_vehicles
    set availability = true, updated_at = now()
    where id = v_transporter_vehicle_id;
  end if;

  return jsonb_build_object('success', true, 'action', p_action);
end;
$function$;
revoke all on function public.driver_update_load_status(uuid, text) from public, anon;
grant execute on function public.driver_update_load_status(uuid, text) to authenticated;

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
      join public.transporters tr on tr.id = tv.transporter_id
      join public.drivers d on d.user_id = v_user_id
      join public.transporter_driver_links tdl
        on tdl.transporter_id = tr.id and tdl.driver_id = d.id
      where l.id = p_load_id and l.assigned_to = v_user_id
        and tv.transporter_id = d.transporter_id
        and tv.assigned_driver_id = d.id
        and tv.verification_status = 'approved'
        and tr.verification_status = 'approved'
        and tr.account_status = 'active'
        and tdl.link_status = 'approved'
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
