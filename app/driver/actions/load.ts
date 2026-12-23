"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";

type DriverLoadAction = "accept" | "reject" | "start" | "deliver";

export async function updateAssignedLoad(
  loadId: string,
  action: DriverLoadAction
) {
  if (!loadId || !["accept", "reject", "start", "deliver"].includes(action)) {
    return { success: false, message: "Invalid load or action." };
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, message: "Please login again." };
  }

  const { data, error } = await supabase.rpc("driver_update_load_status", {
    p_load_id: loadId,
    p_action: action,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/driver");
  revalidatePath("/admin/loads");
  revalidatePath("/admin");

  return {
    success: true,
    message:
      action === "accept" ? "Load accepted successfully."
      : action === "reject" ? "Load rejected. Admin can reassign it."
      : action === "start" ? "Trip started successfully."
      : "Delivery marked successfully.",
    data,
  };
}
