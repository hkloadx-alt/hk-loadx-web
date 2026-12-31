"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";

type TransporterDecision = "approve" | "reject" | "suspend" | "reactivate";

export async function reviewTransporter(transporterId: string, decision: TransporterDecision) {
  if (!transporterId || !["approve", "reject", "suspend", "reactivate"].includes(decision)) {
    return { success: false, message: "Invalid Transporter review details." };
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Authentication required." };

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_hkloadx_admin");
  if (adminError || isAdmin !== true) return { success: false, message: "Admin access required." };

  const { data: transporter, error: transporterError } = await supabase
    .from("transporters")
    .select("id, verification_status, account_status")
    .eq("id", transporterId)
    .maybeSingle();
  if (transporterError || !transporter) return { success: false, message: "Transporter account not found." };

  if (decision === "suspend" || decision === "reject") {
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
        message: "This Transporter still has active or queued orders. Reassign or close those orders before changing this account status.",
      };
    }
  }

  let nextStatus: { verification_status: string; account_status: string };
  if (decision === "approve") {
    if (transporter.verification_status !== "pending" || transporter.account_status !== "pending") {
      return { success: false, message: "Only a pending Transporter registration can be approved. Rejected accounts cannot be reactivated." };
    }
    nextStatus = { verification_status: "approved", account_status: "active" };
  } else if (decision === "reject") {
    if (transporter.verification_status === "rejected") return { success: false, message: "Transporter is already rejected." };
    nextStatus = { verification_status: "rejected", account_status: "inactive" };
  } else if (decision === "suspend") {
    if (transporter.verification_status !== "approved" || transporter.account_status !== "active") {
      return { success: false, message: "Only an approved, active Transporter can be suspended." };
    }
    nextStatus = { verification_status: "approved", account_status: "inactive" };
  } else {
    if (transporter.verification_status !== "approved" || transporter.account_status !== "inactive") {
      return { success: false, message: "Only an approved, suspended Transporter can be reactivated." };
    }
    nextStatus = { verification_status: "approved", account_status: "active" };
  }

  const { data: updated, error } = await supabase
    .from("transporters")
    .update(nextStatus)
    .eq("id", transporterId)
    .eq("verification_status", transporter.verification_status)
    .eq("account_status", transporter.account_status)
    .select("id")
    .maybeSingle();

  if (error) return { success: false, message: error.message };
  if (!updated) return { success: false, message: "Transporter status changed in another Admin session. Refresh and review the latest status." };
  revalidatePath("/admin/transporters");
  revalidatePath("/transporter");
  revalidatePath("/admin/loads");
  revalidatePath("/admin");
  revalidatePath("/company");
  revalidatePath("/driver");
  const messages: Record<TransporterDecision, string> = {
    approve: "Transporter approved and activated.",
    reject: "Transporter rejected.",
    suspend: "Transporter suspended. New fleet operations are blocked.",
    reactivate: "Transporter reactivated. Fleet operations can resume subject to all normal checks.",
  };
  return { success: true, message: messages[decision] };
}
