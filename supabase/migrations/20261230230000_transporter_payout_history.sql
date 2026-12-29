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
