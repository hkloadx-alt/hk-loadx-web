-- Driver records must be created by the trusted auth signup trigger or Admin,
-- never by client INSERT (which could forge a Transporter ownership reference).
drop policy if exists "Drivers register pending" on public.drivers;

-- Keep invitation expiry bounded even if a client bypasses the website form.
drop policy if exists "Active Transporter creates own Driver invitations" on public.transporter_driver_invites;
create policy "Active Transporter creates own Driver invitations"
on public.transporter_driver_invites for insert to authenticated
with check (
  invite_status = 'pending'
  and accepted_user_id is null
  and expires_at > now()
  and expires_at <= now() + interval '7 days'
  and exists (
    select 1 from public.transporters t
    where t.id = transporter_driver_invites.transporter_id
      and t.user_id = (select auth.uid())
      and t.verification_status = 'approved'
      and t.account_status = 'active'
  )
);
