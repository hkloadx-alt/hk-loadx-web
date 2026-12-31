"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";

type ReviewAction = "verify" | "reject";

async function requireAdmin() {
  const supabase = await createClient();
  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);
  const { data: { user }, error: authError } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;
  if (authError || !user) return { supabase, error: "Please login again." };
  if (adminError || isAdmin !== true) return { supabase, error: "Admin access required." };
  return { supabase, error: null };
}

export async function reviewCompanyPayment(
  paymentId: string,
  action: ReviewAction,
  adminNote: string
) {
  if (!paymentId || !["verify", "reject"].includes(action)) {
    return { success: false, message: "Invalid payment review details." };
  }
  if (action === "reject" && adminNote.trim().length < 2) {
    return { success: false, message: "Rejection reason is required." };
  }

  const { supabase, error: accessError } = await requireAdmin();
  if (accessError) return { success: false, message: accessError };

  const { data, error } = await supabase.rpc("admin_review_company_payment", {
    p_payment_id: paymentId,
    p_action: action,
    p_admin_note: adminNote.trim() || null,
  });

  if (error) return { success: false, message: error.message };
  const result = data as { success?: boolean; message?: string } | null;
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
  revalidatePath("/company");
  return {
    success: result?.success === true,
    message: result?.message || "Payment review completed.",
  };
}

export async function recordOutgoingPayout(input: {
  loadId: string;
  amount: number;
  paymentMethod: "bank_transfer" | "upi";
  transactionReference: string;
  paymentStage: "advance" | "balance" | "full";
  adminNote: string;
  receiptFile?: File | null;
}) {
  if (
    !input.loadId ||
    !Number.isFinite(input.amount) ||
    input.amount <= 0 ||
    !["bank_transfer", "upi"].includes(input.paymentMethod) ||
    !["advance", "balance", "full"].includes(input.paymentStage) ||
    input.transactionReference.trim().length < 2
  ) {
    return { success: false, message: "Enter valid payout details." };
  }

  const { supabase, error: accessError } = await requireAdmin();
  if (accessError) return { success: false, message: accessError };

  const file = input.receiptFile || null;
  let receiptPath: string | null = null;
  let receiptOwnerUserId: string | null = null;
  if (file) {
    // Derive the receipt owner from the database, never from client-supplied data.
    const { data: payoutLoad, error: loadError } = await supabase
      .from("loads")
      .select("assigned_to, payee_type")
      .eq("id", input.loadId)
      .maybeSingle();
    if (loadError || !payoutLoad || payoutLoad.payee_type !== "driver" || !payoutLoad.assigned_to) {
      return { success: false, message: "A currently assigned Driver payee is required for this receipt." };
    }
    receiptOwnerUserId = payoutLoad.assigned_to;
    const allowed = new Map([["application/pdf","pdf"],["image/jpeg","jpg"],["image/png","png"],["image/webp","webp"]]);
    const extension = allowed.get(file.type);
    if (!extension || file.size <= 0 || file.size > 5 * 1024 * 1024) return { success: false, message: "Receipt must be PDF/JPG/PNG/WEBP and no larger than 5 MB." };
    receiptPath = `${receiptOwnerUserId}/payouts/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("hkloadx-private-documents").upload(receiptPath, file, { contentType: file.type, upsert: false });
    if (uploadError) return { success: false, message: `Receipt upload failed: ${uploadError.message}` };
  }

  const { data, error } = await supabase.rpc("admin_record_outgoing_payout", {
    p_load_id: input.loadId,
    p_amount: input.amount,
    p_payment_method: input.paymentMethod,
    p_transaction_reference: input.transactionReference.trim(),
    p_payment_stage: input.paymentStage,
    p_admin_note: input.adminNote.trim() || null,
  });

  if (error) {
    if (receiptPath) await supabase.storage.from("hkloadx-private-documents").remove([receiptPath]);
    return { success: false, message: error.message };
  }
  if (receiptPath) {
    const { error: attachError } = await supabase.from("payments").update({ receipt_document_path: receiptPath }).eq("id", data);
    if (attachError) {
      await supabase.storage.from("hkloadx-private-documents").remove([receiptPath]);
      revalidatePath("/admin/payments");
      return { success: true, message: "Payout recorded, but receipt could not be attached. Please contact support.", paymentId: data };
    }
  }
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
  return { success: true, message: "Outgoing payout recorded successfully.", paymentId: data };
}
