-- Allow a Transporter to read basic profile details for its own fleet Drivers only.
drop policy if exists "Transporter reads own Driver profiles" on public.profiles;
create policy "Transporter reads own Driver profiles"
on public.profiles for select to authenticated
using (
  exists (
    select 1
    from public.drivers d
    join public.transporters t on t.id = d.transporter_id
    where d.user_id = profiles.id
      and t.user_id = (select auth.uid())
  )
);
