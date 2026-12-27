create or replace function public.get_company_guest_bookings()
returns table (
  id uuid, booking_reference text, company_name text, pickup_city text,
  destination_city text, goods_type text, weight numeric, vehicle_type text,
  pickup_date date, company_quote numeric, quote_expires_at timestamptz,
  status text, created_at timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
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
      and c.verification_status = 'approved' and c.account_status = 'active'
  ) then
    raise exception 'An active, approved company account with this email is required.';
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
