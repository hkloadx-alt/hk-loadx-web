
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../../lib/supabase/server";

type AccountStatus = "active" | "inactive";

export async function updateDriverAccountStatus(
  driverId: string,
  status: AccountStatus
) {
  if (!driverId || !["active", "inactive"].includes(status)) {
    return { success: false, message: "Invalid driver or status." };
  }

  const supabase = await createClient();

  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);
  const {
    data: { user },
    error: authError,
  } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;

  if (adminError || isAdmin !== true) {
    return { success: false, message: "Admin access required." };
  }

  const { error } = await supabase
    .from("drivers")
    .update({ account_status: status })
    .eq("id", driverId);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/admin/drivers");

  return {
    success: true,
    message: `Driver account ${status} successfully.`,
  };
}
