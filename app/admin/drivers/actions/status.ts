
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../../lib/supabase/server";

type DriverStatus = "approved" | "rejected";

export async function updateDriverStatus(
  driverId: string,
  status: DriverStatus
) {
  if (!driverId || !["approved", "rejected"].includes(status)) {
    return { success: false, message: "Invalid driver or status." };
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, message: "Please login first." };
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_hkloadx_admin");

  if (adminError || isAdmin !== true) {
    return { success: false, message: "Admin access required." };
  }

  const { error } = await supabase
    .from("drivers")
    .update({ verification_status: status })
    .eq("id", driverId);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/admin/drivers");

  return {
    success: true,
    message: `Driver ${status} successfully.`,
  };
}
