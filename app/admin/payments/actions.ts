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

  const { data, error } = await supabase.rpc("admin_record_outgoing_payout", {
    p_load_id: input.loadId,
    p_amount: input.amount,
    p_payment_method: input.paymentMethod,
    p_transaction_reference: input.transactionReference.trim(),
    p_payment_stage: input.paymentStage,
    p_admin_note: input.adminNote.trim() || null,
  });

  if (error) return { success: false, message: error.message };
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
  return { success: true, message: "Outgoing payout recorded successfully.", paymentId: data };
}
