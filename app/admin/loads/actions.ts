"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";

export async function setCompanyRate(
  loadId: string,
  rateValue: number
) {
  const supabase = await createClient();

  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);
  const { data: { user }, error: authError } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;

  if (authError || !user) {
    return { success: false, message: "Please login again." };
  }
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

  const { data, error } = await supabase.rpc("admin_set_initial_rate", {
    p_load_id: loadId,
    p_rate: rateValue,
    p_message: null,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  const result = data as { success?: boolean; message?: string } | null;
  if (result?.success !== true) {
    return { success: false, message: result?.message || "Initial quote could not be saved." };
  }

  revalidatePath("/admin/loads");
  revalidatePath("/admin");
  revalidatePath("/company");

  return { success: true, message: "Initial company quote sent successfully." };
}
export async function assignDriverToLoad(
  loadId: string,
  driverUserId: string,
  vehicleId: string,
  allowVehicleTypeOverride: boolean = false,
  payeeType: "driver" | "transporter" = "driver",
  transporterPayeeId?: string,
  allowCapacityOverride: boolean = false
) {
  const supabase = await createClient();

  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);
  const { data: { user }, error: authError } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;

  if (authError || !user) {
    return { success: false, message: "Please login again." };
  }
  if (adminError || isAdmin !== true) {
    return { success: false, message: "Admin access required." };
  }

  if (!loadId || !driverUserId || !vehicleId || !["driver", "transporter"].includes(payeeType)) {
    return { success: false, message: "Invalid assignment details." };
  }
  if (payeeType === "transporter") {
    if (!transporterPayeeId) return { success: false, message: "Select the transporter payee." };
    const { data: payee } = await supabase.from("transporter_payees").select("id").eq("id", transporterPayeeId).eq("is_active", true).maybeSingle();
    if (!payee) return { success: false, message: "Active transporter payee not found." };
  }

  const { data: load, error: loadError } = await supabase
    .from("loads")
    .select("id, truck_type, weight, final_company_rate, rate_negotiation_status, status, assigned_to, assigned_vehicle_id, payee_type, transporter_payee_id")
    .eq("id", loadId)
    .maybeSingle();

  if (loadError || !load) {
    return { success: false, message: "Transport order not found." };
  }

  if (
    load.assigned_to ||
    load.assigned_vehicle_id ||
    load.status !== "pending"
  ) {
    return { success: false, message: "This order is not available for assignment." };
  }

  if (
    load.rate_negotiation_status !== "agreed" ||
    load.final_company_rate === null ||
    load.final_company_rate <= 0
  ) {
    return {
      success: false,
      message: "The company and HK LOADX must agree on the final rate before driver assignment.",
    };
  }

  const weightText = (load.weight || "").trim().toLowerCase();
  const weightMatch = weightText.match(/^(\d+(?:\.\d+)?)\s*(?:t|ton|tons|tonne|tonnes)?$/);
  const requiredWeight = weightMatch ? Number(weightMatch[1]) : NaN;

  if (
    !Number.isFinite(requiredWeight) ||
    requiredWeight <= 0 ||
    !load.truck_type?.trim()
  ) {
    return {
      success: false,
      message: "Truck type or numeric load weight needs review before assignment.",
    };
  }

  const { data: driver, error: driverError } = await supabase
    .from("drivers")
    .select(`
      id,
      user_id,
      availability,
      verification_status,
      account_status,
      vehicles (
        id,
        vehicle_type,
        capacity_tonnes,
        verification_status
      )
    `)
    .eq("user_id", driverUserId)
    .maybeSingle();

  if (driverError || !driver) {
    return { success: false, message: "Driver not found." };
  }

  if (
    driver.verification_status !== "approved" ||
    driver.account_status !== "active"
  ) {
    return { success: false, message: "Driver must be approved and active. Availability does not block Admin assignment." };
  }

  const vehicles = Array.isArray(driver.vehicles)
    ? driver.vehicles
    : driver.vehicles
      ? [driver.vehicles]
      : [];

  const vehicle = vehicles.find((item) => item.id === vehicleId);

  if (!vehicle || vehicle.verification_status !== "approved") {
    return { success: false, message: "Approved vehicle not found for this driver." };
  }

  if (
    vehicle.vehicle_type.trim().toLowerCase() !==
      load.truck_type.trim().toLowerCase() &&
    allowVehicleTypeOverride !== true
  ) {
    return {
      success: false,
      message: "Vehicle truck type does not match. Use Manual Compatible mode after checking suitability.",
    };
  }

  if (vehicle.capacity_tonnes === null || vehicle.capacity_tonnes <= 0) {
    return { success: false, message: "Vehicle capacity is missing or invalid. Update the approved vehicle details first." };
  }

  if (vehicle.capacity_tonnes < requiredWeight && allowCapacityOverride !== true) {
    return { success: false, message: "Vehicle capacity is below the load weight. Admin must explicitly confirm the capacity mismatch in Manual Compatible mode." };
  }

  const { data: updatedLoad, error: updateError } = await supabase
    .from("loads")
    .update({
      assigned_to: driverUserId,
      assigned_vehicle_id: vehicleId,
      status: "assigned",
      driver_response: "pending",
      driver_response_at: null,
      payee_type: payeeType,
      transporter_payee_id: payeeType === "transporter" ? transporterPayeeId : null,
    })
    .eq("id", loadId)
    .eq("status", "pending")
    .is("assigned_to", null)
    .is("assigned_vehicle_id", null)
    .not("final_company_rate", "is", null)
    .select("id")
    .maybeSingle();

  if (updateError) {
    return { success: false, message: updateError.message };
  }

  if (!updatedLoad) {
    return {
      success: false,
      message: "Assignment was not saved. Please refresh and check the order.",
    };
  }

  revalidatePath("/admin/loads");
  revalidatePath("/admin");
  revalidatePath("/driver");

  return { success: true, message: "Driver assigned successfully. Awaiting driver response." };
}

export async function adminRespondToCompanyOffer(
  loadId: string,
  action: "accept" | "counter" | "reject",
  rate?: number,
  message?: string
) {
  const supabase = await createClient();

  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);
  const { data: { user }, error: authError } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;

  if (authError || !user) {
    return { success: false, message: "Please login again." };
  }
  if (adminError || isAdmin !== true) {
    return { success: false, message: "Admin access required." };
  }

  if (!loadId || !["accept", "counter", "reject"].includes(action)) {
    return { success: false, message: "Invalid negotiation action." };
  }

  if (action === "counter" &&
    (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0)
  ) {
    return { success: false, message: "Enter a valid counter rate." };
  }

  const { data, error } = await supabase.rpc("admin_respond_to_company_offer", {
    p_load_id: loadId,
    p_action: action,
    p_rate: action === "counter" ? rate : null,
    p_message: message?.trim() || null,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  const result = data as { success?: boolean; message?: string } | null;
  if (result?.success !== true) {
    return { success: false, message: result?.message || "Company offer response could not be saved." };
  }

  revalidatePath("/admin/loads");
  revalidatePath("/admin");
  revalidatePath("/company");

  return {
    success: true,
    message:
      action === "accept"
        ? "Company offer accepted. Final rate agreed."
        : action === "counter"
          ? "Counter rate sent to company."
          : "Company offer rejected.",
  };
}


export async function reviewDeliveryProof(loadId: string, action: "verify" | "reject", adminNote: string) {
  const supabase = await createClient();
  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);
  const { data: { user }, error: authError } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;
  if (authError || !user) return { success: false, message: "Please login again." };
  if (adminError || isAdmin !== true) return { success: false, message: "Admin access required." };
  if (!loadId || !["verify", "reject"].includes(action)) return { success: false, message: "Invalid POD review." };
  if (action === "reject" && adminNote.trim().length < 2) return { success: false, message: "Rejection reason is required." };
  const { data, error } = await supabase.rpc("admin_review_delivery_proof", {
    p_load_id: loadId,
    p_action: action,
    p_admin_note: adminNote.trim() || null,
  });
  if (error) return { success: false, message: error.message };
  const result = data as { success?: boolean; message?: string } | null;
  revalidatePath("/admin/loads");
  revalidatePath("/admin");
  revalidatePath("/driver");
  revalidatePath("/company");
  return { success: result?.success === true, message: result?.message || "POD review completed." };
}


export async function reviewLoadInsurance(loadId: string, action: "verify" | "reject", adminNote: string) {
  const supabase = await createClient();
  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);
  const { data: { user }, error: authError } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;
  if (authError || !user) return { success: false, message: "Please login again." };
  if (adminError || isAdmin !== true) return { success: false, message: "Admin access required." };
  if (!loadId || !["verify", "reject"].includes(action)) return { success: false, message: "Invalid insurance review." };
  if (action === "reject" && adminNote.trim().length < 2) return { success: false, message: "Insurance rejection reason is required." };
  const { data, error } = await supabase.rpc("admin_review_load_insurance", {
    p_load_id: loadId,
    p_action: action,
    p_admin_note: adminNote.trim() || null,
  });
  if (error) return { success: false, message: error.message };
  const result = data as { success?: boolean; message?: string } | null;
  revalidatePath("/admin/loads");
  revalidatePath("/admin");
  revalidatePath("/company");
  revalidatePath("/driver");
  return { success: result?.success === true, message: result?.message || "Insurance review completed." };
}
