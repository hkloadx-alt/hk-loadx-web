
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../../lib/supabase/server";

type AccountStatus = "active" | "inactive";

export async function updateCompanyAccountStatus(
  companyId: string,
  status: AccountStatus
) {
  if (!companyId || !["active", "inactive"].includes(status)) {
    return { success: false, message: "Invalid company or status." };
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

  const { error } = await supabase
    .from("companies")
    .update({ account_status: status })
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
