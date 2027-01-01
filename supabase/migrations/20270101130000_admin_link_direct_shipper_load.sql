-- Link a directly posted Shipper load to its verified Company account.
-- Additive feature-branch migration; never apply to Live without separate approval.
create or replace function public.admin_link_direct_shipper_load(
  p_booking_id uuid,
  p_business_address text,
  p_gstin text,
  p_company_advance_percent numeric default 30
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_booking public.booking_requests%rowtype;
  v_company_id uuid;
  v_role text;
  v_load_company_id uuid;
  v_customer_email text;
  v_email_confirmed_at timestamptz;
begin
  if auth.uid() is null or not public.is_hkloadx_admin() then
    raise exception 'Admin access required.';
  end if;

  if length(trim(coalesce(p_business_address, ''))) < 8 then
    raise exception 'Enter the complete business address.';
  end if;
  if p_gstin is not null and trim(p_gstin) <> ''
     and upper(trim(p_gstin)) !~ '^[0-9A-Z]{15}$' then
    raise exception 'GSTIN must contain 15 letters/numbers.';
  end if;
  if p_company_advance_percent is null or p_company_advance_percent not in (20, 30, 50) then
    raise exception 'Company advance must be 20, 30 or 50 percent.';
  end if;

  select * into v_booking
  from public.booking_requests
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Shipper load request not found.';
  end if;
  if v_booking.status <> 'converted' or v_booking.converted_load_id is null then
    raise exception 'This request does not have a directly posted load.';
  end if;
  if v_booking.customer_user_id is null or coalesce(v_booking.email, '') = '' then
    raise exception 'Verified Shipper email is unavailable. Contact Admin.';
  end if;

  select lower(coalesce(u.email, '')), u.email_confirmed_at
  into v_customer_email, v_email_confirmed_at
  from auth.users u
  where u.id = v_booking.customer_user_id;

  if not found or v_email_confirmed_at is null or v_customer_email <> lower(v_booking.email) then
    raise exception 'Shipper email verification could not be confirmed. Contact Admin.';
  end if;

  select role into v_role
  from public.profiles
  where id = v_booking.customer_user_id
  for update;

  if v_role is null or v_role not in ('pending', 'company') then
    raise exception 'This verified email is linked to another account role.';
  end if;

  select company_id into v_load_company_id
  from public.loads
  where id = v_booking.converted_load_id
    and booking_reference = v_booking.booking_reference
  for update;

  if not found then
    raise exception 'The original Pending Load could not be found. No new load was created.';
  end if;
  if v_load_company_id is not null then
    select id into v_company_id
    from public.companies
    where id = v_load_company_id and user_id = v_booking.customer_user_id;
    if v_company_id is null then
      raise exception 'This load is already linked to a different company. Contact Admin.';
    end if;
  end if;

  select id into v_company_id
  from public.companies
  where user_id = v_booking.customer_user_id
  for update;

  if v_company_id is null then
    insert into public.companies (
      user_id, company_name, email, phone, gstin, address,
      verification_status, account_status
    ) values (
      v_booking.customer_user_id, v_booking.company_name, v_booking.email,
      v_booking.mobile, nullif(upper(trim(coalesce(p_gstin, ''))), ''),
      trim(p_business_address), 'pending', 'active'
    )
    returning id into v_company_id;
  else
    update public.companies
    set company_name = v_booking.company_name,
        email = v_booking.email,
        phone = v_booking.mobile,
        gstin = nullif(upper(trim(coalesce(p_gstin, ''))), ''),
        address = trim(p_business_address)
    where id = v_company_id;
  end if;

  update public.profiles
  set role = 'company',
      full_name = coalesce(nullif(full_name, ''), v_booking.contact_person),
      phone = coalesce(nullif(phone, ''), v_booking.mobile)
  where id = v_booking.customer_user_id;

  update public.loads
  set company_id = v_company_id,
      company_advance_percent = p_company_advance_percent
  where id = v_booking.converted_load_id
    and booking_reference = v_booking.booking_reference
    and (company_id is null or company_id = v_company_id);

  if not found then
    raise exception 'The Pending Load could not be linked safely.';
  end if;

  update public.booking_requests
  set business_address = trim(p_business_address),
      gstin = nullif(upper(trim(coalesce(p_gstin, ''))), ''),
      business_verification_status = 'verified',
      business_verified_by = auth.uid(),
      business_verified_at = now(),
      company_advance_percent = p_company_advance_percent,
      insurance_verification_status = coalesce(insurance_verification_status, 'not_submitted'),
      updated_at = now()
  where id = p_booking_id;

  return jsonb_build_object(
    'success', true,
    'company_id', v_company_id,
    'load_id', v_booking.converted_load_id,
    'message', 'Shipper details saved and the original Pending Load was linked. Shipper KYC approval and insurance verification remain separate Admin reviews.'
  );
end;
$function$;

revoke execute on function public.admin_link_direct_shipper_load(uuid,text,text,numeric)
  from public, anon;
grant execute on function public.admin_link_direct_shipper_load(uuid,text,text,numeric)
  to authenticated;

-- Enforce Company linking at the database layer as well as in the Admin UI.
-- load_rate_negotiations.company_id is NOT NULL, so an unlinked direct load
-- must not be quoted through this RPC.
create or replace function public.admin_set_initial_rate(
  p_load_id uuid,
  p_rate numeric,
  p_message text default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_load public.loads%rowtype;
begin
  if auth.uid() is null or not public.is_hkloadx_admin() then
    return jsonb_build_object('success', false, 'message', 'Admin access required.');
  end if;

  if p_load_id is null or p_rate is null or p_rate <= 0 then
    return jsonb_build_object('success', false, 'message', 'Enter a valid load and rate.');
  end if;

  select * into v_load
  from public.loads
  where id = p_load_id
  for update;

  if not found or v_load.assigned_to is not null or v_load.status <> 'pending' then
    return jsonb_build_object('success', false, 'message', 'Order not available for initial quotation.');
  end if;

  if v_load.company_id is null then
    return jsonb_build_object(
      'success', false,
      'message', 'Complete Shipper account linking in Admin Guest Bookings before sending a quote.'
    );
  end if;

  if not exists (
    select 1 from public.companies c where c.id = v_load.company_id
  ) then
    return jsonb_build_object('success', false, 'message', 'Linked Shipper account record is unavailable. Contact Admin.');
  end if;

  if v_load.rate_negotiation_status <> 'not_started' then
    return jsonb_build_object('success', false, 'message', 'Initial quote has already been sent.');
  end if;

  update public.loads
  set company_rate = p_rate,
      company_offer_rate = null,
      final_company_rate = null,
      rate_negotiation_status = 'quoted',
      negotiation_rounds = 0,
      rate_quote_sent_at = now()
  where id = p_load_id;

  insert into public.load_rate_negotiations (
    load_id, company_id, actor_id, actor_role,
    event_type, offered_rate, message, round_no
  )
  values (
    p_load_id, v_load.company_id, auth.uid(), 'admin',
    'initial_quote', p_rate, nullif(trim(p_message), ''), 0
  );

  return jsonb_build_object('success', true, 'message', 'Initial quote sent successfully.');
end;
$function$;

revoke execute on function public.admin_set_initial_rate(uuid,numeric,text)
  from public, anon;
grant execute on function public.admin_set_initial_rate(uuid,numeric,text)
  to authenticated;
