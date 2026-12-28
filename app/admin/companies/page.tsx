export const instant = false;

import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import CompanyFilters from "./CompanyFilters";

export default async function CompaniesPage() {
  const supabase = await createClient();

  // These checks are independent, so run them together instead of waiting
  // for the auth request before starting the admin-role check.
  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);

  const {
    data: { user },
    error: authError,
  } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;

  if (authError || !user || adminError || isAdmin !== true) {
    redirect("/login");
  }

  const { data: companies, error: companiesError } = await supabase
    .from("companies")
    .select(
      "id, company_name, email, phone, gstin, address, verification_status, account_status, created_at"
    )
    .order("created_at", { ascending: false });

  const total = companies?.length || 0;
  const pending =
    companies?.filter((c) => c.verification_status === "pending").length || 0;
  const approved =
    companies?.filter((c) => c.verification_status === "approved").length || 0;
  const rejected =
    companies?.filter((c) => c.verification_status === "rejected").length || 0;

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-2 text-3xl font-bold text-yellow-400">
          Registered Companies
        </h1>

        <p className="mb-8 text-slate-400">
          View and manage companies registered with HK LOADX.
        </p>

        {companiesError ? (
          <div className="rounded-lg border border-red-500 bg-red-950 p-4 text-red-300">
            Companies load failed: {companiesError.message}
          </div>
        ) : (
          <>
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Total Companies", value: total },
                { label: "Pending", value: pending },
                { label: "Approved", value: approved },
                { label: "Rejected", value: rejected },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-700 bg-slate-900 p-5"
                >
                  <p className="text-sm text-slate-400">{item.label}</p>
                  <p className="mt-2 text-3xl font-bold text-yellow-400">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            <CompanyFilters companies={companies || []} />
          </>
        )}
      </div>
    </main>
  );
}
