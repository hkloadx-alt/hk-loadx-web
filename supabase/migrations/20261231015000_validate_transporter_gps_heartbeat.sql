-- Revalidate Transporter account and Driver link on every GPS heartbeat.
-- A revoked fleet link or suspended Transporter must stop location updates.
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

  -- Individual Drivers must never stream GPS for a Transporter fleet order.
  if exists (
    select 1
    from public.drivers d
    join public.loads l on l.id = p_load_id
    where d.user_id = v_user_id
      and d.transporter_id is null
      and l.assigned_to = v_user_id
      and l.assigned_transporter_vehicle_id is not null
  ) then
    raise exception 'Individual Drivers cannot stream GPS for a Transporter fleet order.';
  end if;

  -- Transporter-owned Drivers must still have an active owning Transporter,
  -- approved fleet vehicle, and approved Driver link for every heartbeat.
  if exists (
    select 1 from public.drivers d
    where d.user_id = v_user_id and d.transporter_id is not null
  ) and not exists (
    select 1
    from public.loads l
    join public.transporter_vehicles tv
      on tv.id = l.assigned_transporter_vehicle_id
    join public.transporters tr
      on tr.id = tv.transporter_id
    join public.drivers d
      on d.user_id = v_user_id
    join public.transporter_driver_links tdl
      on tdl.transporter_id = tr.id
     and tdl.driver_id = d.id
    where l.id = p_load_id
      and l.assigned_to = v_user_id
      and l.status = 'in_transit'
      and tv.transporter_id = d.transporter_id
      and tv.assigned_driver_id = d.id
      and tv.verification_status = 'approved'
      and tr.verification_status = 'approved'
      and tr.account_status = 'active'
      and d.verification_status = 'approved'
      and d.account_status = 'active'
      and tdl.link_status = 'approved'
  ) then
    raise exception 'Transporter account, Driver link, or fleet vehicle is no longer approved.';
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
