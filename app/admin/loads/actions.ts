"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";

export async function setCompanyRate(
  loadId: string,
  rateValue: number
) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, message: "Please login again." };
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_hkloadx_admin");

  if (adminError || isAdmin !== true) {
    return { success: false, message: "Admin access required." };
  }

  if (
    !loadId ||
    typeof rateValue !== "number" ||
    !Number.isFinite(rateValue) ||
    rateValue <= 0
  ) {
    return { success: false, message: "Enter a valid rate greater than zero." };
  }

  const { data: load, error: loadError } = await supabase
    .from("loads")
    .select("id, assigned_to")
    .eq("id", loadId)
    .maybeSingle();

  if (loadError || !load) {
    return { success: false, message: "Transport order not found." };
  }

  if (load.assigned_to) {
    return {
      success: false,
      message: "Rate cannot be changed after driver assignment.",
    };
  }

  const { data: updatedLoad, error: updateError } = await supabase
    .from("loads")
    .update({ company_rate: rateValue })
    .eq("id", loadId)
    .is("assigned_to", null)
    .select("id")
    .maybeSingle();

  if (updateError) {
    return { success: false, message: updateError.message };
  }

  if (!updatedLoad) {
    return {
      success: false,
      message: "Rate was not saved. The order may have been assigned to a driver.",
    };
  }

  revalidatePath("/admin/loads");
  revalidatePath("/admin");

  return { success: true, message: "Company rate saved successfully." };
}
