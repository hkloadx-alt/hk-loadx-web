-- Do not let the default-driver action reopen a Transporter vehicle that is
-- already assigned to an active order. Lock the vehicle row so this operation
-- serializes with transporter_assign_load_to_driver, which also locks it.
create or replace function public.assign_transporter_vehicle_driver(
  p_vehicle_id uuid,
  p_driver_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_transporter_id uuid;
  v_vehicle public.transporter_vehicles%rowtype;
begin
  if auth.uid() is null then
    return false;
  end if;

  select t.id
    into v_transporter_id
  from public.transporters t
  where t.user_id = auth.uid()
    and t.verification_status = 'approved'
    and t.account_status = 'active';

  if v_transporter_id is null then
    return false;
  end if;

  select tv.*
    into v_vehicle
  from public.transporter_vehicles tv
  where tv.id = p_vehicle_id
    and tv.transporter_id = v_transporter_id
    and tv.verification_status = 'approved'
    and tv.availability = true
    and not exists (
      select 1
      from public.loads l
      where l.assigned_transporter_vehicle_id = tv.id
        and l.status in ('assigned', 'accepted', 'in_transit')
    )
  for update;

  if not found then
    return false;
  end if;

  if not exists (
    select 1
    from public.transporter_driver_links l
    join public.drivers d on d.id = l.driver_id
    where l.transporter_id = v_transporter_id
      and l.driver_id = p_driver_id
      and l.link_status = 'approved'
      and d.transporter_id = v_transporter_id
      and d.verification_status = 'approved'
      and d.account_status = 'active'
  ) then
    return false;
  end if;

  update public.transporter_vehicles
  set assigned_driver_id = p_driver_id,
      updated_at = now()
  where id = p_vehicle_id
    and transporter_id = v_transporter_id
    and verification_status = 'approved'
    and availability = true
    and not exists (
      select 1
      from public.loads l
      where l.assigned_transporter_vehicle_id = p_vehicle_id
        and l.status in ('assigned', 'accepted', 'in_transit')
    );

  return found;
end;
$function$;

revoke all on function public.assign_transporter_vehicle_driver(uuid, uuid)
  from public, anon;
grant execute on function public.assign_transporter_vehicle_driver(uuid, uuid)
  to authenticated;
