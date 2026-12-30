"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";

export async function reviewTransporterVehicle(vehicleId: string, decision: "approve" | "reject") {
  if (!vehicleId || (decision !== "approve" && decision !== "reject")) {
    return { success: false, message: "Invalid fleet vehicle review details." };
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Authentication required." };

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_hkloadx_admin");
  if (adminError || isAdmin !== true) return { success: false, message: "Admin access required." };

  const { error } = await supabase
    .from("transporter_vehicles")
    .update({
      verification_status: decision === "approve" ? "approved" : "rejected",
      availability: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", vehicleId);

  if (error) return { success: false, message: "Unable to update vehicle verification." };
  revalidatePath("/admin/transporters");
  revalidatePath("/transporter");
  return { success: true, message: decision === "approve" ? "Vehicle approved. Availability remains off until fleet assignment is configured." : "Vehicle rejected." };
}
