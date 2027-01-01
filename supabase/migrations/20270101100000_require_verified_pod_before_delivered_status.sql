-- Delivery completion must always be backed by an Admin-verified POD.
-- This closes the direct status-RPC path for both Admin and Executive users.
create or replace function public.update_load_status(
  target_load_id uuid,
  new_status text
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  current_status text;
  is_admin boolean;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  is_admin := public.is_hkloadx_admin();

  if target_load_id is null then
    raise exception 'Load ID is required';
  end if;

  if new_status is null or btrim(new_status) = '' then
    raise exception 'Load status is required';
  end if;

  if new_status not in (
    'pending',
    'assigned',
    'accepted',
    'picked_up',
    'in_transit',
    'delivered',
    'cancelled'
  ) then
    raise exception 'Invalid load status';
  end if;

  if not is_admin and not (
    exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'executive'
    )
    and public.has_executive_permission('manage_loads')
  ) then
    raise exception 'Permission denied';
  end if;

  select l.status
  into current_status
  from public.loads l
  where l.id = target_load_id
    and (
      is_admin
      or l.assigned_to = (select auth.uid())
    )
  for update;

  if not found then
    raise exception 'Load not found or not assigned to you';
  end if;

  -- No manual status change may substitute for delivery evidence.
  -- The normal Admin POD review remains the canonical completion path.
  if new_status = 'delivered' and (
    current_status <> 'in_transit'
    or not exists (
      select 1
      from public.load_delivery_proofs proof
      where proof.load_id = target_load_id
        and proof.verification_status = 'verified'
        and proof.verified_by is not null
        and proof.verified_at is not null
    )
  ) then
    raise exception 'Verified delivery proof is required before marking this order delivered.';
  end if;

  if not is_admin and not (
    (current_status = 'pending'
      and new_status in ('assigned', 'cancelled'))
    or
    (current_status = 'assigned'
      and new_status = 'cancelled')
    or
    (current_status = 'accepted'
      and new_status in ('picked_up', 'cancelled'))
    or
    (current_status = 'in_transit'
      and new_status = 'delivered')
  ) then
    raise exception 'Invalid status transition. Trip start requires driver GPS.';
  end if;

  update public.loads
  set status = new_status
  where id = target_load_id;

  return true;
end;
$function$;

-- Preserve the existing function grants; authorization remains enforced
-- inside the SECURITY DEFINER function and the POD gate applies to all callers.
