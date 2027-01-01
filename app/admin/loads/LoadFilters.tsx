
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { assignDriverToLoad, adminRespondToCompanyOffer } from "./actions";
import RateEditor from "./RateEditor";
import TransporterFleetLoadAssignment from "./TransporterFleetLoadAssignment";

type Company = {
  company_name: string | null;
  phone: string | null;
};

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
type Load = {
  id: string;
  company_id: string | null;
  shipper_name?: string | null;
  shipper_contact_person?: string | null;
  shipper_mobile?: string | null;
  shipper_email?: string | null;
  booking_reference?: string | null;
  pickup_city: string;
  drop_city: string;
  material_type: string | null;
  truck_type: string | null;
  weight: string | null;
  pickup_date: string | null;
  company_rate: number | null;
  final_company_rate: number | null;
  company_offer_rate: number | null;
  rate_negotiation_status: string;
  negotiation_rounds: number;
  negotiationHistory: NegotiationEvent[];
  status: string;
  driver_response: string | null;
  driver_response_at: string | null;
  assigned_to: string | null;
  assigned_vehicle_id: string | null;
  assigned_transporter_vehicle_id?: string | null;
  assigned_transporter_id?: string | null;
  payee_type: string | null;
  transporter_payee_id: string | null;
  assignedDriver: {
    full_name: string | null;
    phone: string | null;
  } | null;
  assignedVehicle: {
    id: string;
    vehicle_type: string;
    registration_number: string;
    capacity_tonnes: number | null;
  } | null;
  assignedTransporterVehicle?: {
    id: string;
    vehicle_type: string;
    registration_number: string;
    capacity_tonnes: number | null;
  } | null;
  created_at: string;
  companies: Company | Company[] | null;
};

type DriverVehicle = {
  id: string;
  vehicle_type: string;
  registration_number: string;
  capacity_tonnes: number | null;
  verification_status: string;
};

type EligibleDriver = {
  id: string;
  user_id: string;
  availability: boolean | null;
  verification_status: string;
  account_status: string;
  profiles: {
    full_name: string | null;
    phone: string | null;
  } | null;
  vehicles: DriverVehicle[];
};

type TransporterPayee = { id: string; transporter_name: string; is_active: boolean };
type TransporterFleetVehicle = { id: string; transporter_id: string; driver_user_id: string; registration_number: string; vehicle_type: string; capacity_tonnes: number | null; transporter_name: string; driver_name: string };
type ApprovedTransporter = { id: string; business_name: string; has_active_payee: boolean };

export default function LoadFilters({
  loads,
  drivers,
  transporterPayees,
  transporterFleetVehicles,
  transporters,
}: {
  loads: Load[];
  drivers: EligibleDriver[];
  transporterPayees: TransporterPayee[];
  transporterFleetVehicles: TransporterFleetVehicle[];
  transporters: ApprovedTransporter[];
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [selectedLoad, setSelectedLoad] = useState<Load | null>(null);
  const [selectedVehicles, setSelectedVehicles] = useState<Record<string, string>>({});
  const [manualAssignment, setManualAssignment] = useState<Record<string, boolean>>({});
  const [assigningLoadId, setAssigningLoadId] = useState<string | null>(null);
  const [directPayoutRates, setDirectPayoutRates] = useState<Record<string, string>>({});
  const [counterRates, setCounterRates] = useState<Record<string, string>>({});
  const router = useRouter();

  // Build the approved, active driver/vehicle pool once instead of rebuilding it
  // inside every load row during render.
  const eligibleVehicles = useMemo(
    () =>
      drivers
        .filter(
          (driver) =>
            driver.verification_status === "approved" &&
            driver.account_status === "active"
        )
        .flatMap((driver) =>
          (driver.vehicles || [])
            .filter((vehicle) => vehicle.verification_status === "approved")
            .map((vehicle) => ({ driver, vehicle }))
        ),
    [drivers]
  );

  // Match vehicles to each load only when source data changes, not on every
  // search, status-filter, or assignment-control render.
  const assignmentOptionsByLoad = useMemo(() => {
    const options = new Map<
      string,
      {
        capacityEligibleVehicles: typeof eligibleVehicles;
        matchingVehicles: typeof eligibleVehicles;
      }
    >();

    for (const load of loads) {
      const weightText = (load.weight || "").trim().toLowerCase();
      const weightMatch = weightText.match(/^(\d+(?:\.\d+)?)\s*(?:t|ton|tons|tonne|tonnes)?$/);
      const requiredWeight = weightMatch ? Number(weightMatch[1]) : NaN;
      const requiredTruckType = load.truck_type?.trim().toLowerCase();
      const capacityEligibleVehicles: typeof eligibleVehicles = [];
      const matchingVehicles: typeof eligibleVehicles = [];

      for (const candidate of eligibleVehicles) {
        const capacity = candidate.vehicle.capacity_tonnes;
        if (
          !Number.isFinite(requiredWeight) ||
          requiredWeight <= 0 ||
          capacity === null ||
          capacity < requiredWeight
        ) {
          continue;
        }

        capacityEligibleVehicles.push(candidate);
        if (
          requiredTruckType &&
          candidate.vehicle.vehicle_type.trim().toLowerCase() === requiredTruckType
        ) {
          matchingVehicles.push(candidate);
        }
      }

      options.set(load.id, { capacityEligibleVehicles, matchingVehicles });
    }

    return options;
  }, [loads, eligibleVehicles]);

  const filteredLoads = useMemo(() => {
    return loads.filter((load) => {
      const company = Array.isArray(load.companies)
        ? load.companies[0]
        : load.companies;

      const term = search.toLowerCase();

      const matchesSearch = [
        company?.company_name,
        load.shipper_name,
        load.shipper_contact_person,
        load.shipper_mobile,
        load.booking_reference,
        load.pickup_city,
        load.drop_city,
        load.material_type,
        load.truck_type,
        load.id,
      ].some((value) => value?.toLowerCase().includes(term));

      const matchesStatus =
        status === "all" || load.status.toLowerCase() === status;

      return matchesSearch && matchesStatus;
    });
  }, [loads, search, status]);

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          placeholder="Search Shipper, route, material or order ID..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-yellow-400"
        />

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-yellow-400"
        >
          <option value="all">All Order Statuses</option>
          <option value="pending">Pending</option>
          <option value="assigned">Assigned</option>
          <option value="accepted">Accepted</option>
          <option value="in_transit">In Transit</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <p className="mb-3 text-sm text-slate-400">
        Showing {filteredLoads.length} of {loads.length} orders
      </p>

      <div className="w-full overflow-x-auto rounded-xl border border-slate-700 overscroll-x-contain">
        <table className="min-w-[1720px] w-full table-fixed text-left">
          <colgroup>
            <col className="w-[180px]" />
            <col className="w-[200px]" />
            <col className="w-[140px]" />
            <col className="w-[140px]" />
            <col className="w-[130px]" />
            <col className="w-[220px]" />
            <col className="w-[130px]" />
            <col className="w-[450px]" />
            <col className="w-[130px]" />
          </colgroup>
          <thead className="bg-slate-800 text-yellow-400">
            <tr>
              <th className="whitespace-nowrap p-4">Shipper</th>
              <th className="p-4">Route</th>
              <th className="p-4">Material</th>
              <th className="p-4">Truck Type</th>
              <th className="p-4">Pickup Date</th>
              <th className="p-4">Shipper Rate</th>
              <th className="p-4">Status</th>
              <th className="p-4">Assignment</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredLoads.length > 0 ? (
              filteredLoads.map((load) => {
                const company = Array.isArray(load.companies)
                  ? load.companies[0]
                  : load.companies;

                const loadAssignmentOptions = assignmentOptionsByLoad.get(load.id);
                const assignmentOptions = manualAssignment[load.id]
                  ? eligibleVehicles.filter(({ vehicle }) => vehicle.capacity_tonnes !== null && vehicle.capacity_tonnes > 0)
                  : loadAssignmentOptions?.matchingVehicles || [];
                const parsedLoadWeight = Number((load.weight || "").trim().toLowerCase().match(/^(\d+(?:\.\d+)?)/)?.[1]);

                return (
                  <tr
                    key={load.id}
                    className="border-t border-slate-700 hover:bg-slate-900"
                  >
                    <td className="p-4 font-medium">
                      {company?.company_name || "Unknown Shipper"}
                    </td>

                    <td className="p-4">
                      <div className="min-w-40">
                        <p>{load.pickup_city}</p>
                        <p className="text-xs text-slate-400">
                          to {load.drop_city}
                        </p>
                        {load.shipper_name ? <p className="mt-2 text-xs text-amber-300">Shipper: {load.shipper_name}</p> : null}
                        {load.shipper_contact_person ? <p className="text-xs text-slate-300">Contact: {load.shipper_contact_person} • {load.shipper_mobile || "—"}</p> : null}
                        {load.booking_reference ? <p className="text-xs text-slate-500">Ref: {load.booking_reference}</p> : null}
                      </div>
                    </td>

                    <td className="p-4">{load.material_type || "N/A"}</td>
                    <td className="p-4">{load.truck_type || "N/A"}</td>

                    <td className="p-4">
                      {load.pickup_date
                        ? new Date(load.pickup_date).toLocaleDateString("en-IN")
                        : "N/A"}
                    </td>

                    <td className="p-4">
                      <RateEditor
                        loadId={load.id}
                        currentRate={load.company_rate}
                        assigned={Boolean(load.assigned_to || load.assigned_transporter_id)}
                        negotiationStatus={load.rate_negotiation_status}
                        companyLinked={Boolean(load.company_id)}
                      />

                      {load.rate_negotiation_status === "company_offered" && (
                        <div className="mt-3 space-y-2 rounded-lg border border-yellow-500/30 bg-slate-950 p-3">
                          <p className="text-xs font-semibold text-yellow-400">
                            Shipper Offer: ₹{load.company_offer_rate?.toLocaleString("en-IN")}
                          </p>
                          <button
                            type="button"
                            onClick={async () => {
                              const result = await adminRespondToCompanyOffer(load.id, "accept");
                              alert(result.message);
                              if (result.success) router.refresh();
                            }}
                            className="w-full rounded-md bg-green-600 px-3 py-2 text-xs font-bold text-white"
                          >
                            Accept Offer
                          </button>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={counterRates[load.id] || ""}
                            onChange={(event) =>
                              setCounterRates((current) => ({
                                ...current,
                                [load.id]: event.target.value,
                              }))
                            }
                            placeholder="Enter counter rate"
                            className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const rate = Number(counterRates[load.id]);
                              if (!Number.isFinite(rate) || rate <= 0) {
                                alert("Enter a valid counter rate.");
                                return;
                              }
                              const result = await adminRespondToCompanyOffer(load.id, "counter", rate);
                              alert(result.message);
                              if (result.success) {
                                setCounterRates((current) => ({ ...current, [load.id]: "" }));
                                router.refresh();
                              }
                            }}
                            className="w-full rounded-md bg-yellow-500 px-3 py-2 text-xs font-bold text-slate-950"
                          >
                            Send Counter Rate
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const result = await adminRespondToCompanyOffer(load.id, "reject");
                              alert(result.message);
                              if (result.success) router.refresh();
                            }}
                            className="w-full rounded-md border border-red-500/60 px-3 py-2 text-xs font-semibold text-red-400"
                          >
                            Reject Offer
                          </button>
                        </div>
                      )}
                    </td>

                    <td className="p-4">
                      <span className="rounded-full bg-slate-800 px-3 py-1 text-sm">
                        {load.status}
                      </span>
                      {(load.assigned_to || load.driver_response === "rejected") && (
                        <p className="mt-2 text-xs text-yellow-400">
                          Driver Response: {(load.driver_response || "pending").replaceAll("_", " ")}
                        </p>
                      )}
                    </td>

                    <td className="p-4">
                      {load.assigned_to ? (
  <div className="min-w-[170px] space-y-1">
    <p className="text-sm font-semibold text-green-400">
      {load.assignedDriver?.full_name || "Driver Assigned"}
    </p>
    <p className="text-xs text-slate-300">
      {load.assignedVehicle?.registration_number || load.assignedTransporterVehicle?.registration_number || "Vehicle details unavailable"}
    </p>
    {(load.assignedVehicle || load.assignedTransporterVehicle) && (
      <p className="text-xs text-slate-500">
        {load.assignedVehicle?.vehicle_type || load.assignedTransporterVehicle?.vehicle_type} · {load.assignedVehicle?.capacity_tonnes ?? load.assignedTransporterVehicle?.capacity_tonnes ?? "N/A"} T
        {load.assignedTransporterVehicle ? " · Transporter Fleet" : ""}
      </p>
    )}
  </div>
) : load.assigned_transporter_id ? (
  <div className="min-w-[170px] space-y-1">
    <p className="text-sm font-semibold text-sky-300">Sent to Transporter</p>
    <p className="text-xs text-slate-400">Waiting for Transporter to select its fleet vehicle and Driver.</p>
  </div>
) : load.status !== "pending" ? (
  <span className="text-sm text-slate-400">{load.status}</span>
) : (
  <div className="min-w-[230px] space-y-2">
    <div className="flex gap-1">
      <button
        type="button"
        onClick={() => {
          setManualAssignment((current) => ({ ...current, [load.id]: false }));
          setSelectedVehicles((current) => ({ ...current, [load.id]: "" }));
        }}
        className={`flex-1 rounded px-2 py-1 text-[11px] font-semibold ${
          !manualAssignment[load.id]
            ? "bg-yellow-500 text-slate-950"
            : "border border-slate-700 text-slate-300"
        }`}
      >
        Smart Match
      </button>
      <button
        type="button"
        onClick={() => {
          setManualAssignment((current) => ({ ...current, [load.id]: true }));
          setSelectedVehicles((current) => ({ ...current, [load.id]: "" }));
        }}
        className={`flex-1 rounded px-2 py-1 text-[11px] font-semibold ${
          manualAssignment[load.id]
            ? "bg-orange-500 text-slate-950"
            : "border border-slate-700 text-slate-300"
        }`}
      >
        Manual Compatible
      </button>
    </div>

    {manualAssignment[load.id] && (
      <p className="text-[11px] text-orange-300">
        Manual review: verify vehicle suitability before assigning.
      </p>
    )}

    <p className="text-[11px] text-slate-500">Direct assignment: Individual Driver. To use a Transporter, send the order to their account below.</p>
    <label className="block text-[11px] text-slate-400">Final Individual Driver payout (₹)
      <input type="number" min="0.01" max={load.final_company_rate ? load.final_company_rate - 0.01 : undefined} step="0.01" value={directPayoutRates[load.id] || ""} onChange={event => setDirectPayoutRates(current => ({ ...current, [load.id]: event.target.value }))} disabled={load.rate_negotiation_status !== "agreed" || !load.final_company_rate || assigningLoadId === load.id} placeholder="Set Driver payout rate" className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white" />
    </label>

    <select
      value={selectedVehicles[load.id] || ""}
      onChange={(event) =>
        setSelectedVehicles((current) => ({
          ...current,
          [load.id]: event.target.value,
        }))
      }
      disabled={load.rate_negotiation_status !== "agreed" || !load.final_company_rate || assignmentOptions.length === 0 || assigningLoadId === load.id}
      className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white disabled:opacity-50"
    >
      <option value="">
        {load.rate_negotiation_status !== "agreed" || !load.final_company_rate
          ? "Final rate agreement required"
          : assignmentOptions.length === 0
            ? "No feasible driver / vehicle"
            : manualAssignment[load.id]
              ? "Select compatible vehicle"
              : "Select matching driver"}
      </option>
      {assignmentOptions.map(({ driver, vehicle }) => (
        <option key={`${driver.user_id}-${vehicle.id}`} value={`${driver.user_id}|${vehicle.id}`}>
          {(driver.profiles?.full_name || "Driver") + " - " + vehicle.registration_number + " - " + vehicle.vehicle_type + " (" + vehicle.capacity_tonnes + " T)" + (Number.isFinite(parsedLoadWeight) && (vehicle.capacity_tonnes || 0) < parsedLoadWeight ? " - BELOW LOAD WEIGHT" : "") + (driver.availability === true ? "" : " - Unavailable")}
        </option>
      ))}
    </select>

    <button
      type="button"
      disabled={assigningLoadId === load.id || !directPayoutRates[load.id]}
      onClick={async () => {
        if (load.rate_negotiation_status !== "agreed" || !load.final_company_rate || load.final_company_rate <= 0) {
          alert("Final Shipper rate agreement is required before assignment.");
          return;
        }
        const [driverUserId, vehicleId] = (selectedVehicles[load.id] || "").split("|");
        if (!driverUserId || !vehicleId) {
          alert(assignmentOptions.length === 0
            ? "No approved vehicle has sufficient capacity for this load. Check vehicle approval, load weight and capacity."
            : "Please select a driver and vehicle first.");
          return;
        }
        const payoutRate = Number(directPayoutRates[load.id]);
        if (!Number.isFinite(payoutRate) || payoutRate <= 0 || !load.final_company_rate || payoutRate >= load.final_company_rate) {
          alert("Enter a positive Individual Driver payout rate below the final Shipper rate.");
          return;
        }
        const selectedVehicle = assignmentOptions.find(({ driver, vehicle }) => driver.user_id === driverUserId && vehicle.id === vehicleId)?.vehicle;
        const capacityOverride = Boolean(manualAssignment[load.id] && selectedVehicle && Number.isFinite(parsedLoadWeight) && selectedVehicle.capacity_tonnes !== null && selectedVehicle.capacity_tonnes < parsedLoadWeight);
        if (capacityOverride) {
          const confirmed = window.confirm("WARNING: Selected vehicle capacity is " + selectedVehicle?.capacity_tonnes + " T, but this load is " + parsedLoadWeight + " T. This exceeds the approved vehicle capacity. Continue only if you have independently verified its safe and legal carrying capacity. Continue with override?");
          if (!confirmed) return;
        }
        setAssigningLoadId(load.id);
        try {
          const result = await assignDriverToLoad(
            load.id,
            driverUserId,
            vehicleId,
            manualAssignment[load.id] === true,
            "driver",
            undefined,
            capacityOverride,
            payoutRate
          );
          alert(result.message);
          if (result.success) {
            setSelectedVehicles((current) => ({ ...current, [load.id]: "" }));
            router.refresh();
          }
        } catch {
          alert("Assignment failed. Please try again.");
        } finally {
          setAssigningLoadId(null);
        }
      }}
      className="w-full rounded-md bg-yellow-500 px-3 py-2 text-xs font-bold text-slate-950 disabled:opacity-40"
    >
      {assigningLoadId === load.id ? "Assigning..." : "Assign Driver"}
    </button>
    <TransporterFleetLoadAssignment loadId={load.id} rateAgreed={load.rate_negotiation_status === "agreed" && Boolean(load.final_company_rate && load.final_company_rate > 0)} companyRate={load.final_company_rate} transporters={transporters} />
  </div>
)}
                    </td>

                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => setSelectedLoad(load)}
                        className="whitespace-nowrap rounded-md border border-yellow-500 px-3 py-2 text-xs font-semibold text-yellow-400 hover:bg-yellow-500 hover:text-slate-950"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={9} className="p-8 text-center text-slate-400">
                  {loads.length === 0
                    ? "No transport orders received yet."
                    : "No matching orders found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedLoad && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setSelectedLoad(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-yellow-400">
                Transport Order Details
              </h2>

              <button
                type="button"
                onClick={() => setSelectedLoad(null)}
                className="rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close details"
              >
                X
              </button>
            </div>

            <div className="space-y-4">
              {[
                { label: "Order ID", value: selectedLoad.id },
                {
                  label: "Shipper",
                  value: (Array.isArray(selectedLoad.companies)
                    ? selectedLoad.companies[0]?.company_name
                    : selectedLoad.companies?.company_name) || "N/A",
                },
                { label: "Pickup City", value: selectedLoad.pickup_city },
                { label: "Destination", value: selectedLoad.drop_city },
                { label: "Material", value: selectedLoad.material_type },
                { label: "Truck Type", value: selectedLoad.truck_type },
                { label: "Weight", value: selectedLoad.weight },
                { label: "Pickup Date", value: selectedLoad.pickup_date },
                {
                  label: "Initial Quote",
                  value: selectedLoad.company_rate !== null
                    ? `INR ${selectedLoad.company_rate.toLocaleString("en-IN")}`
                    : "Not Set",
                },
                {
                  label: "Shipper Offer",
                  value: selectedLoad.company_offer_rate !== null
                    ? `INR ${selectedLoad.company_offer_rate.toLocaleString("en-IN")}`
                    : "No Active Offer",
                },
                {
                  label: "Final Agreed Rate",
                  value: selectedLoad.final_company_rate !== null
                    ? `INR ${selectedLoad.final_company_rate.toLocaleString("en-IN")}`
                    : "Not Agreed",
                },
                {
                  label: "Negotiation Status",
                  value: selectedLoad.rate_negotiation_status.replaceAll("_", " "),
                },
                { label: "Status", value: selectedLoad.status.replaceAll("_", " ") },
                {
                  label: "Driver Response",
                  value: !selectedLoad.assigned_to && selectedLoad.driver_response === "rejected"
                    ? "Rejected - Awaiting Reassignment"
                    : selectedLoad.assigned_to
                      ? (selectedLoad.driver_response || "pending").replaceAll("_", " ")
                      : "Not Assigned",
                },
                {
                  label: "Response Time",
                  value: selectedLoad.driver_response_at
                    ? new Date(selectedLoad.driver_response_at).toLocaleString("en-IN")
                    : "N/A",
                },
                {
                  label: "Assignment",
                  value: selectedLoad.assigned_to
                    ? "Driver Assigned"
                    : selectedLoad.assigned_transporter_id
                      ? "Assigned to Transporter · Awaiting fleet selection"
                      : "Not Assigned",
                },
                              {
                  label: "Assigned Driver",
                  value: selectedLoad.assignedDriver?.full_name || "Not Assigned",
                },
                {
                  label: "Driver Phone",
                  value: selectedLoad.assignedDriver?.phone || "N/A",
                },
                {
                  label: "Vehicle Number",
                  value: selectedLoad.assignedVehicle?.registration_number || selectedLoad.assignedTransporterVehicle?.registration_number || "N/A",
                },
                {
                  label: "Vehicle Type & Capacity",
                  value: selectedLoad.assignedVehicle
                    ? `${selectedLoad.assignedVehicle.vehicle_type} - ${selectedLoad.assignedVehicle.capacity_tonnes ?? "N/A"} T`
                    : selectedLoad.assignedTransporterVehicle
                      ? `${selectedLoad.assignedTransporterVehicle.vehicle_type} - ${selectedLoad.assignedTransporterVehicle.capacity_tonnes ?? "N/A"} T (Transporter Fleet)`
                      : "N/A",
                },].map((item) => (
                <div
                  key={item.label}
                  className="border-b border-slate-700 pb-3"
                >
                  <p className="text-xs text-slate-400">{item.label}</p>
                  <p className="mt-1 break-words text-sm font-medium text-white">
                    {item.value || "Not provided"}
                  </p>
                </div>
              ))}
            </div>

            <section className="mt-6 rounded-xl border border-yellow-500/30 bg-slate-950 p-4">
              <h3 className="mb-4 font-bold text-yellow-400">Rate Negotiation History</h3>
              {selectedLoad.negotiationHistory.length > 0 ? (
                <div className="space-y-3">
                  {selectedLoad.negotiationHistory.map((event) => (
                    <div key={event.id} className="border-l-2 border-yellow-500/50 pl-3">
                      <p className="text-sm font-semibold text-white">
                        {event.actor_role.toUpperCase()} — {event.event_type.replaceAll("_", " ")}
                      </p>
                      {event.offered_rate !== null && (
                        <p className="mt-1 text-sm text-yellow-400">
                          INR {event.offered_rate.toLocaleString("en-IN")}
                        </p>
                      )}
                      {event.message && <p className="mt-1 text-sm text-slate-300">{event.message}</p>}
                      <p className="mt-1 text-xs text-slate-500">
                        Round {event.round_no} · {new Date(event.created_at).toLocaleString("en-IN")}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">No negotiation history recorded for this order.</p>
              )}
            </section>

            <button
              type="button"
              onClick={() => setSelectedLoad(null)}
              className="mt-6 w-full rounded-lg bg-yellow-500 px-4 py-3 font-bold text-slate-950 hover:bg-yellow-400"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
