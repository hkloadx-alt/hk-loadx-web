-- Release a Transporter fleet vehicle atomically when its load is rejected or delivered.
-- This closes the gap where an application-side availability update could fail after
-- the load status had already changed.
create or replace function public.release_transporter_vehicle_after_load_close()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if old.assigned_transporter_vehicle_id is not null
    and new.assigned_transporter_vehicle_id is null
    and (
      (new.status = 'pending' and new.driver_response = 'rejected')
      or new.status = 'delivered'
    ) then
    update public.transporter_vehicles
    set availability = true,
        assigned_driver_id = null,
        updated_at = now()
    where id = old.assigned_transporter_vehicle_id
      and transporter_id = old.assigned_transporter_id;
  end if;

  return new;
end;
$function$;

revoke all on function public.release_transporter_vehicle_after_load_close() from public, anon, authenticated;

drop trigger if exists release_transporter_vehicle_after_load_close
on public.loads;

create trigger release_transporter_vehicle_after_load_close
after update of status, assigned_transporter_vehicle_id, driver_response
on public.loads
for each row
execute function public.release_transporter_vehicle_after_load_close();
