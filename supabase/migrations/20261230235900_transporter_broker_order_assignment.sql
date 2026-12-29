-- Broker-style Transporter order flow:
-- Admin assigns the order to a Transporter account; that Transporter then
-- assigns one of its own approved fleet vehicles (and its linked Driver).
alter table public.loads
  add column if not exists assigned_transporter_id uuid
  references public.transporters(id) on delete set null;

create index if not exists loads_assigned_transporter_idx
  on public.loads(assigned_transporter_id, created_at desc)
  where assigned_transporter_id is not null;

create or replace function public.admin_assign_load_to_transporter(
  p_load_id uuid,
  p_transporter_id uuid,
  p_transporter_rate numeric
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_load public.loads%rowtype;
  v_payee_id uuid;
begin
  if auth.uid() is null or not public.is_hkloadx_admin() then
    raise exception 'Admin access required.';
  end if;

  select * into v_load
  from public.loads
  where id = p_load_id
  for update;

  if not found
    or v_load.status <> 'pending'
    or v_load.assigned_to is not null
    or v_load.assigned_vehicle_id is not null
    or v_load.assigned_transporter_vehicle_id is not null
    or v_load.assigned_transporter_id is not null then
    raise exception 'This order is not available for Transporter assignment.';
  end if;

  if v_load.rate_negotiation_status <> 'agreed'
    or v_load.final_company_rate is null
    or v_load.final_company_rate <= 0 then
    raise exception 'Final company rate agreement is required before assignment.';
  end if;

  if p_transporter_rate is null or p_transporter_rate <= 0
    or p_transporter_rate >= v_load.final_company_rate then
    raise exception 'Set a positive Transporter payout rate below the final company rate.';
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
    raise exception 'Admin-verified, value-matched, valid Goods-in-Transit insurance is required before Transporter assignment.';
  end if;

  if not exists (
    select 1 from public.transporters t
    where t.id = p_transporter_id
      and t.verification_status = 'approved'
      and t.account_status = 'active'
  ) then
    raise exception 'Transporter must be approved and active.';
  end if;

  select tp.id into v_payee_id
  from public.transporter_payees tp
  where tp.transporter_id = p_transporter_id
    and tp.is_active = true
  limit 1;

  if v_payee_id is null then
    raise exception 'No active Admin-linked payout account exists for this Transporter.';
  end if;

  update public.loads
  set assigned_transporter_id = p_transporter_id,
      final_transporter_rate = p_transporter_rate,
      payee_type = 'transporter',
      transporter_payee_id = v_payee_id
  where id = p_load_id
    and status = 'pending'
    and assigned_transporter_id is null;

  if not found then
    raise exception 'Transporter assignment could not be saved. Refresh and retry.';
  end if;

  return jsonb_build_object('success', true, 'transporter_id', p_transporter_id);
end;
$function$;

revoke all on function public.admin_assign_load_to_transporter(uuid, uuid, numeric) from public, anon;
grant execute on function public.admin_assign_load_to_transporter(uuid, uuid, numeric) to authenticated;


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


-- Transporters may read only orders explicitly assigned to their own account.
drop policy if exists "Transporters read assigned orders" on public.loads;
create policy "Transporters read assigned orders"
on public.loads for select to authenticated
using (
  exists (
    select 1 from public.transporters t
    where t.id = loads.assigned_transporter_id
      and t.user_id = (select auth.uid())
      and t.verification_status = 'approved'
      and t.account_status = 'active'
  )
);
