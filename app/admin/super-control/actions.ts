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
  ];
  if (!allowed.includes(actionKey)) {
    redirect("/admin/super-control?error=invalid");
  }

  const { error } = await supabase.rpc("admin_record_super_control_event", {
    p_load_id: loadId,
    p_action_key: actionKey,
    p_reason: reason,
  });

  if (error) {
    redirect("/admin/super-control?error=save");
  }

  revalidatePath("/admin/super-control");
  redirect("/admin/super-control?saved=1");
}
