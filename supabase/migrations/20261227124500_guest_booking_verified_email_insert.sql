-- Guest quote submissions require a verified Supabase Auth email.
-- Keep the insert surface limited to customer-provided booking fields.
alter table public.booking_requests enable row level security;

drop policy if exists "Verified users can submit guest bookings" on public.booking_requests;

create policy "Verified users can submit guest bookings"
on public.booking_requests
for insert
to authenticated
with check (
  (select auth.uid()) is not null
  and email is not null
  and lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  and company_quote is null
  and driver_payout is null
  and status = 'pending'
  and customer_access_token_hash is null
  and quote_expires_at is null
  and accepted_at is null
  and declined_at is null
  and converted_load_id is null
);

grant insert (
  company_name,
  contact_person,
  mobile,
  email,
  pickup_city,
  destination_city,
  goods_type,
  weight,
  vehicle_type,
  pickup_date
) on table public.booking_requests to authenticated;
