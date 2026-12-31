-- Ensure a Driver cannot be assigned to two active loads concurrently,
-- regardless of whether assignment is performed by Admin (individual Driver)
-- or by a Transporter (its own fleet Driver).
--
-- Locking the Driver row serializes concurrent assignments across different
-- load rows. The check runs inside the same transaction as the load update.

create or replace function public.prevent_driver_double_booking_on_load()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_driver public.drivers%rowtype;
  v_vehicle_driver_id uuid;
  v_vehicle_transporter_id uuid;
begin
  if new.assigned_to is null
    or new.status not in ('assigned', 'accepted', 'in_transit') then
    return new;
  end if;

  select d.*
    into v_driver
  from public.drivers d
  where d.user_id = new.assigned_to
  for update;

  if not found
    or v_driver.verification_status <> 'approved'
    or v_driver.account_status <> 'active' then
    raise exception 'An approved and active Driver is required for an active order assignment.';
  end if;

  if exists (
    select 1
    from public.loads l
    where l.assigned_to = new.assigned_to
      and l.id <> new.id
      and l.status in ('assigned', 'accepted', 'in_transit')
  ) then
    raise exception 'This Driver already has another assigned or active order. Choose another eligible Driver.';
  end if;

  if new.assigned_transporter_vehicle_id is not null then
    select tv.transporter_id
      into v_vehicle_transporter_id
    from public.transporter_vehicles tv
    where tv.id = new.assigned_transporter_vehicle_id
      and tv.verification_status = 'approved'
      and tv.transporter_id = v_driver.transporter_id
    for share;

    if v_vehicle_transporter_id is null
      or v_driver.transporter_id is null
      or new.assigned_transporter_id is distinct from v_driver.transporter_id
      or not exists (
        select 1
        from public.transporter_driver_links tdl
        where tdl.transporter_id = v_driver.transporter_id
          and tdl.driver_id = v_driver.id
          and tdl.link_status = 'approved'
      ) then
      raise exception 'Fleet Driver and approved vehicle must belong to the same Transporter.';
    end if;

    if new.assigned_vehicle_id is not null then
      raise exception 'A fleet assignment cannot also use an individual Driver vehicle.';
    end if;
  else
    if v_driver.transporter_id is not null
      or new.assigned_vehicle_id is null then
      raise exception 'Transporter-owned Drivers must be assigned through their own fleet and approved vehicle.';
    end if;

    select v.driver_id
      into v_vehicle_driver_id
    from public.vehicles v
    where v.id = new.assigned_vehicle_id
      and v.verification_status = 'approved'
    for share;

    if v_vehicle_driver_id is null
      or v_vehicle_driver_id <> v_driver.id then
      raise exception 'An approved vehicle registered to the selected Individual Driver is required.';
    end if;
  end if;

  return new;
end;
$function$;

revoke all on function public.prevent_driver_double_booking_on_load() from public, anon, authenticated;

drop trigger if exists prevent_driver_double_booking_on_load on public.loads;
create trigger prevent_driver_double_booking_on_load
before insert or update of assigned_to, assigned_vehicle_id, assigned_transporter_vehicle_id, status
on public.loads
for each row
execute function public.prevent_driver_double_booking_on_load();
