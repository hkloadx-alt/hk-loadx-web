export const instant = false;

import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import DriverFilters from "./DriverFilters";

export default async function DriversPage() {
  const supabase = await createClient();

  // Authentication and the independent admin-role check can run together.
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

  const { data: drivers, error: driversError } = await supabase
    .from("drivers")
    .select(`
      id,
      user_id,
      licence_number,
      availability,
      verification_status,
      account_status,
      created_at,
      profiles:profiles!drivers_user_id_fkey (
        full_name,
        phone
      ),
      vehicles (
        id,
        vehicle_type,
        registration_number,
        capacity_tonnes,
        rc_document_path,
        vehicle_photo_path,
        verification_status
      )
    `)
    .order("created_at", { ascending: false });

  // Reuse the profile data already returned by the drivers relationship query.
  // Normalize the relationship to the array shape expected by DriverFilters.
  const driversWithProfiles = (drivers || []).map((driver) => ({
    ...driver,
    profiles: Array.isArray(driver.profiles)
      ? driver.profiles
      : driver.profiles
        ? [driver.profiles]
        : [],
  }));

  const driverCounts = (drivers || []).reduce(
    (counts, driver) => {
      if (driver.verification_status === "pending") counts.pending += 1;
      if (driver.verification_status === "approved") counts.approved += 1;
      if (driver.verification_status === "rejected") counts.rejected += 1;
      return counts;
    },
    { pending: 0, approved: 0, rejected: 0 }
  );
  const total = drivers?.length || 0;
  const pending = driverCounts.pending;
  const approved = driverCounts.approved;
  const rejected = driverCounts.rejected;

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-2 text-3xl font-bold text-yellow-400">
          Driver Management
        </h1>

        <p className="mb-8 text-slate-400">
          View and manage registered HK LOADX drivers.
        </p>

        {driversError ? (
          <div className="rounded-lg border border-red-500 bg-red-950 p-4 text-red-300">
            Drivers load failed: {driversError.message}
          </div>
        ) : (
          <>
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Total Drivers", value: total },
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

            <DriverFilters drivers={driversWithProfiles} />
          </>
        )}
      </div>
    </main>
  );
}
