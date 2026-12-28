drop policy if exists "Admin driver company view delivery proofs" on public.load_delivery_proofs;

create policy "Admin driver company view delivery proofs"
on public.load_delivery_proofs
for select
to authenticated
using (
  public.is_hkloadx_admin()
  or driver_user_id = (select auth.uid())
  or exists (
    select 1
    from public.loads l
    join public.companies c on c.id = l.company_id
    where l.id = load_delivery_proofs.load_id
      and c.user_id = (select auth.uid())
  )
);
