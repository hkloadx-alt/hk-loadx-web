-- Verify that POD object metadata exists in the private Storage bucket before
-- accepting a delivery proof. Storage objects are read-only from SQL; uploads
-- and deletes must continue to use the Supabase Storage API.

CREATE OR REPLACE FUNCTION public.driver_submit_delivery_proof(
  p_load_id uuid,
  p_delivery_photo_path text,
  p_receipt_document_path text,
  p_receiver_name text,
  p_receiver_mobile text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid;
  v_rows integer;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.drivers
    WHERE user_id = v_user_id
      AND verification_status = 'approved'
      AND account_status = 'active'
  ) THEN
    RAISE EXCEPTION 'Driver is not approved or active';
  END IF;

  IF p_load_id IS NULL
     OR p_delivery_photo_path IS NULL
     OR p_delivery_photo_path !~ (
       '^' || v_user_id::text || '/pod/' || p_load_id::text || '/[^/]+$'
     ) THEN
    RAISE EXCEPTION 'Invalid delivery photo path';
  END IF;

  IF p_receipt_document_path IS NOT NULL
     AND p_receipt_document_path !~ (
       '^' || v_user_id::text || '/pod/' || p_load_id::text || '/[^/]+$'
     ) THEN
    RAISE EXCEPTION 'Invalid receipt document path';
  END IF;

  IF length(trim(coalesce(p_receiver_name, ''))) < 2
     OR length(trim(coalesce(p_receiver_mobile, ''))) < 8
     OR length(trim(coalesce(p_receiver_mobile, ''))) > 20 THEN
    RAISE EXCEPTION 'Valid receiver details are required';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM storage.objects AS o
    WHERE o.bucket_id = 'hkloadx-private-documents'
      AND o.name = p_delivery_photo_path
      AND o.owner_id = v_user_id::text
      AND CASE
        WHEN (o.metadata ->> 'size') ~ '^[0-9]+$'
          THEN (o.metadata ->> 'size')::bigint > 0
        ELSE false
      END
  ) THEN
    RAISE EXCEPTION 'Delivery photo is missing, empty, or not owned by this Driver';
  END IF;

  IF p_receipt_document_path IS NOT NULL
     AND NOT EXISTS (
       SELECT 1
       FROM storage.objects AS o
       WHERE o.bucket_id = 'hkloadx-private-documents'
         AND o.name = p_receipt_document_path
         AND o.owner_id = v_user_id::text
         AND CASE
           WHEN (o.metadata ->> 'size') ~ '^[0-9]+$'
             THEN (o.metadata ->> 'size')::bigint > 0
           ELSE false
         END
     ) THEN
    RAISE EXCEPTION 'Receipt document is missing, empty, or not owned by this Driver';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.loads
    WHERE id = p_load_id
      AND assigned_to = v_user_id
      AND status = 'in_transit'
      AND driver_response = 'accepted'
  ) THEN
    RAISE EXCEPTION 'Load is not eligible for POD submission';
  END IF;

  INSERT INTO public.load_delivery_proofs (
    load_id,
    driver_user_id,
    delivery_photo_path,
    receipt_document_path,
    receiver_name,
    receiver_mobile,
    submitted_at,
    verification_status,
    admin_note,
    verified_by,
    verified_at
  )
  VALUES (
    p_load_id,
    v_user_id,
    p_delivery_photo_path,
    p_receipt_document_path,
    trim(p_receiver_name),
    trim(p_receiver_mobile),
    now(),
    'pending',
    NULL,
    NULL,
    NULL
  )
  ON CONFLICT (load_id)
  DO UPDATE SET
    delivery_photo_path = EXCLUDED.delivery_photo_path,
    receipt_document_path = EXCLUDED.receipt_document_path,
    receiver_name = EXCLUDED.receiver_name,
    receiver_mobile = EXCLUDED.receiver_mobile,
    submitted_at = now(),
    verification_status = 'pending',
    admin_note = NULL,
    verified_by = NULL,
    verified_at = NULL
  WHERE load_delivery_proofs.driver_user_id = v_user_id
    AND load_delivery_proofs.verification_status = 'rejected';

  GET DIAGNOSTICS v_rows = ROW_COUNT;

  IF v_rows = 0 THEN
    RAISE EXCEPTION 'A pending or verified POD already exists, or resubmission is not allowed';
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'verification_status', 'pending'
  );
END;
$function$;
