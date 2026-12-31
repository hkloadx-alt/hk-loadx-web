-- Enforce Transporter fleet assignment at the database boundary before any payout.
-- UI checks are helpful, but this RPC remains the final authority.
CREATE OR REPLACE FUNCTION public.admin_record_outgoing_payout(
  p_load_id uuid,
  p_amount numeric,
  p_payment_method text,
  p_transaction_reference text,
  p_payment_stage text,
  p_admin_note text DEFAULT NULL::text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid;
  v_load public.loads%ROWTYPE;
  v_driver_id uuid;
  v_assigned_driver_id uuid;
  v_company_paid numeric;
  v_company_advance_required numeric;
  v_total_outgoing numeric;
  v_advance_limit numeric;
  v_payment_type text;
  v_payment_id uuid;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL OR NOT public.is_hkloadx_admin() THEN
    RAISE EXCEPTION 'Admin access required.';
  END IF;

  IF p_load_id IS NULL THEN
    RAISE EXCEPTION 'Load ID is required.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Enter a valid payout amount.';
  END IF;

  IF p_payment_method IS NULL
     OR p_payment_method NOT IN ('bank_transfer', 'upi') THEN
    RAISE EXCEPTION 'Invalid payment method.';
  END IF;

  IF p_payment_stage IS NULL
     OR p_payment_stage NOT IN ('advance', 'balance', 'full') THEN
    RAISE EXCEPTION 'Invalid payment stage.';
  END IF;

  IF length(trim(coalesce(p_transaction_reference, ''))) < 2 THEN
    RAISE EXCEPTION 'Transaction reference is required.';
  END IF;

  SELECT *
  INTO v_load
  FROM public.loads
  WHERE id = p_load_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Load not found.';
  END IF;

  IF v_load.final_company_rate IS NULL
     OR v_load.final_transporter_rate IS NULL
     OR v_load.final_transporter_rate <= 0 THEN
    RAISE EXCEPTION 'Company and transporter final rates are required.';
  END IF;

  IF v_load.final_transporter_rate > v_load.final_company_rate THEN
    RAISE EXCEPTION 'Transporter rate cannot exceed company rate.';
  END IF;

  IF v_load.company_advance_percent IS NULL
     OR v_load.company_advance_percent NOT IN (20, 30, 50) THEN
    RAISE EXCEPTION 'Invalid company advance configuration.';
  END IF;

  IF v_load.payee_type = 'driver' THEN
    IF v_load.assigned_to IS NULL THEN
      RAISE EXCEPTION 'Assign a driver before recording payout.';
    END IF;

    SELECT id INTO v_driver_id
    FROM public.drivers
    WHERE user_id = v_load.assigned_to;

    IF v_driver_id IS NULL THEN
      RAISE EXCEPTION 'Assigned driver record not found.';
    END IF;

    v_payment_type := 'driver_settlement';

  ELSIF v_load.payee_type = 'transporter' THEN
    IF v_load.transporter_payee_id IS NULL THEN
      RAISE EXCEPTION 'Select a transporter payee first.';
    END IF;

    IF v_load.assigned_transporter_id IS NULL
       OR v_load.assigned_transporter_vehicle_id IS NULL
       OR v_load.assigned_to IS NULL THEN
      RAISE EXCEPTION 'Transporter fleet assignment must be completed before payout.';
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM public.transporter_payees tp
      WHERE tp.id = v_load.transporter_payee_id
        AND tp.transporter_id = v_load.assigned_transporter_id
        AND tp.is_active = true
    ) THEN
      RAISE EXCEPTION 'Selected active payout account must belong to the assigned Transporter.';
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM public.transporters t
      WHERE t.id = v_load.assigned_transporter_id
        AND t.verification_status = 'approved'
        AND t.account_status = 'active'
    ) THEN
      RAISE EXCEPTION 'The assigned Transporter must remain approved and active before payout.';
    END IF;

    SELECT d.id INTO v_assigned_driver_id
    FROM public.drivers d
    JOIN public.transporter_driver_links tdl
      ON tdl.driver_id = d.id
     AND tdl.transporter_id = v_load.assigned_transporter_id
     AND tdl.link_status = 'approved'
    WHERE d.user_id = v_load.assigned_to
      AND d.transporter_id = v_load.assigned_transporter_id
      AND d.verification_status = 'approved'
      AND d.account_status = 'active';

    IF v_assigned_driver_id IS NULL THEN
      RAISE EXCEPTION 'Assigned Driver must be approved, active, and linked to the assigned Transporter.';
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM public.transporter_vehicles tv
      WHERE tv.id = v_load.assigned_transporter_vehicle_id
        AND tv.transporter_id = v_load.assigned_transporter_id
        AND tv.verification_status = 'approved'
        AND tv.assigned_driver_id = v_assigned_driver_id
    ) THEN
      RAISE EXCEPTION 'Assigned vehicle must be approved, belong to the assigned Transporter, and match its selected Driver.';
    END IF;

    v_payment_type := 'transporter_settlement';

  ELSE
    RAISE EXCEPTION 'Configure a valid payout payee first.';
  END IF;

  SELECT COALESCE(SUM(amount), 0)
  INTO v_company_paid
  FROM public.payments
  WHERE load_id = p_load_id
    AND payment_type = 'company_payment'
    AND payment_direction = 'incoming'
    AND status = 'paid';

  v_company_advance_required :=
    v_load.final_company_rate * v_load.company_advance_percent / 100;

  SELECT COALESCE(SUM(amount), 0)
  INTO v_total_outgoing
  FROM public.payments
  WHERE load_id = p_load_id
    AND payment_direction = 'outgoing'
    AND status = 'paid';

  IF v_total_outgoing + p_amount > v_load.final_transporter_rate THEN
    RAISE EXCEPTION 'Payout exceeds final transporter rate.';
  END IF;

  v_advance_limit :=
    v_load.final_transporter_rate * v_load.company_advance_percent / 100;

  IF p_payment_stage = 'advance' THEN
    IF v_company_paid < v_company_advance_required THEN
      RAISE EXCEPTION 'Company advance must be verified before payout.';
    END IF;

    IF v_total_outgoing > 0 THEN
      RAISE EXCEPTION 'Advance payout has already been recorded.';
    END IF;

    IF p_amount > v_advance_limit THEN
      RAISE EXCEPTION 'Advance exceeds configured transporter advance limit.';
    END IF;

  ELSIF p_payment_stage = 'balance' THEN
    IF v_total_outgoing <= 0 THEN
      RAISE EXCEPTION 'Record an advance payout before balance.';
    END IF;

    IF v_load.status <> 'delivered' OR NOT EXISTS (
      SELECT 1
      FROM public.load_delivery_proofs
      WHERE load_id = p_load_id
        AND verification_status = 'verified'
    ) THEN
      RAISE EXCEPTION 'Verified delivery proof is required for balance payout.';
    END IF;

    IF p_amount <> (v_load.final_transporter_rate - v_total_outgoing) THEN
      RAISE EXCEPTION 'Balance payout must equal the exact remaining amount.';
    END IF;

  ELSIF p_payment_stage = 'full' THEN
    IF v_total_outgoing > 0 THEN
      RAISE EXCEPTION 'Previous payout already exists. Record balance instead.';
    END IF;

    IF v_load.status <> 'delivered' OR NOT EXISTS (
      SELECT 1
      FROM public.load_delivery_proofs
      WHERE load_id = p_load_id
        AND verification_status = 'verified'
    ) THEN
      RAISE EXCEPTION 'Verified delivery proof is required for full payout.';
    END IF;

    IF p_amount <> v_load.final_transporter_rate THEN
      RAISE EXCEPTION 'Full payout must equal final transporter rate.';
    END IF;
  END IF;

  INSERT INTO public.payments (
    load_id,
    company_id,
    driver_id,
    transporter_payee_id,
    payment_type,
    amount,
    payment_method,
    transaction_reference,
    status,
    paid_at,
    payment_direction,
    payment_stage,
    admin_note,
    verified_by,
    verified_at,
    recorded_by
  )
  VALUES (
    p_load_id,
    NULL,
    v_driver_id,
    CASE
      WHEN v_load.payee_type = 'transporter'
      THEN v_load.transporter_payee_id
      ELSE NULL
    END,
    v_payment_type,
    p_amount,
    p_payment_method,
    trim(p_transaction_reference),
    'paid',
    now(),
    'outgoing',
    p_payment_stage,
    NULLIF(trim(coalesce(p_admin_note, '')), ''),
    v_user_id,
    now(),
    v_user_id
  )
  RETURNING id INTO v_payment_id;

  RETURN v_payment_id;
END;
$function$;
