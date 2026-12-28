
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

  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);
  const {
    data: { user },
    error: authError,
  } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;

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
