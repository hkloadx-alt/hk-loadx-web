"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";

export async function linkTransporterPayee(transporterId: string, payeeId: string) {
  if (!transporterId || !payeeId) return { success: false, message: "Select a transporter and payout account." };
  const supabase = await createClient();
  const [auth, admin] = await Promise.all([supabase.auth.getUser(), supabase.rpc("is_hkloadx_admin")]);
  if (auth.error || !auth.data.user) return { success: false, message: "Please login again." };
  if (admin.error || admin.data !== true) return { success: false, message: "Admin access required." };

  const { data: transporter, error: transporterError } = await supabase
    .from("transporters").select("id, business_name, verification_status, account_status").eq("id", transporterId).maybeSingle();
  if (transporterError || !transporter) return { success: false, message: "Transporter not found." };
  if (transporter.verification_status !== "approved" || transporter.account_status !== "active") {
    return { success: false, message: "Only an approved and active transporter can be linked." };
  }

  const { data: payee, error: payeeError } = await supabase
    .from("transporter_payees").select("id, transporter_name, is_active, transporter_id").eq("id", payeeId).maybeSingle();
  if (payeeError || !payee) return { success: false, message: "Payout account not found." };
  if (!payee.is_active) return { success: false, message: "Only an active payout account can be linked." };
  if (payee.transporter_id && payee.transporter_id !== transporterId) return { success: false, message: "This payout account is already linked to another transporter." };
  if (payee.transporter_name.trim().toLowerCase() !== transporter.business_name.trim().toLowerCase()) {
    return { success: false, message: "Business name does not match the transporter registration." };
  }

  const { error } = await supabase.from("transporter_payees").update({ transporter_id: transporterId }).eq("id", payeeId);
  if (error) return { success: false, message: error.message };
  revalidatePath("/admin/transporters");
  revalidatePath("/transporter");
  return { success: true, message: "Payout account linked securely." };
}
