-- Link each finance payee to one verified transporter account and expose
-- a restricted, read-only payout history RPC (never raw payments rows).
alter table public.transporter_payees
  add column if not exists transporter_id uuid
  references public.transporters(id) on delete restrict;

create unique index if not exists transporter_payees_transporter_id_uidx
  on public.transporter_payees(transporter_id)
  where transporter_id is not null;

create index if not exists payments_transporter_settlement_history_idx
  on public.payments(transporter_payee_id, created_at desc)
  where payment_direction = 'outgoing'
    and payment_type = 'transporter_settlement';

create or replace function public.get_my_transporter_payout_history()
returns table (
  payment_id uuid,
  amount numeric,
  payment_method text,
  transaction_reference text,
  payment_status text,
  payment_stage text,
  paid_at timestamptz,
  created_at timestamptz,
  pickup_city text,
  drop_city text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    p.id,
    p.amount,
    p.payment_method,
    p.transaction_reference,
    p.status,
    p.payment_stage,
    p.paid_at,
    p.created_at,
    l.pickup_city,
    l.drop_city
  from public.payments p
  join public.transporter_payees tp
    on tp.id = p.transporter_payee_id
  join public.transporters t
    on t.id = tp.transporter_id
  join public.loads l
    on l.id = p.load_id
  where t.user_id = auth.uid()
    and t.verification_status = 'approved'
    and t.account_status = 'active'
    and p.payment_direction = 'outgoing'
    and p.payment_type = 'transporter_settlement'
  order by p.created_at desc
  limit 200;
$function$;

revoke all on function public.get_my_transporter_payout_history() from public, anon;
grant execute on function public.get_my_transporter_payout_history() to authenticated;


-- Enforce payee-to-fleet ownership at the database boundary. An Admin payout
-- must target the Transporter that owns the assigned fleet vehicle for this
-- load; an unrelated active payee must never receive this settlement.
create or replace function public.validate_transporter_settlement_payee()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_load public.loads%rowtype;
  v_vehicle_transporter_id uuid;
  v_payee_transporter_id uuid;
begin
  if new.payment_type <> 'transporter_settlement'
     or new.payment_direction <> 'outgoing' then
    return new;
  end if;

  if new.load_id is null or new.transporter_payee_id is null then
    raise exception 'Transporter settlement requires a load and linked payee.';
  end if;

  select * into v_load
  from public.loads
  where id = new.load_id
  for share;

  if not found
     or v_load.payee_type <> 'transporter'
     or v_load.transporter_payee_id is distinct from new.transporter_payee_id
     or v_load.assigned_transporter_vehicle_id is null then
    raise exception 'Transporter payee must match the assigned Transporter fleet vehicle.';
  end if;

  select tv.transporter_id into v_vehicle_transporter_id
  from public.transporter_vehicles tv
  where tv.id = v_load.assigned_transporter_vehicle_id
    and tv.verification_status = 'approved';

  select tp.transporter_id into v_payee_transporter_id
  from public.transporter_payees tp
  join public.transporters t on t.id = tp.transporter_id
  where tp.id = new.transporter_payee_id
    and tp.is_active = true
    and t.verification_status = 'approved'
    and t.account_status = 'active';

  if v_vehicle_transporter_id is null
     or v_payee_transporter_id is null
     or v_vehicle_transporter_id is distinct from v_payee_transporter_id then
    raise exception 'Selected payout payee does not own the assigned approved fleet vehicle.';
  end if;

  return new;
end;
$function$;

revoke all on function public.validate_transporter_settlement_payee() from public, anon, authenticated;

drop trigger if exists validate_transporter_settlement_payee on public.payments;
create trigger validate_transporter_settlement_payee
before insert or update of load_id, transporter_payee_id, payment_type, payment_direction
on public.payments
for each row
execute function public.validate_transporter_settlement_payee();
