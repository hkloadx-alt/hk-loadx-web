-- Keep Driver rejection/reassignment compatible with both Driver-owned and
-- Transporter-owned vehicle references. Trip start is intentionally excluded:
-- only driver_start_trip_with_location may start a trip after validating GPS
-- coordinates, payment gates, and any Transporter fleet consent/approval.
create or replace function public.driver_update_load_status(p_load_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid;
  v_rows integer;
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

  -- Release the Transporter vehicle only after the Driver's rejection is
  -- successfully recorded. Invalid/stale reject requests must not free a vehicle.
  if p_action = 'reject' then
    update public.transporter_vehicles
    set availability = true, updated_at = now()
    where id = (
      select assigned_transporter_vehicle_id
      from public.loads
      where id = p_load_id
    );
  end if;

  return jsonb_build_object('success', true, 'action', p_action);
end;
$function$;

revoke all on function public.driver_update_load_status(uuid, text) from public, anon;
grant execute on function public.driver_update_load_status(uuid, text) to authenticated;


-- Prevent the legacy Executive status RPC from bypassing driver GPS trip-start.
-- Admins retain the privileged override; Drivers must use
-- driver_start_trip_with_location, which validates a fresh GPS fix and gates.
create or replace function public.update_load_status(target_load_id uuid, new_status text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  current_status text;
  is_admin boolean;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  is_admin := public.is_hkloadx_admin();

  if new_status not in (
    'pending',
    'assigned',
    'accepted',
    'picked_up',
    'in_transit',
    'delivered',
    'cancelled'
  ) then
    raise exception 'Invalid load status';
  end if;

  if not is_admin and not (
    exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'executive'
    )
    and public.has_executive_permission('manage_loads')
  ) then
    raise exception 'Permission denied';
  end if;

  select l.status
  into current_status
  from public.loads l
  where l.id = target_load_id
    and (
      is_admin
      or l.assigned_to = (select auth.uid())
    )
  for update;

  if not found then
    raise exception 'Load not found or not assigned to you';
  end if;

  if not is_admin and not (
    (current_status = 'pending'
      and new_status in ('assigned', 'cancelled'))
    or
    (current_status = 'assigned'
      and new_status = 'cancelled')
    or
    (current_status = 'accepted'
      and new_status in ('picked_up', 'cancelled'))
    or
    (current_status = 'in_transit'
      and new_status = 'delivered')
  ) then
    raise exception 'Invalid status transition. Trip start requires driver GPS.';
  end if;

  update public.loads
  set status = new_status
  where id = target_load_id;

  return true;
end;
$function$;

revoke all on function public.update_load_status(uuid, text) from public, anon;
grant execute on function public.update_load_status(uuid, text) to authenticated;
