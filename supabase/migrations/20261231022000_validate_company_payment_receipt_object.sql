-- Require a real, non-empty, owner-matched receipt object for every
-- newly submitted incoming Company payment. This prevents a forged path or
-- missing upload from being presented to Admin as payment evidence.

CREATE OR REPLACE FUNCTION public.validate_company_payment_receipt_object()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_company_user_id uuid;
  v_object_size bigint;
  v_object_mime text;
BEGIN
  IF NEW.payment_type <> 'company_payment'
     OR NEW.payment_direction <> 'incoming' THEN
    RETURN NEW;
  END IF;

  IF NEW.company_id IS NULL
     OR NEW.recorded_by IS NULL
     OR NEW.receipt_document_path IS NULL THEN
    RAISE EXCEPTION 'Company payment requires an uploaded receipt.';
  END IF;

  SELECT c.user_id
  INTO v_company_user_id
  FROM public.companies c
  WHERE c.id = NEW.company_id;

  IF v_company_user_id IS NULL
     OR NEW.recorded_by IS DISTINCT FROM v_company_user_id
     OR NEW.receipt_document_path !~ (
       '^' || v_company_user_id::text || '/payments/[^/]+$'
     ) THEN
    RAISE EXCEPTION 'Payment receipt must belong to the submitting Company account.';
  END IF;

  SELECT
    CASE
      WHEN (o.metadata ->> 'size') ~ '^[0-9]+$'
        THEN (o.metadata ->> 'size')::bigint
      ELSE NULL
    END,
    lower(coalesce(o.metadata ->> 'mimetype', ''))
  INTO v_object_size, v_object_mime
  FROM storage.objects o
  WHERE o.bucket_id = 'hkloadx-private-documents'
    AND o.name = NEW.receipt_document_path
    AND o.owner_id = v_company_user_id::text;

  IF v_object_size IS NULL
     OR v_object_size <= 0
     OR v_object_size > 10485760
     OR v_object_mime NOT IN ('application/pdf', 'image/jpeg', 'image/png') THEN
    RAISE EXCEPTION 'Payment receipt is missing, empty, oversized, unsupported, or not owned by this Company.';
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.validate_company_payment_receipt_object()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS validate_company_payment_receipt_object ON public.payments;

CREATE TRIGGER validate_company_payment_receipt_object
BEFORE INSERT OR UPDATE OF
  company_id,
  recorded_by,
  receipt_document_path,
  payment_type,
  payment_direction
ON public.payments
FOR EACH ROW
EXECUTE FUNCTION public.validate_company_payment_receipt_object();
