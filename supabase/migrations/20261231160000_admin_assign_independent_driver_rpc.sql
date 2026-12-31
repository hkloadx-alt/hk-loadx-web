-- Secure Admin assignment to an independent Driver.
-- Revalidates insurance, KYC, vehicle compatibility and double-booking in the database.

create or replace function public.admin_assign_load_to_driver(
  p_load_id uuid,
  p_driver_id uuid,
  p_vehicle_id uuid,
  p_transporter_rate numeric,
  p_manual_compatible_override boolean default false
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_load public.loads%rowtype;
  v_driver public.drivers%rowtype;
  v_vehicle public.vehicles%rowtype;
  v_required_weight numeric;
  v_driver_kyc_count integer;
  v_vehicle_kyc_count integer;
  v_updated_id uuid;
  v_pickup_date date;
begin
  if (select auth.uid()) is null or not public.is_hkloadx_admin() then
    raise exception 'Admin access required';
  end if;

  select * into v_load
  from public.loads
  where id = p_load_id
  for update;

  if not found then
    raise exception 'Load not found';
  end if;

  if v_load.status <> 'pending'
     or v_load.assigned_to is not null
     or v_load.assigned_vehicle_id is not null
     or v_load.assigned_transporter_id is not null
     or v_load.rate_negotiation_status <> 'agreed'
     or v_load.final_company_rate is null then
    raise exception 'Load is not ready for independent Driver assignment';
  end if;

  v_pickup_date := coalesce(v_load.pickup_date, current_date);

  if not exists (
    select 1
    from (
      select insurance.*
      from public.load_insurance_documents insurance
      where insurance.load_id = v_load.id
        and insurance.company_id = v_load.company_id
      order by insurance.created_at desc
      limit 1
    ) insurance
    where insurance.verification_status = 'verified'
      and insurance.invoice_value = insurance.insured_value
      and insurance.policy_start_date <= v_pickup_date
      and insurance.policy_expiry_date >= v_pickup_date
  ) then
    raise exception 'Verified, value-matched and pickup-date-valid insurance is required';
  end if;

  select * into v_driver
  from public.drivers
  where id = p_driver_id
    and transporter_id is null
    and verification_status = 'approved'
    and account_status = 'active';

  if not found then
    raise exception 'An approved active independent Driver is required';
  end if;

  select * into v_vehicle
  from public.vehicles
  where id = p_vehicle_id
    and driver_id = v_driver.id
    and verification_status = 'approved';

  if not found then
    raise exception 'An approved vehicle belonging to the selected Driver is required';
  end if;

  if exists (
    select 1
    from public.loads active_load
    where active_load.assigned_to = v_driver.user_id
      and active_load.status in ('assigned', 'accepted', 'in_transit')
  ) then
    raise exception 'Selected Driver already has an active order';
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
    raise exception 'Driver Licence, Identity and Address KYC must be approved and valid';
  end if;

  select count(*) into v_vehicle_kyc_count
  from (
    select distinct on (document_type)
      document_type, verification_status, expires_on
    from public.driver_kyc_documents
    where driver_id = v_driver.id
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
    raise exception 'Vehicle RC, Insurance, Permit and Fitness must be approved and valid';
  end if;

  v_required_weight := nullif(
    (regexp_match(lower(trim(coalesce(v_load.weight, ''))), '^([0-9]+(?:\.[0-9]+)?)\s*(?:t|ton|tons|tonne|tonnes)?$'))[1],
    ''
  )::numeric;

  if v_required_weight is null or v_required_weight <= 0
     or coalesce(trim(v_load.truck_type), '') = ''
     or coalesce(v_vehicle.capacity_tonnes, 0) <= 0 then
    raise exception 'Load weight, truck type or vehicle capacity requires Admin review';
  end if;

  if not coalesce(p_manual_compatible_override, false)
     and (
       lower(trim(v_vehicle.vehicle_type)) <> lower(trim(v_load.truck_type))
       or v_vehicle.capacity_tonnes < v_required_weight
     ) then
    raise exception 'Vehicle type or capacity does not match the load';
  end if;

  if p_transporter_rate is null
     or p_transporter_rate <= 0
     or p_transporter_rate >= v_load.final_company_rate then
    raise exception 'Driver payout must be positive and below the final Company rate';
  end if;

  update public.loads
  set assigned_to = v_driver.user_id,
      assigned_vehicle_id = v_vehicle.id,
      final_transporter_rate = p_transporter_rate,
      status = 'assigned',
      driver_response = 'pending',
      driver_response_at = null,
      payee_type = 'driver',
      transporter_payee_id = null
  where id = v_load.id
    and status = 'pending'
    and assigned_to is null
    and assigned_vehicle_id is null
    and assigned_transporter_id is null
  returning id into v_updated_id;

  if v_updated_id is null then
    raise exception 'Load was assigned by another operation. Refresh and retry';
  end if;

  return jsonb_build_object(
    'success', true,
    'message', 'Independent Driver assigned. Driver may now accept or reject the trip.'
  );
end;
$function$;

revoke all on function public.admin_assign_load_to_driver(uuid, uuid, uuid, numeric, boolean) from public, anon;
grant execute on function public.admin_assign_load_to_driver(uuid, uuid, uuid, numeric, boolean) to authenticated;

comment on function public.admin_assign_load_to_driver(uuid, uuid, uuid, numeric, boolean) is
  'Admin-only assignment to an independent Driver. Enforces verified insurance, Driver and vehicle KYC, vehicle compatibility and no double-booking.';
