-- Use only the latest insurance submission when assigning a load to a Transporter.

create or replace function public.admin_assign_load_to_transporter(
  p_load_id uuid,
  p_transporter_id uuid,
  p_transporter_rate numeric
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_load public.loads%rowtype;
  v_payee_id uuid;
  v_pickup_date date;
begin
  if (select auth.uid()) is null or not public.is_hkloadx_admin() then
    raise exception 'Admin access required.';
  end if;

  select * into v_load
  from public.loads
  where id = p_load_id
  for update;

  if not found
    or v_load.status <> 'pending'
    or v_load.assigned_to is not null
    or v_load.assigned_vehicle_id is not null
    or v_load.assigned_transporter_vehicle_id is not null
    or v_load.assigned_transporter_id is not null then
    raise exception 'This order is not available for Transporter assignment.';
  end if;

  if v_load.rate_negotiation_status <> 'agreed'
    or v_load.final_company_rate is null
    or v_load.final_company_rate <= 0 then
    raise exception 'Final company rate agreement is required before assignment.';
  end if;

  if p_transporter_rate is null or p_transporter_rate <= 0
    or p_transporter_rate >= v_load.final_company_rate then
    raise exception 'Set a positive Transporter payout rate below the final company rate.';
  end if;

  v_pickup_date := coalesce(v_load.pickup_date::date, current_date);

  if not exists (
    select 1
    from (
      select li.*
      from public.load_insurance_documents li
      where li.load_id = v_load.id
        and li.company_id = v_load.company_id
      order by li.created_at desc
      limit 1
    ) li
    where li.verification_status = 'verified'
      and li.invoice_value = li.insured_value
      and li.policy_start_date <= v_pickup_date
      and li.policy_expiry_date >= v_pickup_date
  ) then
    raise exception 'The latest Goods-in-Transit insurance submission must be Admin-verified, value-matched and valid for the pickup date.';
  end if;

  if not exists (
    select 1 from public.transporters t
    where t.id = p_transporter_id
      and t.verification_status = 'approved'
      and t.account_status = 'active'
  ) then
    raise exception 'Transporter must be approved and active.';
  end if;

  select tp.id into v_payee_id
  from public.transporter_payees tp
  where tp.transporter_id = p_transporter_id
    and tp.is_active = true
  limit 1;

  if v_payee_id is null then
    raise exception 'No active Admin-linked payout account exists for this Transporter.';
  end if;

  update public.loads
  set assigned_transporter_id = p_transporter_id,
      final_transporter_rate = p_transporter_rate,
      payee_type = 'transporter',
      transporter_payee_id = v_payee_id
  where id = p_load_id
    and status = 'pending'
    and assigned_transporter_id is null;

  if not found then
    raise exception 'Transporter assignment could not be saved. Refresh and retry.';
  end if;

  return jsonb_build_object('success', true, 'transporter_id', p_transporter_id);
end;
$function$;

revoke all on function public.admin_assign_load_to_transporter(uuid, uuid, numeric) from public, anon;
grant execute on function public.admin_assign_load_to_transporter(uuid, uuid, numeric) to authenticated;

comment on function public.admin_assign_load_to_transporter(uuid, uuid, numeric) is
  'Admin-only Transporter assignment. Requires the latest insurance submission to be verified, value-matched and valid for pickup.';
