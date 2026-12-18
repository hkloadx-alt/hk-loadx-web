"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../../lib/supabase/server";

type VehicleStatus = "approved" | "rejected";

export async function updateVehicleStatus(
  vehicleId: string,
  status: VehicleStatus
) {
  if (!vehicleId || !["approved", "rejected"].includes(status)) {
    return { success: false, message: "Invalid vehicle or status." };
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

  const { data, error } = await supabase
    .from("vehicles")
    .update({ verification_status: status })
    .eq("id", vehicleId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { success: false, message: error.message };
  }

  if (!data) {
    return { success: false, message: "Vehicle not found." };
  }

  revalidatePath("/admin/drivers");

  return {
    success: true,
    message: `Vehicle ${status} successfully.`,
  };
}