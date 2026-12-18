
export const instant = false;

import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import DriverFilters from "./DriverFilters";

export default async function DriversPage() {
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

  const driverUserIds = (drivers || []).map((driver) => driver.user_id);
  const profileRows = driverUserIds.length ? (await supabase.from("profiles").select("id, full_name, phone").in("id", driverUserIds)).data || [] : [];
  const profilesByUserId = new Map(profileRows.map((profile) => [profile.id, profile]));
  const driversWithProfiles = (drivers || []).map((driver) => ({
    ...driver,
    profiles: profilesByUserId.has(driver.user_id) ? [profilesByUserId.get(driver.user_id)!] : [],
  }));
  const total = drivers?.length || 0;
  const pending =
    drivers?.filter((d) => d.verification_status === "pending").length || 0;
  const approved =
    drivers?.filter((d) => d.verification_status === "approved").length || 0;
  const rejected =
    drivers?.filter((d) => d.verification_status === "rejected").length || 0;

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
