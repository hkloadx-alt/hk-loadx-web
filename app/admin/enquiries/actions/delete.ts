
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../../lib/supabase/server";

export async function deleteEnquiry(enquiryId: string) {
  if (!enquiryId) {
    return {
      success: false,
      message: "Invalid enquiry ID.",
    };
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      message: "Please login first.",
    };
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_hkloadx_admin");

  if (adminError || isAdmin !== true) {
    return {
      success: false,
      message: "Admin access denied.",
    };
  }

  const { error } = await supabase
    .from("enquiries")
    .delete()
    .eq("id", enquiryId);

  if (error) {
    return {
      success: false,
      message: "Delete failed: " + error.message,
    };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/enquiries");

  return {
    success: true,
    message: "Enquiry deleted successfully.",
  };
}
