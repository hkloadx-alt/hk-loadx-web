drop policy if exists "Driver view own settlement payments" on public.payments;

create policy "Driver view own settlement payments"
on public.payments
for select
to authenticated
using (
  payment_type = 'driver_settlement'
  and payment_direction = 'outgoing'
  and exists (
    select 1
    from public.drivers d
    where d.id = payments.driver_id
      and d.user_id = (select auth.uid())
  )
);
