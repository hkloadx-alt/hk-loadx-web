create or replace function public.company_submit_payment(
  p_load_id uuid,
  p_amount numeric,
  p_payment_method text,
  p_transaction_reference text,
  p_receipt_document_path text,
  p_payment_stage text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_company_id uuid;
  v_load public.loads%rowtype;
  v_total_paid numeric;
  v_pending_count integer;
  v_remaining numeric;
  v_advance_amount numeric;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.';
  end if;

  select id into v_company_id
  from public.companies
  where user_id = auth.uid()
    and verification_status = 'approved'
    and account_status = 'active';

  if v_company_id is null then
    raise exception 'Approved active company account required.';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Invalid payment amount.';
  end if;

  if p_payment_method is null or p_payment_method not in ('bank_transfer', 'upi') then
    raise exception 'Invalid payment method.';
  end if;

  if p_payment_stage is null or p_payment_stage not in ('advance', 'balance', 'full') then
    raise exception 'Invalid payment stage.';
  end if;

  if length(trim(coalesce(p_transaction_reference, ''))) < 2
    or length(trim(coalesce(p_receipt_document_path, ''))) < 5
    or p_receipt_document_path !~ ('^' || auth.uid()::text || '/payments/[^/]+$') then
    raise exception 'Valid transaction reference and receipt are required.';
  end if;

  select * into v_load
  from public.loads
  where id = p_load_id and company_id = v_company_id
  for update;

  if not found or v_load.final_company_rate is null then
    raise exception 'Load not found or company rate not finalized.';
  end if;

  select count(*) into v_pending_count
  from public.payments
  where load_id = p_load_id
    and payment_type = 'company_payment'
    and status = 'pending';

  if v_pending_count > 0 then
    raise exception 'Previous payment is awaiting Admin verification.';
  end if;

  select coalesce(sum(amount), 0) into v_total_paid
  from public.payments
  where load_id = p_load_id
    and payment_type = 'company_payment'
    and status = 'paid';

  v_remaining := v_load.final_company_rate - v_total_paid;
  if v_remaining <= 0 or p_amount > v_remaining then
    raise exception 'Payment exceeds remaining company balance.';
  end if;

  v_advance_amount := round(v_load.final_company_rate * v_load.company_advance_percent / 100, 2);

  if p_payment_stage = 'advance'
    and (v_total_paid >= v_advance_amount or p_amount > v_advance_amount - v_total_paid) then
    raise exception 'Advance exceeds the remaining configured advance amount.';
  end if;

  if p_payment_stage = 'full' and (v_total_paid > 0 or p_amount <> v_load.final_company_rate) then
    raise exception 'Full payment must equal the complete company rate.';
  end if;

  if p_payment_stage = 'balance' then
    if v_total_paid <= 0 or p_amount <> v_remaining then
      raise exception 'Balance must equal the remaining company amount.';
    end if;

    if v_load.status <> 'delivered' or not exists (
      select 1
      from public.load_delivery_proofs
      where load_id = p_load_id and verification_status = 'verified'
    ) then
      raise exception 'Balance payment is available only after Admin verifies delivery proof.';
    end if;
  end if;

  insert into public.payments (
    load_id, company_id, payment_type, amount, payment_method,
    transaction_reference, status, payment_direction, payment_stage,
    receipt_document_path, recorded_by
  ) values (
    p_load_id, v_company_id, 'company_payment', p_amount, p_payment_method,
    trim(p_transaction_reference), 'pending', 'incoming', p_payment_stage,
    p_receipt_document_path, auth.uid()
  );

  return jsonb_build_object('success', true, 'message', 'Payment submitted for Admin verification.');
end;
$function$;