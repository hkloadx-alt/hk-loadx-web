"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";

export async function recordSuperControlEvent(formData: FormData) {
  const supabase = await createClient();
  const [{ data: { user }, error: authError }, { data: isAdmin, error: adminError }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);

  if (authError || !user || adminError || isAdmin !== true) {
    redirect("/login");
  }

  const loadId = String(formData.get("load_id") || "");
  const actionKey = String(formData.get("action_key") || "");
  const reason = String(formData.get("reason") || "").trim();

  if (!loadId || reason.length < 5 || reason.length > 2000) {
    redirect("/admin/super-control?error=invalid");
  }

  const allowed = [
    "order_review_opened",
    "operational_exception_reviewed",
    "manual_workflow_action_requested",
    "workflow_status_overridden",
  ];
  if (!allowed.includes(actionKey)) {
    redirect("/admin/super-control?error=invalid");
  }

  if (actionKey === "workflow_status_overridden") {
    const newStatus = String(formData.get("new_status") || "");
    const allowedStatuses = ["assigned", "accepted", "picked_up", "in_transit", "delivered", "cancelled"];
    if (!allowedStatuses.includes(newStatus)) {
      redirect("/admin/super-control?error=invalid");
    }
    const { data, error } = await supabase.rpc("admin_super_control_transition_load", {
      p_load_id: loadId,
      p_new_status: newStatus,
      p_reason: reason,
    });
    if (error || (data as { success?: boolean } | null)?.success !== true) {
      redirect("/admin/super-control?error=override");
    }
  } else {
    const { error } = await supabase.rpc("admin_record_super_control_event", {
      p_load_id: loadId,
      p_action_key: actionKey,
      p_reason: reason,
    });
    if (error) redirect("/admin/super-control?error=save");
  }

  revalidatePath("/admin/super-control");
  redirect("/admin/super-control?saved=1");
}
