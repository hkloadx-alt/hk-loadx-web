
export const instant = false;

import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import LoadFilters from "./LoadFilters";
import DeliveryProofManager from "./DeliveryProofManager";
import InsuranceReviewManager from "./InsuranceReviewManager";
import TripLocationViewer from "../../components/TripLocationViewer";

export default async function LoadsPage() {
  const supabase = await createClient();

  // Authentication and the independent Admin-role check can run together.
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

  // Fetch independent Admin Loads datasets together to avoid a long request waterfall.
  const [
    loadsResult,
    pendingProofResult,
    transporterPayeesResult,
    eligibleDriversResult,
  ] = await Promise.all([
    supabase
      .from("loads")
      .select(`
        id,
        created_by,
        company_id,
        shipper_name,
        shipper_contact_person,
        shipper_mobile,
        shipper_email,
        booking_reference,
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
        assigned_transporter_vehicle_id,
        assigned_transporter_id,
        payee_type,
        transporter_payee_id,
        created_at,
        companies (
          company_name,
          phone
        )
      `)
      .order("created_at", { ascending: false }),
    supabase
      .from("load_delivery_proofs")
      .select("load_id, driver_user_id, delivery_photo_path, receipt_document_path, receiver_name, receiver_mobile, submitted_at, verification_status, admin_note")
      .eq("verification_status", "pending")
      .order("submitted_at", { ascending: true }),
    supabase
      .from("transporter_payees")
      .select("id, transporter_name, is_active")
      .eq("is_active", true)
      .order("transporter_name", { ascending: true }),
    supabase
      .from("drivers")
      .select(`
        id,
        user_id,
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
      .eq("verification_status", "approved")
      .eq("account_status", "active")
      .is("transporter_id", null),
  ]);

  const { data: loads, error: loadsError } = loadsResult;
  const loadRows = loads || [];
  const pendingProofRows = pendingProofResult.data || [];
  const { data: pendingInsuranceRows } = await supabase
    .from("load_insurance_documents")
    .select("load_id, insurer_name, policy_number, invoice_value, insured_value, policy_start_date, policy_expiry_date, theft_cover, policy_document_path, verification_status, admin_note, created_at")
    .eq("verification_status", "pending")
    .order("created_at", { ascending: true });
  const transporterPayees = transporterPayeesResult.data || [];
  const { data: approvedTransporters } = await supabase
    .from("transporters")
    .select("id, business_name")
    .eq("verification_status", "approved")
    .eq("account_status", "active")
    .order("business_name", { ascending: true });
  const { data: linkedTransporterPayees } = await supabase
    .from("transporter_payees")
    .select("transporter_id")
    .eq("is_active", true)
    .not("transporter_id", "is", null);
  const transportersForAssignment = (approvedTransporters || []).map((item) => ({
    id: item.id,
    business_name: item.business_name,
    has_active_payee: (linkedTransporterPayees || []).some((payee) => payee.transporter_id === item.id),
  }));
  const eligibleDrivers = eligibleDriversResult.data || [];
  const { data: fleetRows } = await supabase.from("transporter_vehicles")
    .select("id, transporter_id, assigned_driver_id, vehicle_type, registration_number, capacity_tonnes, verification_status, availability")
    .eq("verification_status", "approved").eq("availability", true).not("assigned_driver_id", "is", null);
  const fleetTransporterIds = [...new Set((fleetRows || []).map((v) => v.transporter_id))];
  const fleetDriverIds = [...new Set((fleetRows || []).map((v) => v.assigned_driver_id).filter(Boolean))] as string[];
  const fleetTransportersResult = fleetTransporterIds.length ? await supabase.from("transporters").select("id, business_name, verification_status, account_status").in("id", fleetTransporterIds) : { data: [] };
  const fleetDriversResult = fleetDriverIds.length ? await supabase.from("drivers").select("id, user_id, verification_status, account_status").in("id", fleetDriverIds) : { data: [] };
  const fleetLinksResult = fleetTransporterIds.length && fleetDriverIds.length ? await supabase.from("transporter_driver_links").select("transporter_id, driver_id").in("transporter_id", fleetTransporterIds).in("driver_id", fleetDriverIds).eq("link_status", "approved") : { data: [] };
  const fleetUserIds = [...new Set((fleetDriversResult.data || []).map((d) => d.user_id))];
  const fleetProfilesResult = fleetUserIds.length ? await supabase.from("profiles").select("id, full_name").in("id", fleetUserIds) : { data: [] };
  const transporterById = new Map((fleetTransportersResult.data || []).map((t) => [t.id, t]));
  const fleetDriverById = new Map((fleetDriversResult.data || []).map((d) => [d.id, d]));
  const fleetProfileById = new Map((fleetProfilesResult.data || []).map((p) => [p.id, p.full_name]));
  const acceptedFleetLinks = new Set((fleetLinksResult.data || []).map((l) => l.transporter_id + ":" + l.driver_id));
  const transporterFleetVehicles = (fleetRows || []).flatMap((v) => {
    const t = transporterById.get(v.transporter_id);
    const d = v.assigned_driver_id ? fleetDriverById.get(v.assigned_driver_id) : null;
    if (!t || t.verification_status !== "approved" || t.account_status !== "active" || !d || d.verification_status !== "approved" || d.account_status !== "active" || !acceptedFleetLinks.has(v.transporter_id + ":" + v.assigned_driver_id)) return [];
    return [{ id: v.id, transporter_id: v.transporter_id, driver_user_id: d.user_id, registration_number: v.registration_number, vehicle_type: v.vehicle_type, capacity_tonnes: v.capacity_tonnes, transporter_name: t.business_name, driver_name: fleetProfileById.get(d.user_id) || "Approved Driver" }];
  });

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

  const negotiationLoadIds = loadRows.map((load) => load.id);
  const proofDriverIds = [...new Set(pendingProofRows.map((proof) => proof.driver_user_id))];
  const assignedDriverIds = [...new Set(loadRows.map((load) => load.assigned_to).filter(Boolean))] as string[];
  const assignedVehicleIds = [...new Set(loadRows.map((load) => load.assigned_vehicle_id).filter(Boolean))] as string[];
  const assignedTransporterVehicleIds = [...new Set(loadRows.map((load) => load.assigned_transporter_vehicle_id).filter(Boolean))] as string[];
  const driverUserIds = [...new Set(eligibleDrivers.map((driver) => driver.user_id))];

  // Fetch all dependent lookup datasets in parallel as well.
  const [
    proofProfilesResult,
    negotiationResult,
    assignedProfilesResult,
    assignedVehiclesResult,
    assignedTransporterVehiclesResult,
    driverProfilesResult,
  ] = await Promise.all([
    proofDriverIds.length
      ? supabase.from("profiles").select("id, full_name").in("id", proofDriverIds)
      : Promise.resolve({ data: [] }),
    negotiationLoadIds.length
      ? supabase
          .from("load_rate_negotiations")
          .select("id, load_id, actor_role, event_type, offered_rate, message, round_no, created_at")
          .in("load_id", negotiationLoadIds)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
    assignedDriverIds.length
      ? supabase.from("profiles").select("id, full_name, phone").in("id", assignedDriverIds)
      : Promise.resolve({ data: [] }),
    assignedVehicleIds.length
      ? supabase.from("vehicles").select("id, vehicle_type, registration_number, capacity_tonnes").in("id", assignedVehicleIds)
      : Promise.resolve({ data: [] }),
    assignedTransporterVehicleIds.length
      ? supabase.from("transporter_vehicles").select("id, vehicle_type, registration_number, capacity_tonnes").in("id", assignedTransporterVehicleIds)
      : Promise.resolve({ data: [] }),
    driverUserIds.length
      ? supabase.from("profiles").select("id, full_name, phone").in("id", driverUserIds)
      : Promise.resolve({ data: [] }),
  ]);

  const proofProfileById = new Map((proofProfilesResult.data || []).map((profile) => [profile.id, profile.full_name]));
  const loadById = new Map(loadRows.map((load) => [load.id, load]));

  // Sign all pending proof files in one Storage request instead of two requests per proof.
  const proofDocumentPaths = Array.from(
    new Set(
      pendingProofRows.flatMap((proof) =>
        [proof.delivery_photo_path, proof.receipt_document_path].filter(
          (path): path is string => Boolean(path)
        )
      )
    )
  );
  const proofSignedUrlsResult = proofDocumentPaths.length
    ? await supabase.storage
        .from("hkloadx-private-documents")
        .createSignedUrls(proofDocumentPaths, 300)
    : { data: [], error: null };
  const proofUrlByPath = new Map(
    (proofSignedUrlsResult.data || [])
      .filter((item) => item.signedUrl)
      .map((item) => [item.path, item.signedUrl])
  );

  const insurancePaths = (pendingInsuranceRows || []).map((item) => item.policy_document_path);
  const insuranceSignedResult = insurancePaths.length
    ? await supabase.storage.from("hkloadx-private-documents").createSignedUrls(insurancePaths, 300)
    : { data: [], error: null };
  const insuranceUrlByPath = new Map((insuranceSignedResult.data || []).filter((item) => item.signedUrl).map((item) => [item.path, item.signedUrl]));
  const insuranceReviews = (pendingInsuranceRows || []).map((item) => {
    const load = loadById.get(item.load_id);
    const company = load ? (Array.isArray(load.companies) ? load.companies[0] : load.companies) : null;
    return {
      ...item,
      company_name: company?.company_name || "Company",
      route: load ? `${load.pickup_city} → ${load.drop_city}` : "Load details unavailable",
      pickup_date: load?.pickup_date || null,
      document_url: insuranceUrlByPath.get(item.policy_document_path) || null,
    };
  });

  const proofLoads = pendingProofRows.map((proof) => {
    const load = loadById.get(proof.load_id);
    return {
      ...proof,
      route: load ? `${load.pickup_city} → ${load.drop_city}` : "Load details unavailable",
      driverName: proofProfileById.get(proof.driver_user_id) || "Driver",
      photoUrl: proofUrlByPath.get(proof.delivery_photo_path) || null,
      receiptUrl: proof.receipt_document_path
        ? proofUrlByPath.get(proof.receipt_document_path) || null
        : null,
    };
  });

  const negotiationHistoryByLoad: Record<string, NegotiationEvent[]> = {};
  for (const event of (negotiationResult.data || []) as NegotiationEvent[]) {
    if (!negotiationHistoryByLoad[event.load_id]) {
      negotiationHistoryByLoad[event.load_id] = [];
    }
    negotiationHistoryByLoad[event.load_id].push(event);
  }

  const assignedProfilesById = new Map((assignedProfilesResult.data || []).map((profile) => [profile.id, profile]));
  const assignedVehiclesById = new Map((assignedVehiclesResult.data || []).map((vehicle) => [vehicle.id, vehicle]));
  const assignedTransporterVehiclesById = new Map((assignedTransporterVehiclesResult.data || []).map((vehicle) => [vehicle.id, vehicle]));
  const profilesById = new Map((driverProfilesResult.data || []).map((profile) => [profile.id, profile]));

  const loadsWithAssignmentDetails = loadRows.map((load) => ({
    ...load,
    negotiationHistory: negotiationHistoryByLoad[load.id] || [],
    assignedDriver: load.assigned_to
      ? assignedProfilesById.get(load.assigned_to) || null
      : null,
    assignedVehicle: load.assigned_vehicle_id
      ? assignedVehiclesById.get(load.assigned_vehicle_id) || null
      : null,
    assignedTransporterVehicle: load.assigned_transporter_vehicle_id
      ? assignedTransporterVehiclesById.get(load.assigned_transporter_vehicle_id) || null
      : null,
  }));

  const driversWithProfiles = eligibleDrivers.map((driver) => ({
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
    loads?.filter((load) => load.assigned_to !== null || load.assigned_transporter_id !== null).length || 0;

  const trackableLoads = loadRows.filter((load) => Boolean(load.assigned_to) && load.status === "in_transit");
  const activeTripLoadIds = trackableLoads.map((load) => load.id);
  const { data: tripLocationRows } = activeTripLoadIds.length
    ? await supabase.from("driver_trip_locations")
        .select("load_id, latitude, longitude, accuracy_m, updated_at, ended_at")
        .in("load_id", activeTripLoadIds)
    : { data: [] };
  const tripLocationByLoadId = new Map(
    (tripLocationRows || []).map((location) => [location.load_id, location])
  );

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-2 text-3xl font-bold text-yellow-400">
          Transport Order Management
        </h1>

        <p className="mb-8 text-slate-400">
          Review company orders, set company rates, assign Individual Drivers or route orders to approved Transporters for fleet dispatch.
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
                { label: "Assigned / Routed", value: assigned },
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

            <section className="mb-6 rounded-xl border border-emerald-400/20 bg-slate-900 p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-emerald-300">Live Driver GPS Tracking</h2>
                <span className="text-xs text-slate-400">{trackableLoads.length} active trip(s)</span>
              </div>
              {trackableLoads.length ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {trackableLoads.map((load) => (
                    <TripLocationViewer key={load.id} loadId={load.id}
                      route={`${load.pickup_city} → ${load.drop_city}`}
                      initialLocation={tripLocationByLoadId.get(load.id) || null} />
                  ))}
                </div>
              ) : <p className="text-sm text-slate-400">No active trips are available for GPS tracking.</p>}
            </section>
            <InsuranceReviewManager documents={insuranceReviews} />
            <DeliveryProofManager proofs={proofLoads} />
          <LoadFilters loads={loadsWithAssignmentDetails} drivers={driversWithProfiles} transporterPayees={transporterPayees || []} transporterFleetVehicles={transporterFleetVehicles} transporters={transportersForAssignment} />
          </>
        )}
      </div>
    </main>
  );
}
