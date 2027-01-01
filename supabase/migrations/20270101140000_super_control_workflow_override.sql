-- Audited Admin-only workflow override for exceptional operational recovery.
-- This bypasses normal status-transition sequencing only. It never creates or
-- approves KYC, insurance, Driver acceptance, GPS consent, POD, or payment facts.

alter table public.super_control_audit_logs
  add column if not exists load_snapshot_after jsonb,
  add column if not exists target_status text;

alter table public.super_control_audit_logs
  drop constraint if exists super_control_audit_logs_action_key_check;

alter table public.super_control_audit_logs
  add constraint super_control_audit_logs_action_key_check
  check (action_key in (
    'order_review_opened',
    'operational_exception_reviewed',
    'manual_workflow_action_requested',
    'workflow_status_overridden'
  ));

create or replace function private.admin_super_control_transition_load(
  p_load_id uuid,
  p_new_status text,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_admin_id uuid := auth.uid();
  v_load public.loads%rowtype;
  v_before jsonb;
  v_after jsonb;
  v_log_id uuid;
  v_insurance_ok boolean := false;
begin
  if v_admin_id is null or not public.is_hkloadx_admin() then
    raise exception 'Admin access required.';
  end if;

  if p_load_id is null then
    raise exception 'Load ID is required.';
  end if;

  if p_new_status is null or p_new_status not in (
    'assigned', 'accepted', 'picked_up', 'in_transit', 'delivered', 'cancelled'
  ) then
    raise exception 'Invalid Super Control target status.';
  end if;

  if char_length(trim(coalesce(p_reason, ''))) not between 5 and 2000 then
    raise exception 'Enter a reason between 5 and 2000 characters.';
  end if;

  select * into v_load
  from public.loads
  where id = p_load_id
  for update;

  if not found then
    raise exception 'Load not found.';
  end if;

  if v_load.status = p_new_status then
    raise exception 'Order is already in the selected status.';
  end if;

  if p_new_status = 'cancelled' then
    if v_load.status = 'delivered' then
      raise exception 'A delivered order cannot be cancelled through Super Control.';
    end if;
  else
    -- Financial agreement is a factual prerequisite, not an overrideable UI step.
    if v_load.final_company_rate is null
       or v_load.final_company_rate <= 0
       or v_load.final_transporter_rate is null
       or v_load.final_transporter_rate <= 0
       or v_load.final_transporter_rate > v_load.final_company_rate then
      raise exception 'Valid final Shipper and Driver/Transporter rates are required.';
    end if;

    -- Confirm the currently assigned Driver and vehicle are real, approved,
    -- active, and (for a fleet assignment) linked to the same Transporter.
    if v_load.assigned_to is null then
      raise exception 'A Driver must be assigned before this workflow stage.';
    end if;

    if v_load.payee_type = 'transporter' then
      if not exists (
        select 1
        from public.transporters t
        join public.drivers d
          on d.transporter_id = t.id
         and d.user_id = v_load.assigned_to
        join public.transporter_vehicles tv
          on tv.id = v_load.assigned_transporter_vehicle_id
         and tv.transporter_id = t.id
         and tv.assigned_driver_id = d.id
        join public.transporter_driver_links tdl
          on tdl.transporter_id = t.id
         and tdl.driver_id = d.id
         and tdl.link_status = 'approved'
        where t.id = v_load.assigned_transporter_id
          and t.verification_status = 'approved'
          and t.account_status = 'active'
          and d.verification_status = 'approved'
          and d.account_status = 'active'
          and tv.verification_status = 'approved'
      ) then
        raise exception 'Assigned Transporter, Driver, fleet vehicle and approved link must remain valid.';
      end if;
    elsif v_load.payee_type = 'driver' then
      if not exists (
        select 1
        from public.drivers d
        join public.vehicles v on v.driver_id = d.id
        where d.user_id = v_load.assigned_to
          and d.transporter_id is null
          and d.verification_status = 'approved'
          and d.account_status = 'active'
          and v.id = v_load.assigned_vehicle_id
          and v.verification_status = 'approved'
      ) then
        raise exception 'Assigned individual Driver and approved vehicle must remain valid.';
      end if;
    else
      raise exception 'A valid Driver or Transporter payee configuration is required.';
    end if;

    -- Latest insurance must be Admin-approved, currently valid, and match
    -- the invoice value. Super Control cannot waive insurance.
    select exists (
      select 1
      from public.load_insurance_documents i
      where i.load_id = p_load_id
        and i.verification_status = 'approved'
        and i.invoice_value = i.insured_value
        and i.policy_start_date <= current_date
        and i.policy_expiry_date >= current_date
        and i.policy_document_path is not null
        and i.insurer_name is not null
        and i.policy_number is not null
      order by i.created_at desc
      limit 1
    ) into v_insurance_ok;

    if not v_insurance_ok then
      raise exception 'Current Admin-approved Goods-in-Transit insurance is required.';
    end if;

    if p_new_status in ('accepted', 'picked_up', 'in_transit', 'delivered')
       and v_load.driver_response is distinct from 'accepted' then
      raise exception 'Driver acceptance must be recorded by the Driver.';
    end if;

    if p_new_status in ('picked_up', 'in_transit') and not exists (
      select 1 from public.trip_sessions ts
      join public.drivers d on d.id = ts.driver_id
      where ts.load_id = p_load_id
        and d.user_id = v_load.assigned_to
        and ts.pickup_confirmed_at is not null
        and ts.location_permission_confirmed_at is not null
    ) then
      raise exception 'Driver pickup confirmation and separate GPS consent record are required.';
    end if;

    if p_new_status = 'in_transit' and not exists (
      select 1 from public.trip_sessions ts
      join public.drivers d on d.id = ts.driver_id
      where ts.load_id = p_load_id
        and d.user_id = v_load.assigned_to
        and ts.transit_started_at is not null
        and ts.location_permission_confirmed_at is not null
    ) then
      raise exception 'A Driver-started trip with recorded GPS consent is required.';
    end if;

    if p_new_status = 'delivered' and not exists (
      select 1
      from public.load_delivery_proofs dp
      where dp.load_id = p_load_id
        and dp.driver_user_id = v_load.assigned_to
        and dp.verification_status = 'verified'
        and dp.verified_by is not null
        and dp.verified_at is not null
    ) then
      raise exception 'Admin-verified delivery proof is required before delivery completion.';
    end if;
  end if;

  v_before := to_jsonb(v_load);

  update public.loads
  set status = p_new_status
  where id = p_load_id
  returning to_jsonb(public.loads.*) into v_after;

  insert into public.super_control_audit_logs (
    load_id, admin_user_id, action_key, reason,
    load_snapshot, load_snapshot_after, target_status
  )
  values (
    p_load_id, v_admin_id, 'workflow_status_overridden', trim(p_reason),
    v_before, v_after, p_new_status
  )
  returning id into v_log_id;

  return jsonb_build_object(
    'success', true,
    'load_id', p_load_id,
    'previous_status', v_load.status,
    'new_status', p_new_status,
    'audit_id', v_log_id
  );
end;
$function$;

revoke all on function private.admin_super_control_transition_load(uuid, text, text)
  from public, anon, authenticated;
grant execute on function private.admin_super_control_transition_load(uuid, text, text)
  to authenticated;

create or replace function public.admin_super_control_transition_load(
  p_load_id uuid,
  p_new_status text,
  p_reason text
)
returns jsonb
language sql
security invoker
set search_path = ''
as $wrapper$
  select private.admin_super_control_transition_load(p_load_id, p_new_status, p_reason);
$wrapper$;

revoke all on function public.admin_super_control_transition_load(uuid, text, text)
  from public, anon;
grant execute on function public.admin_super_control_transition_load(uuid, text, text)
  to authenticated;
