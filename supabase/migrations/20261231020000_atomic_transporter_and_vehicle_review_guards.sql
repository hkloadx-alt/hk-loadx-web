-- Serialize Admin review with order assignment at the database boundary.
-- The load trigger takes shared locks on the owning Transporter and (when newly
-- assigned) fleet Vehicle. Review updates take row locks first, so the two paths
-- cannot pass their checks concurrently and leave an active order on an inactive
-- Transporter or rejected Vehicle.

create or replace function public.prevent_transporter_deactivation_with_active_loads()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if old.verification_status = 'approved'
    and old.account_status = 'active'
    and (new.verification_status <> 'approved' or new.account_status <> 'active')
    and exists (
      select 1
      from public.loads l
      where l.assigned_transporter_id = old.id
        and l.status in ('pending', 'assigned', 'accepted', 'in_transit')
    ) then
    raise exception 'Transporter has active or queued orders. Reassign or close them before changing account status.';
  end if;

  return new;
end;
$function$;

revoke all on function public.prevent_transporter_deactivation_with_active_loads() from public, anon, authenticated;

drop trigger if exists prevent_transporter_deactivation_with_active_loads on public.transporters;
create trigger prevent_transporter_deactivation_with_active_loads
before update of verification_status, account_status
on public.transporters
for each row
execute function public.prevent_transporter_deactivation_with_active_loads();


create or replace function public.prevent_transporter_vehicle_rejection_with_active_loads()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.verification_status = 'rejected'
    and old.verification_status is distinct from 'rejected'
    and exists (
      select 1
      from public.loads l
      where l.assigned_transporter_vehicle_id = old.id
        and l.status in ('assigned', 'accepted', 'in_transit')
    ) then
    raise exception 'Vehicle has an assigned or active order. Complete or reassign it before rejecting the vehicle.';
  end if;

  return new;
end;
$function$;

revoke all on function public.prevent_transporter_vehicle_rejection_with_active_loads() from public, anon, authenticated;

drop trigger if exists prevent_transporter_vehicle_rejection_with_active_loads on public.transporter_vehicles;
create trigger prevent_transporter_vehicle_rejection_with_active_loads
before update of verification_status
on public.transporter_vehicles
for each row
execute function public.prevent_transporter_vehicle_rejection_with_active_loads();


create or replace function public.lock_transporter_and_vehicle_for_active_load_assignment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_transporter_id uuid;
  v_vehicle_id uuid;
begin
  if new.assigned_transporter_id is not null
    and new.status in ('pending', 'assigned', 'accepted', 'in_transit')
    and (
      old.assigned_transporter_id is distinct from new.assigned_transporter_id
      or old.status is distinct from new.status
    ) then
    select t.id
      into v_transporter_id
    from public.transporters t
    where t.id = new.assigned_transporter_id
      and t.verification_status = 'approved'
      and t.account_status = 'active'
    for share;

    if v_transporter_id is null then
      raise exception 'An approved and active Transporter is required for this order.';
    end if;
  end if;

  if new.assigned_transporter_vehicle_id is not null
    and old.assigned_transporter_vehicle_id is distinct from new.assigned_transporter_vehicle_id
    and new.status in ('assigned', 'accepted', 'in_transit') then
    select v.id
      into v_vehicle_id
    from public.transporter_vehicles v
    where v.id = new.assigned_transporter_vehicle_id
      and v.transporter_id = new.assigned_transporter_id
      and v.verification_status = 'approved'
      and v.availability = true
    for share;

    if v_vehicle_id is null then
      raise exception 'An available, approved fleet vehicle belonging to this Transporter is required.';
    end if;
  end if;

  return new;
end;
$function$;

revoke all on function public.lock_transporter_and_vehicle_for_active_load_assignment() from public, anon, authenticated;

drop trigger if exists lock_transporter_and_vehicle_for_active_load_assignment on public.loads;
create trigger lock_transporter_and_vehicle_for_active_load_assignment
before update of assigned_transporter_id, assigned_transporter_vehicle_id, status
on public.loads
for each row
execute function public.lock_transporter_and_vehicle_for_active_load_assignment();
