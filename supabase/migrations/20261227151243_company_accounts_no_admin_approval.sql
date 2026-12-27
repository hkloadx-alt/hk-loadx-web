-- Company accounts become active after the user's email is verified.
-- Admin retains control over rates, load confirmation, driver assignment and dispatch.

update public.companies c
set verification_status = 'approved', account_status = 'active'
from public.profiles p
where p.id = c.user_id and p.role = 'company'
  and c.verification_status = 'pending' and c.account_status = 'pending';

create or replace function public.handle_new_hkloadx_user()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  insert into public.profiles (id, full_name, phone, role, preferred_language)
  values (
    new.id, new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone',
    case
      when new.raw_user_meta_data ->> 'account_type' = 'driver' then 'driver'
      when new.raw_user_meta_data ->> 'account_type' = 'company' then 'company'
      else 'pending'
    end,
    coalesce(new.raw_user_meta_data ->> 'preferred_language', 'en')
  ) on conflict (id) do nothing;

  if new.raw_user_meta_data ->> 'account_type' = 'driver' then
    insert into public.drivers (user_id, licence_number, availability, verification_status, account_status)
    values (new.id, new.raw_user_meta_data ->> 'licence_number', false, 'pending', 'pending');
  end if;

  if new.raw_user_meta_data ->> 'account_type' = 'company' then
    insert into public.companies (
      user_id, company_name, email, phone, gstin, address, verification_status, account_status
    ) values (
      new.id, new.raw_user_meta_data ->> 'company_name', new.email,
      new.raw_user_meta_data ->> 'phone', new.raw_user_meta_data ->> 'gstin',
      new.raw_user_meta_data ->> 'address', 'approved', 'active'
    );
  end if;
  return new;
end;
$function$;

create or replace function public.complete_guest_company_registration(
  p_company_name text, p_contact_person text, p_phone text,
  p_gstin text, p_address text, p_language text default 'en'
)
returns jsonb language plpgsql security definer
set search_path = public, pg_temp
as $function$
declare
  v_user_id uuid := auth.uid();
  v_email text := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
begin
  if v_user_id is null or v_email = '' then
    raise exception 'Please verify your email before registering.';
  end if;
  if length(trim(coalesce(p_company_name, ''))) < 2
     or length(trim(coalesce(p_contact_person, ''))) < 2
     or p_phone !~ '^[0-9]{10}$'
     or length(trim(coalesce(p_address, ''))) < 5 then
    raise exception 'Please provide valid company registration details.';
  end if;
  if not exists (select 1 from public.profiles p where p.id = v_user_id and p.role = 'pending') then
    raise exception 'This verified guest account is not eligible for company registration.';
  end if;
  if exists (select 1 from public.companies c where c.user_id = v_user_id) then
    raise exception 'A company profile already exists for this account.';
  end if;
  if not exists (
    select 1 from public.booking_requests b
    where b.customer_user_id = v_user_id
      and lower(trim(coalesce(b.email, ''))) = v_email and b.status = 'accepted'
  ) then
    raise exception 'An accepted quote verified with this email is required.';
  end if;

  update public.profiles
  set full_name = trim(p_contact_person), phone = trim(p_phone),
      preferred_language = coalesce(nullif(trim(p_language), ''), 'en'),
      role = 'company'
  where id = v_user_id and role = 'pending';

  insert into public.companies (
    user_id, company_name, email, phone, gstin, address, verification_status, account_status
  ) values (
    v_user_id, trim(p_company_name), v_email, trim(p_phone),
    nullif(trim(coalesce(p_gstin, '')), ''), trim(p_address), 'approved', 'active'
  );
  return jsonb_build_object('success', true, 'message', 'Company account activated. Admin approval is not required.');
end;
$function$;

create or replace function public.get_company_guest_bookings()
returns table (
  id uuid, booking_reference text, company_name text, pickup_city text,
  destination_city text, goods_type text, weight numeric, vehicle_type text,
  pickup_date date, company_quote numeric, quote_expires_at timestamptz,
  status text, created_at timestamptz
)
language plpgsql security definer set search_path = public, pg_temp
as $function$
declare v_email text;
begin
  if auth.uid() is null then raise exception 'Company login required.'; end if;
  v_email := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
  if v_email = '' then raise exception 'Verified company email is required.'; end if;
  if not exists (
    select 1 from public.profiles p
    join public.companies c on c.user_id = p.id
    where p.id = auth.uid() and p.role = 'company'
      and lower(trim(coalesce(c.email, ''))) = v_email
      and c.account_status = 'active' and c.verification_status <> 'rejected'
  ) then
    raise exception 'An active company account with this verified email is required.';
  end if;
  return query
  select b.id, b.booking_reference, b.company_name, b.pickup_city,
    b.destination_city, b.goods_type, b.weight, b.vehicle_type, b.pickup_date,
    b.company_quote, b.quote_expires_at, b.status, b.created_at
  from public.booking_requests b
  where lower(trim(coalesce(b.email, ''))) = v_email
  order by b.created_at desc;
end;
$function$;

revoke all on function public.get_company_guest_bookings() from public;
revoke all on function public.get_company_guest_bookings() from anon;
grant execute on function public.get_company_guest_bookings() to authenticated;
revoke all on function public.complete_guest_company_registration(text, text, text, text, text, text) from public;
revoke all on function public.complete_guest_company_registration(text, text, text, text, text, text) from anon;
grant execute on function public.complete_guest_company_registration(text, text, text, text, text, text) to authenticated;
