
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";

export async function registerVehicle(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, message: "Please login first." };
  }

  const vehicleType = String(formData.get("vehicle_type") || "").trim();
  const registrationNumber = String(
    formData.get("registration_number") || ""
  )
    .trim()
    .toUpperCase();
  const capacityValue = String(
    formData.get("capacity_tonnes") || ""
  ).trim();

  const rcFile = formData.get("rc_document") as File;
  const vehicleFile = formData.get("vehicle_photo") as File;

  if (!vehicleType || !registrationNumber) {
    return {
      success: false,
      message: "Vehicle type and registration number are required.",
    };
  }

  if (!rcFile || rcFile.size === 0 || !vehicleFile || vehicleFile.size === 0) {
    return {
      success: false,
      message: "RC Book and vehicle photo are required.",
    };
  }

  const rcAllowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
  const photoAllowedTypes = ["image/jpeg", "image/png", "image/webp"];
  const maxSize = 5 * 1024 * 1024;

  if (
    !rcAllowedTypes.includes(rcFile.type) ||
    !photoAllowedTypes.includes(vehicleFile.type) ||
    rcFile.size > maxSize ||
    vehicleFile.size > maxSize
  ) {
    return {
      success: false,
      message: "Upload JPG, PNG, WEBP or PDF files up to 5 MB each.",
    };
  }

  const { data: driver, error: driverError } = await supabase
    .from("drivers")
    .select("id, transporter_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (driverError || !driver) {
    return {
      success: false,
      message: "Driver registration record not found.",
    };
  }

  if (driver.transporter_id) {
    return {
      success: false,
      message: "This is a Transporter fleet Driver account. Your Transporter must assign a vehicle from its approved fleet.",
    };
  }

  const folder = `${user.id}/vehicles/${crypto.randomUUID()}`;

  const rcPath = `${folder}/rc-${rcFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const photoPath = `${folder}/photo-${vehicleFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

  const { error: rcUploadError } = await supabase.storage
    .from("hkloadx-private-documents")
    .upload(rcPath, rcFile, { upsert: false });

  if (rcUploadError) {
    return { success: false, message: `RC upload failed: ${rcUploadError.message}` };
  }

  const { error: photoUploadError } = await supabase.storage
    .from("hkloadx-private-documents")
    .upload(photoPath, vehicleFile, { upsert: false });

  if (photoUploadError) {
    await supabase.storage
      .from("hkloadx-private-documents")
      .remove([rcPath]);

    return {
      success: false,
      message: `Vehicle photo upload failed: ${photoUploadError.message}`,
    };
  }

  const capacity = capacityValue ? Number(capacityValue) : null;

  if (
    capacity !== null &&
    (!Number.isFinite(capacity) || capacity <= 0)
  ) {
    await supabase.storage
      .from("hkloadx-private-documents")
      .remove([rcPath, photoPath]);

    return {
      success: false,
      message: "Enter a valid vehicle capacity.",
    };
  }

  const { error: insertError } = await supabase.from("vehicles").insert({
    driver_id: driver.id,
    vehicle_type: vehicleType,
    registration_number: registrationNumber,
    capacity_tonnes: capacity,
    rc_document_path: rcPath,
    vehicle_photo_path: photoPath,
    verification_status: "pending",
  });

  if (insertError) {
    await supabase.storage
      .from("hkloadx-private-documents")
      .remove([rcPath, photoPath]);

    if (insertError.code === "23505") {
      return {
        success: false,
        message: "This vehicle registration number is already registered.",
      };
    }

    return { success: false, message: insertError.message };
  }

  revalidatePath("/driver");

  return {
    success: true,
    message: "Vehicle registered successfully. Admin verification is pending.",
  };
}
