-- Prevent Admin/Executive Driver rejection while the Driver owns an assigned or active order.
-- Fail closed if the Driver record cannot be resolved or an active order exists.
create or replace function public.update_driver_verification(
  target_driver_id uuid,
  new_status text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_driver_user_id uuid;
begin
  if not (
    public.is_hkloadx_admin()
    or public.has_executive_permission('verify_drivers')
  ) then
    raise exception 'Permission denied';
  end if;

  if new_status not in ('pending', 'approved', 'rejected') then
    raise exception 'Invalid verification status';
  end if;

  select d.user_id
  into v_driver_user_id
  from public.drivers d
  where d.id = target_driver_id
  for update;

  if v_driver_user_id is null then
    raise exception 'Driver not found';
  end if;

  if new_status = 'rejected' and exists (
    select 1
    from public.loads l
    where l.assigned_to = v_driver_user_id
      and l.status in ('assigned', 'accepted', 'in_transit')
  ) then
    raise exception 'Driver cannot be rejected while an order is assigned or active. Complete or safely reassign the order first.';
  end if;

  update public.drivers
  set verification_status = new_status
  where id = target_driver_id;

  if not found then
    raise exception 'Driver not found';
  end if;

  return true;
end;
$function$;

revoke all on function public.update_driver_verification(uuid, text) from public, anon;
grant execute on function public.update_driver_verification(uuid, text) to authenticated;
