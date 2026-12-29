"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../lib/supabase/server";

export async function registerTransporterVehicle(formData: FormData) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Please login first." };

  const { data: transporter, error: transporterError } = await supabase
    .from("transporters")
    .select("id, verification_status, account_status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (transporterError || !transporter) return { success: false, message: "Transporter profile not found." };
  if (transporter.verification_status !== "approved" || transporter.account_status !== "active") {
    return { success: false, message: "Admin approval is required before adding fleet vehicles." };
  }

  const vehicleType = String(formData.get("vehicle_type") || "").trim();
  const registrationNumber = String(formData.get("registration_number") || "").trim().toUpperCase();
  const capacityText = String(formData.get("capacity_tonnes") || "").trim();
  const rcFile = formData.get("rc_document");
  const photoFile = formData.get("vehicle_photo");

  if (!vehicleType || !/^[A-Z0-9 -]{5,20}$/.test(registrationNumber)) {
    return { success: false, message: "Enter a valid vehicle type and registration number." };
  }
  if (!(rcFile instanceof File) || !(photoFile instanceof File) || !rcFile.size || !photoFile.size) {
    return { success: false, message: "RC document and vehicle photo are required." };
  }
  const rcTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
  const photoTypes = ["image/jpeg", "image/png", "image/webp"];
  const maxSize = 5 * 1024 * 1024;
  if (!rcTypes.includes(rcFile.type) || !photoTypes.includes(photoFile.type) || rcFile.size > maxSize || photoFile.size > maxSize) {
    return { success: false, message: "RC: JPG, PNG, WEBP or PDF. Vehicle photo: JPG, PNG or WEBP. Maximum 5 MB each." };
  }

  const capacity = capacityText ? Number(capacityText) : null;
  if (capacity !== null && (!Number.isFinite(capacity) || capacity <= 0)) {
    return { success: false, message: "Enter a valid vehicle capacity." };
  }

  const folder = `${user.id}/transporter-vehicles/${crypto.randomUUID()}`;
  const safeName = (name: string) => name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const rcPath = `${folder}/rc-${safeName(rcFile.name)}`;
  const photoPath = `${folder}/photo-${safeName(photoFile.name)}`;

  const { error: rcError } = await supabase.storage.from("hkloadx-private-documents").upload(rcPath, rcFile, { upsert: false });
  if (rcError) return { success: false, message: `RC upload failed: ${rcError.message}` };

  const { error: photoError } = await supabase.storage.from("hkloadx-private-documents").upload(photoPath, photoFile, { upsert: false });
  if (photoError) return { success: false, message: `Vehicle photo upload failed: ${photoError.message}. Please retry; the uploaded RC remains private.` };

  const { error: insertError } = await supabase.from("transporter_vehicles").insert({
    transporter_id: transporter.id,
    vehicle_type: vehicleType,
    registration_number: registrationNumber,
    capacity_tonnes: capacity,
    rc_document_path: rcPath,
    vehicle_photo_path: photoPath,
    verification_status: "pending",
    availability: false,
  });

  if (insertError) {
    return { success: false, message: insertError.code === "23505" ? "This vehicle registration number is already registered." : insertError.message };
  }

  revalidatePath("/transporter");
  return { success: true, message: "Vehicle submitted. Admin verification is pending." };
}


export async function inviteTransporterDriver(formData: FormData) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Please login first." };

  const { data: transporter } = await supabase
    .from("transporters")
    .select("id, verification_status, account_status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!transporter || transporter.verification_status !== "approved" || transporter.account_status !== "active") {
    return { success: false, message: "An approved and active Transporter account is required." };
  }

  const licenceNumber = String(formData.get("licence_number") || "").trim();
  if (!licenceNumber || licenceNumber.length > 40) {
    return { success: false, message: "Enter the Driver's exact licence number." };
  }

  const { data: driver, error: driverError } = await supabase
    .from("drivers")
    .select("id")
    .eq("licence_number", licenceNumber)
    .eq("verification_status", "approved")
    .eq("account_status", "active")
    .maybeSingle();

  if (driverError || !driver) {
    return { success: false, message: "No approved active Driver found with that licence number." };
  }

  const { error: linkError } = await supabase
    .from("transporter_driver_links")
    .insert({ transporter_id: transporter.id, driver_id: driver.id, link_status: "pending" });

  if (linkError) {
    return { success: false, message: linkError.code === "23505" ? "This Driver is already linked or has a pending invitation." : "Unable to send Driver invitation." };
  }

  revalidatePath("/transporter");
  return { success: true, message: "Invitation sent. The Driver must accept it before the link becomes active." };
}

export async function respondToTransporterInvitation(linkId: string, decision: "approve" | "reject") {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Please login first." };

  const { data: driver } = await supabase
    .from("drivers")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!driver) return { success: false, message: "Driver profile not found." };

  const { error } = await supabase
    .from("transporter_driver_links")
    .update({ link_status: decision === "approve" ? "approved" : "rejected", updated_at: new Date().toISOString() })
    .eq("id", linkId)
    .eq("driver_id", driver.id)
    .eq("link_status", "pending");

  if (error) return { success: false, message: "Unable to update invitation." };
  revalidatePath("/driver");
  revalidatePath("/transporter");
  return { success: true, message: decision === "approve" ? "Transporter link accepted." : "Invitation declined." };
}
