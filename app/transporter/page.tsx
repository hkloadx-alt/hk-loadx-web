import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import TransporterVehicleForm from "./TransporterVehicleForm";
import TransporterDriverInviteForm from "./TransporterDriverInviteForm";
import TransporterDriverInviteHistory from "./TransporterDriverInviteHistory";
import TransporterFleetAssignment from "./TransporterFleetAssignment";
import TransporterOrderAssignment from "./TransporterOrderAssignment";
import TransporterPayoutHistory from "./TransporterPayoutHistory";

export const instant = false;

async function logout() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export default async function TransporterDashboard() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "transporter") redirect("/login");

  const { data: transporter, error: transporterError } = await supabase
    .from("transporters")
    .select("id, business_name, contact_person, email, phone, gstin, address, verification_status, account_status, created_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (transporterError || !transporter) {
    return (
      <main className="min-h-screen bg-[#071426] px-4 py-10 text-white">
        <div className="mx-auto max-w-5xl rounded-2xl border border-red-800 bg-[#10233b] p-6">
          <h1 className="text-xl font-bold text-red-300">Transporter profile unavailable</h1>
          <p className="mt-2 text-sm text-slate-300">Your registration record could not be loaded. Please contact HK LOADX Admin before adding fleet details.</p>
        </div>
      </main>
    );
  }

  const [{ data: vehicles }, { data: links }, { data: driverInvites, error: driverInvitesError }] = await Promise.all([
    supabase.from("transporter_vehicles")
      .select("id, vehicle_type, registration_number, capacity_tonnes, verification_status, availability, assigned_driver_id")
      .eq("transporter_id", transporter.id)
      .order("created_at", { ascending: false }),
    supabase.from("transporter_driver_links")
      .select("id, link_status, driver_id, drivers:drivers!inner(licence_number, verification_status, account_status, transporter_id, profiles:profiles!drivers_user_id_fkey(full_name, phone))")
      .eq("transporter_id", transporter.id)
      .eq("drivers.transporter_id", transporter.id)
      .order("created_at", { ascending: false }),
    supabase.from("transporter_driver_invites")
      .select("id, full_name, email, invite_status, created_at, expires_at, accepted_at, pending_user_id")
      .eq("transporter_id", transporter.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const { data: assignedOrders, error: assignedOrdersError } = transporter.verification_status === "approved" && transporter.account_status === "active"
    ? await supabase.from("loads")
        .select("id, pickup_city, drop_city, material_type, truck_type, weight, pickup_date, final_transporter_rate")
        .eq("assigned_transporter_id", transporter.id)
        .eq("status", "pending")
        .is("assigned_to", null)
        .order("created_at", { ascending: false })
    : { data: [], error: null };

  // Historical payouts remain visible to the authenticated owner even if
  // the Transporter account is later suspended or rejected.
  const { data: payoutRows, error: payoutError } = await supabase.rpc("get_my_transporter_payout_history");

  const statusClass = transporter.verification_status === "approved" && transporter.account_status === "active"
    ? "border-emerald-700 bg-emerald-950 text-emerald-200"
    : transporter.verification_status === "rejected" || transporter.account_status === "inactive"
      ? "border-red-700 bg-red-950 text-red-200"
      : "border-amber-700 bg-amber-950 text-amber-200";

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d4af57]/30 pb-6">
          <div>
            <h1 className="text-2xl font-bold">HK <span className="text-[#d4af57]">LOADX</span></h1>
            <p className="mt-1 text-sm text-slate-400">Transporter / Fleet Dashboard</p>
          </div>
          <form action={logout}>
            <button className="rounded-lg border border-[#d4af57]/50 px-5 py-2 text-sm text-[#d4af57] hover:bg-[#d4af57] hover:text-[#071426]">Logout</button>
          </form>
        </header>

        <section className="mt-7 rounded-2xl border border-[#d4af57]/30 bg-[#10233b] p-6">
          <p className="text-sm text-slate-400">Welcome</p>
          <h2 className="mt-1 text-2xl font-bold">{transporter.business_name}</h2>
          <p className="mt-1 text-sm text-slate-300">{transporter.contact_person} · {transporter.phone}</p>
          <p className="mt-1 text-sm text-slate-400">{transporter.email}</p>
          <div className={`mt-4 inline-flex rounded-full border px-3 py-1 text-xs font-semibold capitalize ${statusClass}`}>
            {transporter.verification_status} · {transporter.account_status}
          </div>
          {transporter.verification_status !== "approved" || transporter.account_status !== "active" ? (
            <p className="mt-4 text-sm text-amber-200">Your Transporter account is awaiting Admin verification. Fleet submissions and load operations will unlock after approval.</p>
          ) : (
            <p className="mt-4 text-sm text-emerald-200">Your Transporter account is active. You can view your fleet records below.</p>
          )}
        </section>

        <section className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            { label: "Registered Vehicles", value: vehicles?.length || 0 },
            { label: "Your Drivers", value: links?.length || 0 },
            { label: "Approved Vehicles", value: vehicles?.filter(v => v.verification_status === "approved").length || 0 },
          ].map(item => (
            <div key={item.label} className="rounded-xl border border-slate-700 bg-[#10233b] p-5">
              <p className="text-sm text-slate-400">{item.label}</p>
              <p className="mt-2 text-3xl font-bold text-[#d4af57]">{item.value}</p>
            </div>
          ))}
        </section>

        <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
          <h3 className="text-xl font-bold">Register Fleet Vehicle</h3>
          <TransporterVehicleForm enabled={transporter.verification_status === "approved" && transporter.account_status === "active"} />
        </section>

        <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
          <h3 className="text-xl font-bold">My Fleet</h3>
          {vehicles?.length ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {vehicles.map(vehicle => (
                <div key={vehicle.id} className="rounded-xl border border-slate-700 bg-[#071426] p-4">
                  <p className="font-semibold">{vehicle.registration_number}</p>
                  <p className="mt-1 text-sm text-slate-300">{vehicle.vehicle_type} · {vehicle.capacity_tonnes ?? "Capacity pending"} tonnes</p>
                  <p className="mt-2 text-xs capitalize text-[#d4af57]">Verification: {vehicle.verification_status} · {vehicle.availability ? "Available" : "Unavailable"}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-400">No fleet vehicles registered yet. Submit a vehicle with its RC document and photo for Admin verification.</p>
          )}
        </section>

        <TransporterOrderAssignment
          orders={assignedOrders || []}
          vehicles={(vehicles || []).filter(v => v.verification_status === "approved" && v.availability === true).map(v => ({ id: v.id, registration_number: v.registration_number, vehicle_type: v.vehicle_type, capacity_tonnes: v.capacity_tonnes }))}
          drivers={(links || []).filter(link => link.link_status === "approved").map(link => { const driver = Array.isArray(link.drivers) ? link.drivers[0] : link.drivers; return driver?.verification_status === "approved" && driver?.account_status === "active" ? { id: link.driver_id, licence_number: driver.licence_number, full_name: driver.profiles?.[0]?.full_name || "" } : null; }).filter((driver): driver is { id: string; licence_number: string; full_name: string } => Boolean(driver))}
        />
        {assignedOrdersError && <p className="mt-2 text-sm text-red-300">Assigned orders could not be loaded: {assignedOrdersError.message}</p>}

        <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
          <h3 className="text-xl font-bold">Set Default Driver for Vehicle</h3>
          <p className="mt-2 text-sm text-slate-400">You may set a default Driver for a vehicle here. For each HK LOADX order, you can choose any approved Driver registered under your Transporter account and an available approved vehicle in the order panel above.</p>
          <TransporterFleetAssignment enabled={transporter.verification_status === "approved" && transporter.account_status === "active"} vehicles={(vehicles || []).filter(v => v.verification_status === "approved").map(v => ({ id: v.id, registration_number: v.registration_number, assigned_driver_id: v.assigned_driver_id }))} drivers={(links || []).filter(link => link.link_status === "approved").map(link => { const driver = Array.isArray(link.drivers) ? link.drivers[0] : link.drivers; return driver?.verification_status === "approved" && driver?.account_status === "active" ? { id: link.driver_id, licence_number: driver.licence_number } : null; }).filter((driver): driver is { id: string; licence_number: string } => Boolean(driver))} />
        </section>

        <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
          <h3 className="text-xl font-bold">Register New Fleet Driver</h3>
          <p className="mt-2 text-sm text-slate-400">Create a secure, single-use registration invitation for a new Driver. The Driver gets a separate login and belongs only to your Transporter fleet.</p>
          <TransporterDriverInviteForm enabled={transporter.verification_status === "approved" && transporter.account_status === "active"} />
        </section>

        {driverInvitesError ? (
          <section className="mt-6 rounded-2xl border border-amber-700/60 bg-[#10233b] p-6" aria-live="polite">
            <h3 className="text-xl font-bold text-amber-200">Driver Invitation History temporarily unavailable</h3>
            <p className="mt-2 text-sm text-slate-300">
              The invitation-history database update is not available yet. Existing fleet and Driver records remain accessible.
              Please contact HK LOADX Admin before trying to reissue an invitation.
            </p>
          </section>
        ) : (
          <TransporterDriverInviteHistory
            invites={driverInvites || []}
            enabled={transporter.verification_status === "approved" && transporter.account_status === "active"}
          />
        )}

        <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
          <h3 className="text-xl font-bold">My Drivers</h3>
          {links?.length ? (
            <div className="mt-4 space-y-3">
              {links.map(link => {
                const driver = Array.isArray(link.drivers) ? link.drivers[0] : link.drivers;
                return (
                  <div key={link.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700 bg-[#071426] p-4">
                    <div>
                      <p className="font-medium">{driver?.profiles?.[0]?.full_name || driver?.licence_number || "Driver record"}</p>
                      <p className="mt-1 text-xs text-slate-400">{driver?.licence_number || "Licence not available"} · Driver verification: {driver?.verification_status || "Unavailable"} · Account: {driver?.account_status || "Unavailable"}</p>
                    </div>
                    <span className="text-xs capitalize text-[#d4af57]">{link.link_status}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-400">No Transporter-owned Drivers registered yet. Create a new Driver invitation above.</p>
          )}
        </section>
        <TransporterPayoutHistory payouts={payoutRows || []} error={payoutError?.message || null} />
        <p className="mt-8 text-center text-xs text-slate-500">Connecting India. Delivering Trust.</p>
      </div>
    </main>
  );
}
