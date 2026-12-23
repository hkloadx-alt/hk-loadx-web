"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "../../lib/supabase/server";

export async function createTransportOrder(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, message: "Please login again." };
  }

  const { data: company, error: companyError } = await supabase
    .from("companies")
    .select("id, verification_status, account_status")
    .eq("user_id", user.id)
    .single();

  if (
    companyError ||
    !company ||
    company.verification_status !== "approved" ||
    company.account_status !== "active"
  ) {
    return { success: false, message: "Company is not approved or active." };
  }

  const pickupCity = String(formData.get("pickup_city") || "").trim();
  const dropCity = String(formData.get("drop_city") || "").trim();
  const materialType = String(formData.get("material_type") || "").trim();
  const truckType = String(formData.get("truck_type") || "").trim();
  const weight = String(formData.get("weight") || "").trim();
  const pickupDate = String(formData.get("pickup_date") || "").trim();

  if (!pickupCity || !dropCity) {
    return { success: false, message: "Pickup and destination are required." };
  }

  const { error } = await supabase.from("loads").insert({
    created_by: user.id,
    company_id: company.id,
    pickup_city: pickupCity,
    drop_city: dropCity,
    material_type: materialType || null,
    truck_type: truckType || null,
    weight: weight || null,
    pickup_date: pickupDate || null,
    status: "pending",
    company_rate: null,
    assigned_to: null,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/company");
  return { success: true, message: "Transport order submitted successfully." };
}

export async function companyRespondToRate(
  loadId: string,
  action: "accept" | "offer" | "reject",
  offerRate?: number,
  message?: string
) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, message: "Please login again." };
  }

  if (!loadId || !["accept", "offer", "reject"].includes(action)) {
    return { success: false, message: "Invalid negotiation request." };
  }

  if (
    action === "offer" &&
    (typeof offerRate !== "number" ||
      !Number.isFinite(offerRate) ||
      offerRate <= 0)
  ) {
    return { success: false, message: "Enter a valid offer rate." };
  }

  const { error } = await supabase.rpc("company_respond_to_rate", {
    p_load_id: loadId,
    p_action: action,
    p_offer_rate: action === "offer" ? offerRate : null,
    p_message: message?.trim() || null,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/company");
  revalidatePath("/admin/loads");
  revalidatePath("/admin");

  return {
    success: true,
    message:
      action === "accept"
        ? "HK LOADX rate accepted. Final rate agreed."
        : action === "offer"
          ? "Your counter offer has been sent to HK LOADX."
          : "Rate offer rejected.",
  };
}