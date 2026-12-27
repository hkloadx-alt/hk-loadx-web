create or replace function public.complete_guest_company_registration(
  p_company_name text,
  p_contact_person text,
  p_phone text,
  p_gstin text,
  p_address text,
  p_language text default 'en'
)
returns jsonb
language plpgsql
security definer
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

  if not exists (
    select 1 from public.profiles p
    where p.id = v_user_id and p.role = 'pending'
  ) then
    raise exception 'This verified guest account is not eligible for company registration.';
  end if;

  if exists (select 1 from public.companies c where c.user_id = v_user_id) then
    raise exception 'A company profile already exists for this account.';
  end if;

  if not exists (
    select 1 from public.booking_requests b
    where b.customer_user_id = v_user_id
      and lower(trim(coalesce(b.email, ''))) = v_email
      and b.status = 'accepted'
  ) then
    raise exception 'An accepted quote verified with this email is required.';
  end if;

  update public.profiles
  set full_name = trim(p_contact_person),
      phone = trim(p_phone),
      preferred_language = coalesce(nullif(trim(p_language), ''), 'en'),
      role = 'company'
  where id = v_user_id and role = 'pending';

  insert into public.companies (
    user_id, company_name, email, phone, gstin, address,
    verification_status, account_status
  ) values (
    v_user_id, trim(p_company_name), v_email, trim(p_phone),
    nullif(trim(coalesce(p_gstin, '')), ''),
    trim(p_address), 'pending', 'pending'
  );

  return jsonb_build_object(
    'success', true,
    'message', 'Company registration submitted. Admin approval is pending.'
  );
end;
$function$;

revoke all on function public.complete_guest_company_registration(text, text, text, text, text, text) from public;
revoke all on function public.complete_guest_company_registration(text, text, text, text, text, text) from anon;
grant execute on function public.complete_guest_company_registration(text, text, text, text, text, text) to authenticated;
