-- Direct Shipper load posting: create the operational load at submission time.
-- This migration is feature-branch only; it is not applied to any database.
alter table public.loads
  add column if not exists shipper_name text,
  add column if not exists shipper_contact_person text,
  add column if not exists shipper_mobile text,
  add column if not exists shipper_email text,
  add column if not exists booking_reference text;

create unique index if not exists loads_booking_reference_key
  on public.loads (booking_reference)
  where booking_reference is not null;

create or replace function public.submit_guest_booking(
  p_company_name text,
  p_contact_person text,
  p_mobile text,
  p_pickup_city text,
  p_destination_city text,
  p_goods_type text,
  p_weight numeric,
  p_vehicle_type text,
  p_pickup_date date
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_email text;
  v_email_confirmed_at timestamptz;
  v_reference text;
  v_user_id uuid := (select auth.uid());
  v_load_id uuid;
begin
  if v_user_id is null then
    raise exception 'Verify your email by OTP first.';
  end if;

  select lower(coalesce(u.email, '')), u.email_confirmed_at
  into v_email, v_email_confirmed_at
  from auth.users u
  where u.id = v_user_id;

  if not found or v_email = '' or v_email_confirmed_at is null then
    raise exception 'Verify your email by OTP first.';
  end if;

  if length(trim(coalesce(p_company_name, ''))) < 2
     or length(trim(coalesce(p_contact_person, ''))) < 2
     or length(trim(coalesce(p_mobile, ''))) < 8
     or length(trim(coalesce(p_pickup_city, ''))) < 2
     or length(trim(coalesce(p_destination_city, ''))) < 2
     or length(trim(coalesce(p_goods_type, ''))) < 2 then
    raise exception 'Complete all required load details.';
  end if;
  if p_weight is not null and p_weight <= 0 then
    raise exception 'Enter a valid weight.';
  end if;

  insert into public.booking_requests (
    customer_user_id, company_name, contact_person, mobile, email,
    pickup_city, destination_city, goods_type, weight, vehicle_type,
    pickup_date, status, insurance_verification_status, business_verification_status
  ) values (
    v_user_id, trim(p_company_name), trim(p_contact_person), trim(p_mobile), v_email,
    trim(p_pickup_city), trim(p_destination_city), trim(p_goods_type), p_weight,
    nullif(trim(coalesce(p_vehicle_type, '')), ''), p_pickup_date, 'pending',
    'not_submitted', 'pending'
  )
  returning booking_reference into v_reference;

  insert into public.loads (
    created_by, company_id, pickup_city, drop_city, material_type, truck_type,
    weight, pickup_date, status, shipper_name, shipper_contact_person,
    shipper_mobile, shipper_email, booking_reference
  ) values (
    case when exists (select 1 from public.profiles where id = v_user_id) then v_user_id else null end,
    null, trim(p_pickup_city), trim(p_destination_city), trim(p_goods_type),
    nullif(trim(coalesce(p_vehicle_type, '')), ''),
    case when p_weight is null then null else p_weight::text end,
    p_pickup_date, 'pending', trim(p_company_name), trim(p_contact_person),
    trim(p_mobile), v_email, v_reference
  )
  returning id into v_load_id;

  update public.booking_requests
  set converted_load_id = v_load_id, status = 'converted', updated_at = now()
  where booking_reference = v_reference;

  return jsonb_build_object(
    'success', true,
    'booking_reference', v_reference,
    'load_id', v_load_id,
    'status', 'pending'
  );
end;
$function$;

revoke execute on function public.submit_guest_booking(text,text,text,text,text,text,numeric,text,date) from public, anon;
grant execute on function public.submit_guest_booking(text,text,text,text,text,text,numeric,text,date) to authenticated;
