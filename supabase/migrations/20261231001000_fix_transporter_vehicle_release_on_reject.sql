-- Fix rejection cleanup for Transporter-owned fleet vehicles.
-- Capture the assigned vehicle before driver_update_load_status clears the load reference.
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
