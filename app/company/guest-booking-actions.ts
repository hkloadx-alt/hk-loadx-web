"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../lib/supabase/server";

export async function respondToCompanyGuestQuote(
  bookingReference: string,
  action: "accept" | "decline"
) {
  const reference = bookingReference.trim().toUpperCase();
  if (!reference || !["accept", "decline"].includes(action)) {
    return { success: false, message: "Invalid booking response." };
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user?.email) {
    return { success: false, message: "Please login again to continue." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles").select("role").eq("id", user.id).single();
  if (profileError || profile?.role !== "company") {
    return { success: false, message: "Company account access required." };
  }

  const { data: company, error: companyError } = await supabase
    .from("companies")
    .select("email, verification_status, account_status")
    .eq("user_id", user.id).maybeSingle();

  if (
    companyError || !company ||
    company.verification_status !== "approved" ||
    company.account_status !== "active" ||
    company.email?.trim().toLowerCase() !== user.email.trim().toLowerCase()
  ) {
    return { success: false, message: "An active, approved company account using this email is required." };
  }

  const { data, error } = await supabase.rpc("respond_to_guest_booking_quote", {
    p_booking_reference: reference,
    p_action: action,
  });
  if (error) return { success: false, message: error.message };

  revalidatePath("/company");
  const result = data as { message?: string } | null;
  return {
    success: true,
    message: result?.message || (action === "accept" ? "Quote accepted." : "Quote declined."),
  };
}
