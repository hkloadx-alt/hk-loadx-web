"use server";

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

  return { success: true, message: "Transport order submitted successfully." };
}