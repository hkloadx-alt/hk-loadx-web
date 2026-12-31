-- Preserve owner-only read access to historical Transporter settlements after
-- account suspension/rejection. Account status still gates new assignments and
-- payouts; this RPC exposes only the authenticated owner's own payout history.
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
    and p.payment_direction = 'outgoing'
    and p.payment_type = 'transporter_settlement'
  order by p.created_at desc
  limit 200;
$function$;

revoke all on function public.get_my_transporter_payout_history() from public, anon;
grant execute on function public.get_my_transporter_payout_history() to authenticated;
