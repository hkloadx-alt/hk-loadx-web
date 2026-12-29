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

  const fullName = String(formData.get("full_name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const phone = String(formData.get("phone") || "").replace(/\\D/g, "");
  const licenceNumber = String(formData.get("licence_number") || "").trim().toUpperCase();

  if (fullName.length < 2 || fullName.length > 100) {
    return { success: false, message: "Enter the Driver's full name." };
  }
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
    return { success: false, message: "Enter a valid Driver email address." };
  }
  if (!/^[0-9]{10}$/.test(phone)) {
    return { success: false, message: "Enter a valid 10-digit mobile number." };
  }
  if (!licenceNumber || licenceNumber.length > 40) {
    return { success: false, message: "Enter a valid Driving Licence number." };
  }

  const inviteToken = crypto.randomUUID();
  const { error: inviteError } = await supabase
    .from("transporter_driver_invites")
    .insert({
      transporter_id: transporter.id,
      full_name: fullName,
      email,
      phone,
      licence_number: licenceNumber,
      invite_token: inviteToken,
      invite_status: "pending",
    });

  if (inviteError) {
    return {
      success: false,
      message: inviteError.code === "23505"
        ? "A pending invitation already exists for this email. Use that invitation or wait until it expires."
        : "Unable to create Driver invitation. Please try again.",
    };
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.hkloadx.com";
  const inviteUrl = `${baseUrl.replace(/\\/$/, "")}/register/transporter-driver?token=${encodeURIComponent(inviteToken)}`;
  revalidatePath("/transporter");
  return { success: true, message: "New Driver invitation created. Share the secure registration link with the Driver.", inviteUrl };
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


export async function assignTransporterFleetDriver(formData: FormData) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Please login first." };
  const vehicleId = String(formData.get("vehicle_id") || "").trim();
  const driverId = String(formData.get("driver_id") || "").trim();
  if (!vehicleId || !driverId) return { success: false, message: "Select both an approved vehicle and an accepted Driver." };
  const { data, error } = await supabase.rpc("assign_transporter_vehicle_driver", { p_vehicle_id: vehicleId, p_driver_id: driverId });
  if (error || data !== true) return { success: false, message: "Assignment was not completed. Confirm that the vehicle and Driver are approved and the Driver has accepted your invitation." };
  revalidatePath("/transporter");
  revalidatePath("/driver");
  return { success: true, message: "Driver assigned to fleet vehicle. Vehicle availability remains disabled until dispatch integration is ready." };
}


export async function assignTransporterLoadToFleet(loadId: string, vehicleId: string, driverId: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Please login first." };
  if (!loadId || !vehicleId || !driverId) return { success: false, message: "Select an order, vehicle, and linked Driver." };

  const { error } = await supabase.rpc("transporter_assign_load_to_driver", {
    p_load_id: loadId,
    p_transporter_vehicle_id: vehicleId,
    p_driver_id: driverId,
  });
  if (error) return { success: false, message: error.message };

  revalidatePath("/transporter");
  revalidatePath("/driver");
  revalidatePath("/admin/loads");
  revalidatePath("/admin");
  revalidatePath("/company");
  return { success: true, message: "Fleet vehicle and its linked Driver assigned. The Driver can now accept or reject the order." };
}
