-- Preserve assigned_vehicle_id for Driver-owned vehicles. Transporter-owned fleet
-- assignments use a separate reference and keep assigned_to as the operating Driver.
alter table public.loads add column if not exists assigned_transporter_vehicle_id uuid
  references public.transporter_vehicles(id) on delete set null;
create index if not exists loads_assigned_transporter_vehicle_idx
  on public.loads(assigned_transporter_vehicle_id) where assigned_transporter_vehicle_id is not null;