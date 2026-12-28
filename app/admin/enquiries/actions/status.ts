
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../../lib/supabase/server";

const allowedStatuses = [
  "new",
  "contacted",
  "approved",
  "rejected",
] as const;

type EnquiryStatus = (typeof allowedStatuses)[number];

export async function updateEnquiryStatus(
  enquiryId: string,
  status: EnquiryStatus
) {
  if (!enquiryId || !allowedStatuses.includes(status)) {
    return {
      success: false,
      message: "Invalid enquiry ID or status.",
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
    .update({ status })
    .eq("id", enquiryId);

  if (error) {
    return {
      success: false,
      message: "Status update failed: " + error.message,
    };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/enquiries");

  return {
    success: true,
    message: "Enquiry status updated successfully.",
  };
}
