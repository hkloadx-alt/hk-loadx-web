-- Prevent changing a fleet vehicle's default Driver while it is assigned to an active load.
-- Both this function and per-order assignment lock the vehicle row, serializing the checks.
create or replace function public.assign_transporter_vehicle_driver(p_vehicle_id uuid, p_driver_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_transporter_id uuid;
  v_vehicle_id uuid;
begin
  select t.id
  into v_transporter_id
  from public.transporters t
  where t.user_id = auth.uid()
    and t.verification_status = 'approved'
    and t.account_status = 'active';

  if v_transporter_id is null then
    return false;
  end if;

  select v.id
  into v_vehicle_id
  from public.transporter_vehicles v
  where v.id = p_vehicle_id
    and v.transporter_id = v_transporter_id
    and v.verification_status = 'approved'
  for update;

  if v_vehicle_id is null then
    return false;
  end if;

  if exists (
    select 1
    from public.loads l
    where l.assigned_transporter_vehicle_id = v_vehicle_id
      and l.status in ('assigned', 'accepted', 'in_transit')
  ) then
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

  update public.transporter_vehicles v
  set assigned_driver_id = p_driver_id,
      availability = true,
      updated_at = now()
  where v.id = v_vehicle_id
    and v.transporter_id = v_transporter_id
    and v.verification_status = 'approved'
    and not exists (
      select 1
      from public.loads l
      where l.assigned_transporter_vehicle_id = v.id
        and l.status in ('assigned', 'accepted', 'in_transit')
    );

  return found;
end;
$function$;

revoke all on function public.assign_transporter_vehicle_driver(uuid, uuid) from public, anon;
grant execute on function public.assign_transporter_vehicle_driver(uuid, uuid) to authenticated;
