
export const instant = false;

import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import LoadFilters from "./LoadFilters";
import DeliveryProofManager from "./DeliveryProofManager";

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
      final_company_rate,
      company_offer_rate,
      rate_negotiation_status,
      negotiation_rounds,
      status,
      driver_response,
      driver_response_at,
      assigned_to,
      assigned_vehicle_id,
      payee_type,
      transporter_payee_id,
      created_at,
      companies (
        company_name,
        phone
      )
    `)
    .order("created_at", { ascending: false });

  const loadRows = loads || [];

  const { data: pendingProofRows } = await supabase
    .from("load_delivery_proofs")
    .select("load_id, driver_user_id, delivery_photo_path, receipt_document_path, receiver_name, receiver_mobile, submitted_at, verification_status, admin_note")
    .eq("verification_status", "pending")
    .order("submitted_at", { ascending: true });

  const proofDriverIds = [...new Set((pendingProofRows || []).map((proof) => proof.driver_user_id))];
  const { data: proofProfiles } = proofDriverIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", proofDriverIds)
    : { data: [] };
  const proofProfileById = new Map((proofProfiles || []).map((profile) => [profile.id, profile.full_name]));
  const proofLoads = await Promise.all((pendingProofRows || []).map(async (proof) => {
    const load = loadRows.find((item) => item.id === proof.load_id);
    const photo = await supabase.storage.from("hkloadx-private-documents").createSignedUrl(proof.delivery_photo_path, 300);
    const receipt = proof.receipt_document_path
      ? await supabase.storage.from("hkloadx-private-documents").createSignedUrl(proof.receipt_document_path, 300)
      : null;
    return {
      ...proof,
      route: load ? `${load.pickup_city} → ${load.drop_city}` : "Load details unavailable",
      driverName: proofProfileById.get(proof.driver_user_id) || "Driver",
      photoUrl: photo.data?.signedUrl || null,
      receiptUrl: receipt?.data?.signedUrl || null,
    };
  }));

  type NegotiationEvent = {
    id: string;
    load_id: string;
    actor_role: string;
    event_type: string;
    offered_rate: number | null;
    message: string | null;
    round_no: number;
    created_at: string;
  };

  const negotiationHistoryByLoad: Record<string, NegotiationEvent[]> = {};
  const negotiationLoadIds = loadRows.map((load) => load.id);

  if (negotiationLoadIds.length > 0) {
    const { data: negotiationEvents } = await supabase
      .from("load_rate_negotiations")
      .select("id, load_id, actor_role, event_type, offered_rate, message, round_no, created_at")
      .in("load_id", negotiationLoadIds)
      .order("created_at", { ascending: true });

    for (const event of (negotiationEvents || []) as NegotiationEvent[]) {
      if (!negotiationHistoryByLoad[event.load_id]) {
        negotiationHistoryByLoad[event.load_id] = [];
      }
      negotiationHistoryByLoad[event.load_id].push(event);
    }
  }

  const assignedDriverIds = [...new Set(
    loadRows.map((load) => load.assigned_to).filter(Boolean)
  )] as string[];

  const assignedVehicleIds = [...new Set(
    loadRows.map((load) => load.assigned_vehicle_id).filter(Boolean)
  )] as string[];

  const { data: assignedProfiles } = assignedDriverIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, phone")
        .in("id", assignedDriverIds)
    : { data: [] };

  const { data: assignedVehicles } = assignedVehicleIds.length
    ? await supabase
        .from("vehicles")
        .select("id, vehicle_type, registration_number, capacity_tonnes")
        .in("id", assignedVehicleIds)
    : { data: [] };

  const assignedProfilesById = new Map(
    (assignedProfiles || []).map((profile) => [profile.id, profile])
  );

  const assignedVehiclesById = new Map(
    (assignedVehicles || []).map((vehicle) => [vehicle.id, vehicle])
  );

  const loadsWithAssignmentDetails = loadRows.map((load) => ({
    ...load,
    negotiationHistory: negotiationHistoryByLoad[load.id] || [],
    assignedDriver: load.assigned_to
      ? assignedProfilesById.get(load.assigned_to) || null
      : null,
    assignedVehicle: load.assigned_vehicle_id
      ? assignedVehiclesById.get(load.assigned_vehicle_id) || null
      : null,
  }));
  const { data: transporterPayees } = await supabase
    .from("transporter_payees")
    .select("id, transporter_name, is_active")
    .eq("is_active", true)
    .order("transporter_name", { ascending: true });

  const { data: eligibleDrivers } = await supabase
    .from("drivers")
    .select(`
      id,
      user_id,
      availability,
      verification_status,
      account_status,
      vehicles (
        id,
        vehicle_type,
        registration_number,
        capacity_tonnes,
        verification_status
      )
    `)
    .eq("verification_status", "approved")
    .eq("account_status", "active")
    .eq("availability", true);

  const driverUserIds = (eligibleDrivers || []).map((driver) => driver.user_id);

  const { data: driverProfiles } = driverUserIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, phone")
        .in("id", driverUserIds)
    : { data: [] };

  const profilesById = new Map(
    (driverProfiles || []).map((profile) => [profile.id, profile])
  );

  const driversWithProfiles = (eligibleDrivers || []).map((driver) => ({
    ...driver,
    profiles: profilesById.get(driver.user_id) || null,
    vehicles: (driver.vehicles || []).filter(
      (vehicle) => vehicle.verification_status === "approved"
    ),
  }));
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

            <DeliveryProofManager proofs={proofLoads} />
          <LoadFilters loads={loadsWithAssignmentDetails} drivers={driversWithProfiles} transporterPayees={transporterPayees || []} />
          </>
        )}
      </div>
    </main>
  );
}
