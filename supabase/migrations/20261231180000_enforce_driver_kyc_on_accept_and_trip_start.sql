-- Revalidate current Driver and vehicle KYC at acceptance and trip start.
-- This prevents expired/rejected documents from being used after an earlier Admin approval.

create or replace function public.assert_driver_kyc_and_vehicle(
  p_load_id uuid,
  p_driver_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_driver public.drivers%rowtype;
  v_load public.loads%rowtype;
  v_driver_kyc_count integer;
  v_vehicle_kyc_count integer;
begin
  select * into v_driver
  from public.drivers
  where user_id = p_driver_user_id
    and verification_status = 'approved'
    and account_status = 'active';

  if not found then
    raise exception 'Driver must remain approved and active.';
  end if;

  select * into v_load
  from public.loads
  where id = p_load_id
    and assigned_to = p_driver_user_id
  for update;

  if not found then
    raise exception 'This order is not assigned to the authenticated Driver.';
  end if;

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
      and insurance.policy_start_date <= coalesce(v_load.pickup_date::date, current_date)
      and insurance.policy_expiry_date >= coalesce(v_load.pickup_date::date, current_date)
  ) then
    raise exception 'Latest Admin-verified, value-matched and pickup-date-valid insurance is required.';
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
    raise exception 'Current approved Driver Licence, Identity and Address KYC are required.';
  end if;

  if v_driver.transporter_id is null then
    if v_load.assigned_vehicle_id is null or v_load.assigned_transporter_vehicle_id is not null then
      raise exception 'An approved independent Driver vehicle must be assigned.';
    end if;

    if not exists (
      select 1 from public.vehicles v
      where v.id = v_load.assigned_vehicle_id
        and v.driver_id = v_driver.id
        and v.verification_status = 'approved'
    ) then
      raise exception 'The independent Driver vehicle is no longer approved.';
    end if;

    select count(*) into v_vehicle_kyc_count
    from (
      select distinct on (document_type)
        document_type, verification_status, expires_on
      from public.driver_kyc_documents
      where driver_id = v_driver.id
        and vehicle_id = v_load.assigned_vehicle_id
        and document_type in ('vehicle_rc', 'vehicle_insurance', 'vehicle_permit', 'vehicle_fitness')
      order by document_type, created_at desc
    ) latest
    where latest.verification_status = 'approved'
      and (
        (latest.document_type = 'vehicle_rc' and (latest.expires_on is null or latest.expires_on >= current_date))
        or (latest.document_type <> 'vehicle_rc' and latest.expires_on is not null and latest.expires_on >= current_date)
      );
  else
    if v_load.assigned_transporter_vehicle_id is null or v_load.assigned_vehicle_id is not null then
      raise exception 'A Transporter fleet vehicle must be assigned to this Driver.';
    end if;

    if not exists (
      select 1
      from public.transporter_vehicles tv
      join public.transporters tr on tr.id = tv.transporter_id
      join public.transporter_driver_links tdl
        on tdl.transporter_id = tr.id and tdl.driver_id = v_driver.id
      where tv.id = v_load.assigned_transporter_vehicle_id
        and tv.transporter_id = v_driver.transporter_id
        and tv.assigned_driver_id = v_driver.id
        and tv.verification_status = 'approved'
        and tr.verification_status = 'approved'
        and tr.account_status = 'active'
        and tdl.link_status = 'approved'
    ) then
      raise exception 'The owning Transporter, Driver link or fleet vehicle is no longer approved.';
    end if;

    select count(*) into v_vehicle_kyc_count
    from (
      select distinct on (document_type)
        document_type, verification_status, expires_on
      from public.transporter_kyc_documents
      where transporter_id = v_driver.transporter_id
        and vehicle_id = v_load.assigned_transporter_vehicle_id
        and document_type in ('vehicle_rc', 'vehicle_insurance', 'vehicle_permit', 'vehicle_fitness')
      order by document_type, created_at desc
    ) latest
    where latest.verification_status = 'approved'
      and (
        (latest.document_type = 'vehicle_rc' and (latest.expires_on is null or latest.expires_on >= current_date))
        or (latest.document_type <> 'vehicle_rc' and latest.expires_on is not null and latest.expires_on >= current_date)
      );
  end if;

  if v_vehicle_kyc_count <> 4 then
    raise exception 'Current approved Vehicle RC, Insurance, Permit and Fitness documents are required.';
  end if;
end;
$function$;

revoke all on function public.assert_driver_kyc_and_vehicle(uuid, uuid) from public, anon, authenticated;

create or replace function public.driver_update_load_status(p_load_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = ''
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

  if p_action is null or p_action not in ('accept','reject') then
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

  if p_action = 'accept' then
    perform public.assert_driver_kyc_and_vehicle(p_load_id, v_user_id);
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

  if p_action = 'reject' and v_transporter_vehicle_id is not null then
    update public.transporter_vehicles
    set assigned_driver_id = null,
        availability = true,
        updated_at = now()
    where id = v_transporter_vehicle_id
      and assigned_driver_id = (select d.id from public.drivers d where d.user_id = v_user_id);
  end if;

  return jsonb_build_object('success', true, 'action', p_action);
end;
$function$;

revoke all on function public.driver_update_load_status(uuid, text) from public, anon;
grant execute on function public.driver_update_load_status(uuid, text) to authenticated;

create or replace function public.driver_start_trip_with_location_consent(
  p_load_id uuid,
  p_location_permission_confirmed boolean,
  p_consent_version text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_driver_id uuid;
  v_load public.loads%rowtype;
  v_company_paid numeric;
  v_required_advance numeric;
  v_trip_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_load_id is null
     or p_location_permission_confirmed is distinct from true
     or length(trim(coalesce(p_consent_version, ''))) < 1
     or length(p_consent_version) > 40 then
    raise exception 'Location permission and tracking consent are required before starting the trip.';
  end if;

  select d.id
    into v_driver_id
  from public.drivers d
  join public.profiles p on p.id = d.user_id
  where d.user_id = v_user_id
    and p.role = 'driver'
    and d.verification_status = 'approved'
    and d.account_status = 'active'
  for update of d;

  if v_driver_id is null then
    raise exception 'Approved and active Driver account required.';
  end if;

  select l.*
    into v_load
  from public.loads l
  where l.id = p_load_id
    and l.assigned_to = v_user_id
    and l.status = 'accepted'
    and l.driver_response = 'accepted'
  for update;

  if not found then
    raise exception 'Load is not assigned and accepted by this Driver.';
  end if;

  perform public.assert_driver_kyc_and_vehicle(p_load_id, v_user_id);

  select coalesce(sum(p.amount), 0)
    into v_company_paid
  from public.payments p
  where p.load_id = p_load_id
    and p.payment_type = 'company_payment'
    and p.payment_direction = 'incoming'
    and p.status = 'paid';

  v_required_advance :=
    coalesce(v_load.final_company_rate, 0)
    * coalesce(v_load.company_advance_percent, 30) / 100;

  if v_required_advance <= 0 or v_company_paid < v_required_advance then
    raise exception 'Company advance must be received and verified before dispatch.';
  end if;

  insert into public.trip_sessions (
    load_id,
    driver_id,
    started_by,
    status,
    location_permission_confirmed_at,
    location_consent_version
  )
  values (
    p_load_id,
    v_driver_id,
    v_user_id,
    'active',
    now(),
    trim(p_consent_version)
  )
  returning id into v_trip_id;

  update public.loads
  set status = 'in_transit'
  where id = p_load_id
    and assigned_to = v_user_id
    and status = 'accepted'
    and driver_response = 'accepted';

  if not found then
    raise exception 'Load could not be moved to in-transit status.';
  end if;

  return v_trip_id;
exception
  when unique_violation then
    raise exception 'An active GPS trip already exists for this Driver or Load.';
end;
$function$;

revoke all on function public.driver_start_trip_with_location_consent(uuid, boolean, text) from public, anon;
grant execute on function public.driver_start_trip_with_location_consent(uuid, boolean, text) to authenticated;


-- Keep the legacy GPS-start RPC behind the same current KYC gate.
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

  perform public.assert_driver_kyc_and_vehicle(p_load_id, v_user_id);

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
