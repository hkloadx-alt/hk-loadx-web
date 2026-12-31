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
  if (photoError) {
    await supabase.storage.from("hkloadx-private-documents").remove([rcPath]);
    return { success: false, message: `Vehicle photo upload failed: ${photoError.message}. The incomplete RC upload was cleaned up; please retry.` };
  }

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
    await supabase.storage.from("hkloadx-private-documents").remove([rcPath, photoPath]);
    return { success: false, message: insertError.code === "23505" ? "This vehicle registration number is already registered. Uploaded documents were cleaned up." : "Vehicle record could not be saved. Uploaded documents were cleaned up; please retry." };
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
  const phone = String(formData.get("phone") || "").replace(/\D/g, "");
  const licenceNumber = String(formData.get("licence_number") || "").trim().toUpperCase();

  if (fullName.length < 2 || fullName.length > 100) {
    return { success: false, message: "Enter the Driver's full name." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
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
        ? "An active invitation already exists for this email. Use its link, or wait until it expires before creating another."
        : "Unable to create Driver invitation. Please try again.",
    };
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.hkloadx.com";
  const inviteUrl = `${baseUrl.replace(/\/$/, "")}/register/transporter-driver?token=${encodeURIComponent(inviteToken)}`;
  revalidatePath("/transporter");
  return { success: true, message: "New Driver invitation created. Share the secure registration link with the Driver.", inviteUrl };
}

export async function resendExpiredTransporterDriverInvite(inviteId: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Please login first." };

  const { data: transporter, error: transporterError } = await supabase
    .from("transporters")
    .select("id, verification_status, account_status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (transporterError || !transporter || transporter.verification_status !== "approved" || transporter.account_status !== "active") {
    return { success: false, message: "An approved and active Transporter account is required." };
  }

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(inviteId)) {
    return { success: false, message: "Invalid invitation record." };
  }

  const { data: oldInvite, error: inviteReadError } = await supabase
    .from("transporter_driver_invites")
    .select("full_name, email, phone, licence_number, invite_status, expires_at, pending_user_id")
    .eq("id", inviteId)
    .eq("transporter_id", transporter.id)
    .maybeSingle();

  if (inviteReadError || !oldInvite) return { success: false, message: "Invitation record not found." };
  if (oldInvite.pending_user_id) return { success: false, message: "This Driver has started email verification. Do not create another account; ask the Driver to finish verification or contact Admin for recovery." };
  if (oldInvite.invite_status !== "pending" || new Date(oldInvite.expires_at).getTime() > Date.now()) {
    return { success: false, message: "Only an expired, unused invitation can be reissued." };
  }

  const inviteToken = crypto.randomUUID();
  const { error: insertError } = await supabase
    .from("transporter_driver_invites")
    .insert({
      transporter_id: transporter.id,
      full_name: oldInvite.full_name,
      email: oldInvite.email,
      phone: oldInvite.phone,
      licence_number: oldInvite.licence_number,
      invite_token: inviteToken,
      invite_status: "pending",
    });

  if (insertError) {
    return {
      success: false,
      message: insertError.code === "23505"
        ? "A newer active invitation already exists for this email. Refresh the dashboard."
        : "A fresh invitation could not be created. Please refresh and retry.",
    };
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.hkloadx.com";
  const inviteUrl = `${baseUrl.replace(/\/$/, "")}/register/transporter-driver?token=${encodeURIComponent(inviteToken)}`;
  revalidatePath("/transporter");
  return { success: true, message: "A fresh 7-day invitation was created. Share this new secure link with the Driver.", inviteUrl };
}

export async function assignTransporterFleetDriver(formData: FormData) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Please login first." };
  const vehicleId = String(formData.get("vehicle_id") || "").trim();
  const driverId = String(formData.get("driver_id") || "").trim();
  if (!vehicleId || !driverId) return { success: false, message: "Select both an approved vehicle and an approved Driver registered under your Transporter account." };
  const { data, error } = await supabase.rpc("assign_transporter_vehicle_driver", { p_vehicle_id: vehicleId, p_driver_id: driverId });
  if (error || data !== true) return { success: false, message: "Assignment was not completed. Confirm that the vehicle and your Transporter-owned Driver are approved and active." };
  revalidatePath("/transporter");
  revalidatePath("/driver");
  return { success: true, message: "Driver assigned to your approved fleet vehicle. The vehicle is now available for eligible orders." };
}

export async function assignTransporterLoadToFleet(loadId: string, vehicleId: string, driverId: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Please login first." };
  if (!loadId || !vehicleId || !driverId) return { success: false, message: "Select an order, your fleet vehicle, and your own Driver." };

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
  return { success: true, message: "Your fleet vehicle and Driver are assigned. The Driver can now accept or reject the order." };
}
