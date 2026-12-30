"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";

export async function reviewTransporter(transporterId: string, decision: "approve" | "reject") {
  if (!transporterId || (decision !== "approve" && decision !== "reject")) {
    return { success: false, message: "Invalid Transporter review details." };
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Authentication required." };

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_hkloadx_admin");
  if (adminError || isAdmin !== true) return { success: false, message: "Admin access required." };

  if (decision === "reject") {
    const { data: activeLoads, error: loadsError } = await supabase
      .from("loads")
      .select("id, status")
      .eq("assigned_transporter_id", transporterId)
      .in("status", ["pending", "assigned", "accepted", "in_transit"])
      .limit(1);

    if (loadsError) {
      return { success: false, message: "Could not verify the Transporter's active orders. No account status was changed." };
    }
    if (activeLoads?.length) {
      return {
        success: false,
        message: "This Transporter still has active or queued orders. Reassign or close those orders before rejecting the account.",
      };
    }
  }

  const nextStatus = decision === "approve"
    ? { verification_status: "approved", account_status: "active" }
    : { verification_status: "rejected", account_status: "inactive" };

  const { error } = await supabase
    .from("transporters")
    .update(nextStatus)
    .eq("id", transporterId);

  if (error) return { success: false, message: error.message };
  revalidatePath("/admin/transporters");
  revalidatePath("/transporter");
  revalidatePath("/admin/loads");
  revalidatePath("/admin");
  revalidatePath("/company");
  revalidatePath("/driver");
  return { success: true, message: decision === "approve" ? "Transporter approved." : "Transporter rejected." };
}
