-- Secure transporter-owned fleet driver assignment.
-- Vehicle availability remains disabled until dispatch integration is complete.
create or replace function public.assign_transporter_vehicle_driver(p_vehicle_id uuid, p_driver_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $function$
declare v_transporter_id uuid;
begin
  select t.id into v_transporter_id from public.transporters t where t.user_id = auth.uid() and t.verification_status = 'approved' and t.account_status = 'active';
  if v_transporter_id is null then return false; end if;
  if not exists (select 1 from public.transporter_vehicles v where v.id = p_vehicle_id and v.transporter_id = v_transporter_id and v.verification_status = 'approved') then return false; end if;
  if not exists (select 1 from public.transporter_driver_links l join public.drivers d on d.id = l.driver_id where l.transporter_id = v_transporter_id and l.driver_id = p_driver_id and l.link_status = 'approved' and d.verification_status = 'approved' and d.account_status = 'active') then return false; end if;
  update public.transporter_vehicles set assigned_driver_id = p_driver_id, availability = false, updated_at = now() where id = p_vehicle_id and transporter_id = v_transporter_id and verification_status = 'approved' and (assigned_driver_id is null or assigned_driver_id = p_driver_id);
  return found;
end;
$function$;
revoke all on function public.assign_transporter_vehicle_driver(uuid, uuid) from public, anon;
grant execute on function public.assign_transporter_vehicle_driver(uuid, uuid) to authenticated;