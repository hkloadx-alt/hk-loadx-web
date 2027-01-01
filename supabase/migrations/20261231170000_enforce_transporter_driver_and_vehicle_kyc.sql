-- Enforce individual Driver KYC and Transporter vehicle KYC at fleet assignment time.
-- This is additive and preserves the existing own-fleet and rate/insurance checks.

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
  v_driver_kyc_count integer;
  v_vehicle_kyc_count integer;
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
    from (
      select li.*
      from public.load_insurance_documents li
      where li.load_id = v_load.id
        and li.company_id = v_load.company_id
      order by li.created_at desc
      limit 1
    ) li
    where li.verification_status = 'verified'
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

  select count(*) into v_vehicle_kyc_count
  from (
    select distinct on (document_type)
      document_type, verification_status, expires_on
    from public.transporter_kyc_documents
    where transporter_id = v_transporter.id
      and vehicle_id = v_vehicle.id
      and document_type in ('vehicle_rc', 'vehicle_insurance', 'vehicle_permit', 'vehicle_fitness')
    order by document_type, created_at desc
  ) latest
  where latest.verification_status = 'approved'
    and (
      (latest.document_type = 'vehicle_rc' and (latest.expires_on is null or latest.expires_on >= current_date))
      or (latest.document_type <> 'vehicle_rc' and latest.expires_on is not null and latest.expires_on >= current_date)
    );

  if v_vehicle_kyc_count <> 4 then
    raise exception 'Vehicle RC, Insurance, Permit and Fitness must be approved and valid.';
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

  select count(*) into v_driver_kyc_count
  from (
    select distinct on (document_type)
      document_type, verification_status, expires_on
    from public.driver_kyc_documents
    where driver_id = v_driver.id
      and vehicle_id is null
      and document_type in ('driver_license', 'driver_identity', 'driver_address')
    order by document_type, created_at desc
  ) latest
  where latest.verification_status = 'approved'
    and (
      (latest.document_type = 'driver_license' and latest.expires_on is not null and latest.expires_on >= current_date)
      or (latest.document_type <> 'driver_license' and (latest.expires_on is null or latest.expires_on >= current_date))
    );

  if v_driver_kyc_count <> 3 then
    raise exception 'Driver Licence, Identity and Address KYC must be approved and valid.';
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

comment on function public.transporter_assign_load_to_driver(uuid, uuid, uuid) is
  'Transporter fleet assignment restricted to own fleet; requires verified Driver KYC and unexpired Transporter vehicle RC, Insurance, Permit and Fitness.';

-- These ownership helpers are used only by signed-in Transporter/Driver flows.
-- Anonymous callers have no ownership context and must not invoke them.
revoke all on function public.is_current_driver_for_transporter(uuid) from public, anon;
revoke all on function public.is_current_transporter_for_driver(uuid) from public, anon;
revoke all on function public.is_current_transporter_for_driver_profile(uuid) from public, anon;
grant execute on function public.is_current_driver_for_transporter(uuid) to authenticated;
grant execute on function public.is_current_transporter_for_driver(uuid) to authenticated;
grant execute on function public.is_current_transporter_for_driver_profile(uuid) to authenticated;
