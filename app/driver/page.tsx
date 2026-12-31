
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "../../lib/supabase/server";
import VehicleRegistrationForm from "./VehicleRegistrationForm";
import AssignedLoads from "./AssignedLoads";
import DriverPaymentHistory from "./DriverPaymentHistory";
export const instant = false;

type AssignedDriverLoad = {
  id: string;
  pickup_city: string | null;
  drop_city: string | null;
  material_type: string | null;
  truck_type: string | null;
  weight: string | null;
  pickup_date: string | null;
  status: string;
  driver_response: string | null;
  created_at: string;
};
async function logout() {
  "use server";

  const supabase = await createClient();
  await supabase.auth.signOut();

  redirect("/login/driver");
}

export default async function DriverDashboard() {
  await connection();
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login/driver");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "driver") {
    redirect("/login/driver");
  }

  const { data: driver, error: driverError } = await supabase
    .from("drivers")
    .select(`
      id,
      licence_number,
      availability,
      verification_status,
      account_status,
      transporter_id,
      vehicles (
        id,
        vehicle_type,
        registration_number,
        capacity_tonnes,
        verification_status
      )
    `)
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: fleetVehicle } = driver?.transporter_id
    ? await supabase
        .from("transporter_vehicles")
        .select("id, vehicle_type, registration_number, capacity_tonnes, verification_status, availability")
        .eq("transporter_id", driver.transporter_id)
        .eq("assigned_driver_id", driver.id)
        .maybeSingle()
    : { data: null };

  const status = driver?.verification_status || "pending";
  const { data: assignedLoads } = await supabase
    .rpc("driver_get_assigned_loads")
    .order("created_at", { ascending: false });

  const safeAssignedLoads = (assignedLoads || []) as AssignedDriverLoad[];
  const assignedLoadIds = safeAssignedLoads.map((load) => load.id);
  const { data: driverPayments } = driver?.id
    ? await supabase.from("payments").select("id, load_id, amount, payment_stage, payment_method, transaction_reference, status, created_at, receipt_document_path").eq("driver_id", driver.id).eq("payment_type", "driver_settlement").eq("payment_direction", "outgoing").order("created_at", { ascending: false })
    : { data: [] };
  const payoutReceiptPaths = Array.from(new Set((driverPayments || []).map((payment) => payment.receipt_document_path).filter((path): path is string => Boolean(path))));
  const payoutReceiptResult = payoutReceiptPaths.length
    ? await supabase.storage.from("hkloadx-private-documents").createSignedUrls(payoutReceiptPaths, 300)
    : { data: [] };
  const payoutReceiptByPath = new Map((payoutReceiptResult.data || []).filter((item) => item.signedUrl).map((item) => [item.path, item.signedUrl]));
  const routeByLoadId = new Map(safeAssignedLoads.map((load) => [load.id, `${load.pickup_city || "Pickup"} → ${load.drop_city || "Drop"}` ]));
  const paymentHistory = (driverPayments || []).map((payment) => ({ ...payment, route: routeByLoadId.get(payment.load_id) || "Load details unavailable", receiptUrl: payment.receipt_document_path ? payoutReceiptByPath.get(payment.receipt_document_path) || null : null }));
  const { data: deliveryProofs } = assignedLoadIds.length
    ? await supabase
        .from("load_delivery_proofs")
        .select("load_id, verification_status, admin_note")
        .in("load_id", assignedLoadIds)
    : { data: [] };
  const proofByLoadId = new Map((deliveryProofs || []).map((proof) => [proof.load_id, proof]));
  const loadsWithProof = safeAssignedLoads.map((load) => ({
    ...load,
    deliveryProofStatus: proofByLoadId.get(load.id)?.verification_status || null,
    deliveryProofNote: proofByLoadId.get(load.id)?.admin_note || null,
  }));

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-10 text-white">
      <div className="mx-auto max-w-5xl">

        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d4af57]/30 pb-6">
          <div>
            <h1 className="text-2xl font-bold">
              HK <span className="text-[#d4af57]">LOADX</span>
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Driver Dashboard
            </p>
          </div>

          <form action={logout}>
            <button className="rounded-lg border border-[#d4af57]/50 px-5 py-2 text-sm text-[#d4af57] hover:bg-[#d4af57] hover:text-[#071426]">
              Logout
            </button>
          </form>
        </header>

        <section className="mt-8 rounded-2xl border border-[#d4af57]/30 bg-[#10233b] p-6">
          <p className="text-sm text-gray-400">Welcome Driver</p>

          <h2 className="mt-2 text-2xl font-bold">
            {profile.full_name || "HK LOADX Driver"}
          </h2>

          <p className="mt-2 text-sm text-gray-300">
            {profile.phone || "Phone not added"}
          </p>

          <p className="mt-1 text-sm text-gray-400">
            {user.email}
          </p>
        </section>

        <section className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
            <h3 className="font-semibold text-gray-300">
              Verification Status
            </h3>

            <p className="mt-3 text-xl font-bold capitalize text-[#d4af57]">
              {status.replaceAll("_", " ")}
            </p>

            <p className="mt-2 text-sm text-gray-400">
              Your documents are subject to Admin verification.
            </p>
          </div>

          <div className="rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
            <h3 className="font-semibold text-gray-300">
              Account Status
            </h3>

            <p className="mt-3 text-xl font-bold capitalize text-[#d4af57]">
              {driver?.account_status || "Not available"}
            </p>

            <p className="mt-2 text-sm text-gray-400">
              Contact HK LOADX Admin for account assistance.
            </p>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
          <h3 className="text-xl font-bold">Driver Information</h3>

          {driverError ? (
            <p className="mt-4 text-sm text-red-300">
              Unable to load driver information. Please contact support.
            </p>
          ) : driver ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm text-gray-400">Driving Licence</p>
                <p className="mt-1 font-medium">
                  {driver.licence_number || "Not added"}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-400">Availability</p>
                <p className="mt-1 font-medium">
                  {driver.availability ? "Available" : "Unavailable"}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-yellow-300">
              Driver registration record is not available yet.
              Please contact HK LOADX Admin.
            </p>
          )}
        </section>

        <DriverPaymentHistory payments={paymentHistory} />
        <AssignedLoads loads={loadsWithProof} userId={user.id} />
        {driver?.transporter_id ? (
          <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
            <h3 className="text-xl font-bold">Transporter Fleet Vehicle</h3>
            {fleetVehicle ? (
              <div className="mt-4 rounded-xl border border-slate-700 bg-[#071426] p-4">
                <p className="font-semibold">{fleetVehicle.registration_number}</p>
                <p className="mt-1 text-sm text-gray-300">{fleetVehicle.vehicle_type}</p>
                <p className="mt-1 text-sm text-gray-400">Capacity: {fleetVehicle.capacity_tonnes ?? "Not added"} tonnes</p>
                <p className="mt-2 text-sm capitalize text-[#d4af57]">Verification: {fleetVehicle.verification_status} · {fleetVehicle.availability ? "Available" : "Unavailable"}</p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-400">Your Transporter will assign an approved fleet vehicle. Individual vehicle registration is not available for fleet Drivers.</p>
            )}
          </section>
        ) : (
          <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
            <h3 className="text-xl font-bold">My Vehicles</h3>
            <VehicleRegistrationForm />
            {driver?.vehicles && driver.vehicles.length > 0 ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {driver.vehicles.map((vehicle) => (
                  <div key={vehicle.id} className="rounded-xl border border-gray-700 bg-[#071426] p-4">
                    <p className="font-semibold">{vehicle.registration_number}</p>
                    <p className="mt-1 text-sm text-gray-300">{vehicle.vehicle_type}</p>
                    <p className="mt-1 text-sm text-gray-400">Capacity: {vehicle.capacity_tonnes ?? "Not added"} tonnes</p>
                    <p className="mt-2 text-sm text-[#d4af57] capitalize">Verification: {vehicle.verification_status}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-400">No vehicles registered yet.</p>
            )}
          </section>
        )}

        <p className="mt-8 text-center text-xs text-gray-500">
          Connecting India. Delivering Trust.
        </p>

      </div>
    </main>
  );
}
