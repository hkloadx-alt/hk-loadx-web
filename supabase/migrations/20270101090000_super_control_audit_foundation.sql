-- Admin-only, append-only audit foundation for HK LOADX Super Control.
-- This migration deliberately records an audited control event without changing
-- load, KYC, insurance, delivery-proof, trip, or payment state.

create table if not exists public.super_control_audit_logs (
  id uuid primary key default gen_random_uuid(),
  load_id uuid not null references public.loads(id) on delete restrict,
  admin_user_id uuid not null references auth.users(id) on delete restrict,
  action_key text not null check (
    action_key in (
      'order_review_opened',
      'operational_exception_reviewed',
      'manual_workflow_action_requested'
    )
  ),
  reason text not null check (char_length(trim(reason)) between 5 and 2000),
  load_snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists super_control_audit_logs_load_created_idx
  on public.super_control_audit_logs (load_id, created_at desc);

alter table public.super_control_audit_logs enable row level security;

revoke all on table public.super_control_audit_logs from public, anon, authenticated;
grant select on table public.super_control_audit_logs to authenticated;

drop policy if exists "Admins can read Super Control audit logs"
  on public.super_control_audit_logs;
create policy "Admins can read Super Control audit logs"
  on public.super_control_audit_logs
  for select
  to authenticated
  using ((select public.is_hkloadx_admin()));

-- Keep the privileged implementation in a non-exposed schema. The public
-- RPC is only a SECURITY INVOKER wrapper, so the exposed API does not publish
-- another SECURITY DEFINER endpoint.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.admin_record_super_control_event(
  p_load_id uuid,
  p_action_key text,
  p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_admin_id uuid := auth.uid();
  v_snapshot jsonb;
  v_log_id uuid;
begin
  if v_admin_id is null or not public.is_hkloadx_admin() then
    raise exception 'Admin access required.';
  end if;

  if p_load_id is null then
    raise exception 'Load ID is required.';
  end if;

  if p_action_key is null or p_action_key not in (
    'order_review_opened',
    'operational_exception_reviewed',
    'manual_workflow_action_requested'
  ) then
    raise exception 'Invalid Super Control audit action.';
  end if;

  if char_length(trim(coalesce(p_reason, ''))) not between 5 and 2000 then
    raise exception 'Enter a reason between 5 and 2000 characters.';
  end if;

  select to_jsonb(l)
    into v_snapshot
  from public.loads l
  where l.id = p_load_id
  for update;

  if v_snapshot is null then
    raise exception 'Load not found.';
  end if;

  insert into public.super_control_audit_logs (
    load_id, admin_user_id, action_key, reason, load_snapshot
  )
  values (
    p_load_id, v_admin_id, p_action_key, trim(p_reason), v_snapshot
  )
  returning id into v_log_id;

  return v_log_id;
end;
$function$;

revoke all on function private.admin_record_super_control_event(uuid, text, text)
  from public, anon, authenticated;
-- The invoker wrapper needs EXECUTE on this private function. Its body still
-- rejects every caller who is not an authenticated HK LOADX Admin.
grant execute on function private.admin_record_super_control_event(uuid, text, text)
  to authenticated;

create or replace function public.admin_record_super_control_event(
  p_load_id uuid,
  p_action_key text,
  p_reason text
)
returns uuid
language sql
security invoker
set search_path = ''
as $wrapper$
  select private.admin_record_super_control_event(p_load_id, p_action_key, p_reason);
$wrapper$;

revoke all on function public.admin_record_super_control_event(uuid, text, text)
  from public, anon;
grant execute on function public.admin_record_super_control_event(uuid, text, text)
  to authenticated;

-- Enforce append-only behavior at the database layer, including accidental
-- privileged application updates/deletes. Table owners/superusers can still
-- deliberately disable triggers during controlled maintenance.
create or replace function private.reject_super_control_audit_mutation()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $trigger$
begin
  raise exception 'Super Control audit history is append-only.';
end;
$trigger$;

revoke all on function private.reject_super_control_audit_mutation()
  from public, anon, authenticated;

drop trigger if exists super_control_audit_no_update_delete
  on public.super_control_audit_logs;
create trigger super_control_audit_no_update_delete
  before update or delete on public.super_control_audit_logs
  for each row execute function private.reject_super_control_audit_mutation();

drop trigger if exists super_control_audit_no_truncate
  on public.super_control_audit_logs;
create trigger super_control_audit_no_truncate
  before truncate on public.super_control_audit_logs
  for each statement execute function private.reject_super_control_audit_mutation();

-- No INSERT, UPDATE, or DELETE policy is granted to client roles.
-- Audit rows are created only by the private Admin-checked SECURITY DEFINER implementation.
