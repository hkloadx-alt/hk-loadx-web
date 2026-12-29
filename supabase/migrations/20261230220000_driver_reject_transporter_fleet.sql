-- Keep Driver rejection/reassignment compatible with both Driver-owned and
-- Transporter-owned vehicle references. All existing payment and trip gates remain.
create or replace function public.driver_update_load_status(p_load_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid;
  v_rows integer;
  v_load public.loads%rowtype;
  v_company_paid numeric;
  v_required_advance numeric;
begin
  v_user_id := auth.uid();
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_action not in ('accept','reject','start') then raise exception 'Invalid action'; end if;
  if not exists (select 1 from public.drivers where user_id = v_user_id and verification_status = 'approved' and account_status = 'active') then
    raise exception 'Driver is not approved or active';
  end if;
  if p_action = 'start' then
    select * into v_load from public.loads
    where id = p_load_id and assigned_to = v_user_id and status = 'accepted' and driver_response = 'accepted'
    for update;
    if not found then raise exception 'Load is not ready to start.'; end if;
    select coalesce(sum(amount), 0) into v_company_paid from public.payments
    where load_id = p_load_id and payment_type = 'company_payment'
      and payment_direction = 'incoming' and status = 'paid';
    v_required_advance := coalesce(v_load.final_company_rate, 0) * coalesce(v_load.company_advance_percent, 30) / 100;
    if v_company_paid < v_required_advance then
      raise exception 'Company advance must be received and verified before dispatch.';
    end if;
  end if;
  if p_action = 'reject' then
    update public.transporter_vehicles
    set availability = true, updated_at = now()
    where id = (select assigned_transporter_vehicle_id from public.loads where id = p_load_id and assigned_to = v_user_id);
  end if;
  update public.loads
  set status = case when p_action = 'accept' then 'accepted' when p_action = 'reject' then 'pending' when p_action = 'start' then 'in_transit' end,
    driver_response = case when p_action = 'accept' then 'accepted' when p_action = 'reject' then 'rejected' else driver_response end,
    driver_response_at = case when p_action in ('accept','reject') then now() else driver_response_at end,
    assigned_to = case when p_action = 'reject' then null else assigned_to end,
    assigned_vehicle_id = case when p_action = 'reject' then null else assigned_vehicle_id end,
    assigned_transporter_vehicle_id = case when p_action = 'reject' then null else assigned_transporter_vehicle_id end,
    payee_type = case when p_action = 'reject' then null else payee_type end,
    transporter_payee_id = case when p_action = 'reject' then null else transporter_payee_id end
  where id = p_load_id and assigned_to = v_user_id
    and ((p_action in ('accept','reject') and status = 'assigned' and driver_response = 'pending')
      or (p_action = 'start' and status = 'accepted' and driver_response = 'accepted'));
  get diagnostics v_rows = row_count;
  if v_rows = 0 then raise exception 'Load not found or action not allowed'; end if;
  return jsonb_build_object('success', true, 'action', p_action);
end;
$function$;