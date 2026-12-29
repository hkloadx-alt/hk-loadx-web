"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";

type DriverLoadAction = "accept" | "reject" | "start";
export type TripLocationInput = {
  latitude: number;
  longitude: number;
  accuracy_m: number;
  heading_deg: number | null;
  speed_mps: number | null;
};

function validLocation(location: TripLocationInput) {
  return Number.isFinite(location.latitude)
    && location.latitude >= -90 && location.latitude <= 90
    && Number.isFinite(location.longitude)
    && location.longitude >= -180 && location.longitude <= 180
    && Number.isFinite(location.accuracy_m)
    && location.accuracy_m >= 0 && location.accuracy_m <= 10000
    && (location.heading_deg === null || (Number.isFinite(location.heading_deg) && location.heading_deg >= 0 && location.heading_deg <= 360))
    && (location.speed_mps === null || (Number.isFinite(location.speed_mps) && location.speed_mps >= 0 && location.speed_mps <= 100));
}

export async function updateAssignedLoad(
  loadId: string,
  action: DriverLoadAction,
  location?: TripLocationInput
) {
  if (!loadId || !["accept", "reject", "start"].includes(action)) {
    return { success: false, message: "Invalid load or action." };
  }
  if (action === "start" && (!location || !validLocation(location))) {
    return { success: false, message: "A valid GPS location is required to start the trip." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, message: "Please login again." };
  }

  const { data, error } = action === "start"
    ? await supabase.rpc("driver_start_trip_with_location", {
        p_load_id: loadId,
        p_latitude: location!.latitude,
        p_longitude: location!.longitude,
        p_accuracy_m: location!.accuracy_m,
        p_heading_deg: location!.heading_deg,
        p_speed_mps: location!.speed_mps,
      })
    : await supabase.rpc("driver_update_load_status", {
        p_load_id: loadId,
        p_action: action,
      });

  if (error) {
    return { success: false, message: error.message };
  }

  const result = data as { success?: boolean; message?: string } | null;
  if (result?.success !== true) {
    return {
      success: false,
      message: result?.message || "Load status could not be updated. Please refresh and try again.",
    };
  }

  revalidatePath("/driver");
  revalidatePath("/admin/loads");
  revalidatePath("/admin");
  revalidatePath("/company");

  return {
    success: true,
    message:
      action === "accept" ? "Load accepted successfully."
      : action === "reject" ? "Load rejected. Admin can reassign it."
      : "Trip started. GPS location sharing is active for this load.",
    data,
  };
}

export async function updateTripLocation(loadId: string, location: TripLocationInput) {
  if (!loadId || !validLocation(location)) {
    return { success: false, message: "Invalid GPS location." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, message: "Please login again." };
  }

  const { data, error } = await supabase.rpc("driver_update_trip_location", {
    p_load_id: loadId,
    p_latitude: location.latitude,
    p_longitude: location.longitude,
    p_accuracy_m: location.accuracy_m,
    p_heading_deg: location.heading_deg,
    p_speed_mps: location.speed_mps,
  });

  if (error) return { success: false, message: error.message };
  const result = data as { success?: boolean; message?: string } | null;
  if (result?.success !== true) {
    return { success: false, message: result?.message || "Trip location was not saved." };
  }

  // Admin and Company screens receive location changes through Supabase Realtime.
  // Avoid invalidating server-rendered pages on every GPS heartbeat.
  return { success: true, message: "Location updated." };
}
