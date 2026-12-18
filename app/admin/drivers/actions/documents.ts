
"use server";

import { createClient } from "../../../../lib/supabase/server";

export async function getVehicleDocumentUrl(
  vehicleId: string,
  documentType: "rc" | "photo"
) {
  if (!vehicleId || !["rc", "photo"].includes(documentType)) {
    return { success: false, message: "Invalid document request." };
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, message: "Please login first." };
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_hkloadx_admin");

  if (adminError || isAdmin !== true) {
    return { success: false, message: "Admin access required." };
  }

  const { data: vehicle, error: vehicleError } = await supabase
    .from("vehicles")
    .select("rc_document_path, vehicle_photo_path")
    .eq("id", vehicleId)
    .maybeSingle();

  if (vehicleError || !vehicle) {
    return { success: false, message: "Vehicle not found." };
  }

  const filePath =
    documentType === "rc"
      ? vehicle.rc_document_path
      : vehicle.vehicle_photo_path;

  if (!filePath) {
    return { success: false, message: "Document not available." };
  }

  const { data, error } = await supabase.storage
    .from("hkloadx-private-documents")
    .createSignedUrl(filePath, 300);

  if (error || !data?.signedUrl) {
    return {
      success: false,
      message: "Unable to access document. Please try again.",
    };
  }

  return { success: true, url: data.signedUrl };
}
