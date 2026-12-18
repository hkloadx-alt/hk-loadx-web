
export const instant = false;

import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import LoadFilters from "./LoadFilters";

export default async function LoadsPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_hkloadx_admin");

  if (adminError || isAdmin !== true) {
    redirect("/login");
  }

  const { data: loads, error: loadsError } = await supabase
    .from("loads")
    .select(`
      id,
      created_by,
      company_id,
      pickup_city,
      drop_city,
      material_type,
      truck_type,
      weight,
      pickup_date,
      company_rate,
      status,
      assigned_to,
      created_at,
      companies (
        company_name,
        phone
      )
    `)
    .order("created_at", { ascending: false });

  const total = loads?.length || 0;
  const pending =
    loads?.filter((load) => load.status === "pending").length || 0;
  const rated =
    loads?.filter((load) => load.company_rate !== null).length || 0;
  const assigned =
    loads?.filter((load) => load.assigned_to !== null).length || 0;

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-2 text-3xl font-bold text-yellow-400">
          Transport Order Management
        </h1>

        <p className="mb-8 text-slate-400">
          Review company orders, set company rates and assign verified drivers.
        </p>

        {loadsError ? (
          <div className="rounded-lg border border-red-500 bg-red-950 p-4 text-red-300">
            Loads load failed: {loadsError.message}
          </div>
        ) : (
          <>
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Total Orders", value: total },
                { label: "Pending Orders", value: pending },
                { label: "Rate Set", value: rated },
                { label: "Driver Assigned", value: assigned },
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

            <LoadFilters loads={loads || []} />
          </>
        )}
      </div>
    </main>
  );
}
