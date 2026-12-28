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

export async function resubmitLoadInsurance(loadId: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Please login again." };

  const { data: company, error: companyError } = await supabase
    .from("companies")
    .select("id, verification_status, account_status")
    .eq("user_id", user.id)
    .single();
  if (companyError || !company || company.verification_status !== "approved" || company.account_status !== "active") {
    return { success: false, message: "Approved active company account required." };
  }

  const insurerName = String(formData.get("insurer_name") || "").trim();
  const policyNumber = String(formData.get("policy_number") || "").trim();
  const invoiceValue = Number(formData.get("invoice_value"));
  const insuredValue = Number(formData.get("insured_value"));
  const policyStartDate = String(formData.get("policy_start_date") || "");
  const policyExpiryDate = String(formData.get("policy_expiry_date") || "");
  const theftCover = formData.get("theft_cover") === "yes";
  const file = formData.get("policy_document");

  if (!loadId || insurerName.length < 2 || policyNumber.length < 2 ||
      !Number.isFinite(invoiceValue) || invoiceValue <= 0 ||
      !Number.isFinite(insuredValue) || insuredValue <= 0 || invoiceValue !== insuredValue ||
      !/^\\d{4}-\\d{2}-\\d{2}$/.test(policyStartDate) ||
      !/^\\d{4}-\\d{2}-\\d{2}$/.test(policyExpiryDate) ||
      policyExpiryDate < policyStartDate || !(file instanceof File) || file.size <= 0) {
    return { success: false, message: "Please enter valid policy details. Invoice and insured values must match." };
  }

  const allowedTypes: Record<string, string> = {
    "application/pdf": "pdf",
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  const extension = allowedTypes[file.type];
  if (!extension || file.size > 10 * 1024 * 1024) {
    return { success: false, message: "Upload PDF, JPG, PNG or WEBP file up to 10 MB." };
  }

  const path = `${user.id}/insurance/${loadId}-${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from("hkloadx-private-documents")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return { success: false, message: uploadError.message };

  const { data, error } = await supabase.rpc("company_resubmit_load_insurance", {
    p_load_id: loadId,
    p_insurer_name: insurerName,
    p_policy_number: policyNumber,
    p_invoice_value: invoiceValue,
    p_insured_value: insuredValue,
    p_policy_start_date: policyStartDate,
    p_policy_expiry_date: policyExpiryDate,
    p_theft_cover: theftCover,
    p_policy_document_path: path,
  });
  if (error) {
    await supabase.storage.from("hkloadx-private-documents").remove([path]);
    return { success: false, message: error.message };
  }

  const result = data as { success?: boolean; message?: string } | null;
  revalidatePath("/company");
  revalidatePath("/admin/loads");
  return { success: result?.success === true, message: result?.message || "Insurance resubmitted for Admin verification." };
}
