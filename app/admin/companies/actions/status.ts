
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../../lib/supabase/server";

type CompanyStatus = "approved" | "rejected";

export async function updateCompanyStatus(
  companyId: string,
  status: CompanyStatus
) {
  if (!companyId || !["approved", "rejected"].includes(status)) {
    return { success: false, message: "Invalid company or status." };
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
    return { success: false, message: "Admin access required." };
  }

  const accountStatus =
    status === "approved" ? "active" : "inactive";

  const { error } = await supabase
    .from("companies")
    .update({
      verification_status: status,
      account_status: accountStatus,
    })
    .eq("id", companyId);

  if (error) {
    return { success: false, message: error.message };
  }

  revalidatePath("/admin/companies");

  return {
    success: true,
    message: `Company ${status} successfully.`,
  };
}
