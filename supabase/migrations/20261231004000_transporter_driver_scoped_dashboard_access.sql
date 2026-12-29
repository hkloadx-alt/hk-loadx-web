-- Allow a Transporter-owned Driver to see only their employer and assigned fleet vehicle.
drop policy if exists "Transporter Driver reads owning Transporter" on public.transporters;
create policy "Transporter Driver reads owning Transporter"
on public.transporters for select to authenticated
using (
  exists (
    select 1 from public.drivers d
    where d.transporter_id = transporters.id
      and d.user_id = (select auth.uid())
  )
);

drop policy if exists "Transporter Driver reads assigned fleet vehicle" on public.transporter_vehicles;
create policy "Transporter Driver reads assigned fleet vehicle"
on public.transporter_vehicles for select to authenticated
using (
  exists (
    select 1 from public.drivers d
    where d.id = transporter_vehicles.assigned_driver_id
      and d.user_id = (select auth.uid())
      and d.transporter_id = transporter_vehicles.transporter_id
  )
);
