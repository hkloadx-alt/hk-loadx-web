-- Drivers must not query public.loads directly: the table contains company rates and HK LOADX payout data.
-- Return only operational fields needed by the assigned-driver dashboard.
drop policy if exists "Driver view assigned loads" on public.loads;

create or replace function public.driver_get_assigned_loads()
returns table (
  id uuid,
  pickup_city text,
  drop_city text,
  material_type text,
  truck_type text,
  weight text,
  pickup_date date,
  status text,
  driver_response text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    l.id,
    l.pickup_city,
    l.drop_city,
    l.material_type,
    l.truck_type,
    l.weight,
    l.pickup_date,
    l.status,
    l.driver_response,
    l.created_at
  from public.loads l
  where (select auth.uid()) is not null
    and l.assigned_to = (select auth.uid())
    and exists (
      select 1
      from public.drivers d
      where d.user_id = (select auth.uid())
        and d.verification_status = 'approved'
        and d.account_status = 'active'
    )
  order by l.created_at desc;
$$;

revoke all on function public.driver_get_assigned_loads() from public, anon;
grant execute on function public.driver_get_assigned_loads() to authenticated;
