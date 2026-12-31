"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { assignTransporterLoadToFleet } from "./actions";

type AssignedOrder = {
  id: string;
  pickup_city: string;
  drop_city: string;
  material_type: string | null;
  truck_type: string | null;
  weight: string | null;
  pickup_date: string | null;
  final_transporter_rate: number | null;
};

type FleetVehicle = {
  id: string;
  registration_number: string;
  vehicle_type: string;
  capacity_tonnes: number | null;
};

type LinkedDriver = { id: string; licence_number: string; full_name?: string };

export default function TransporterOrderAssignment({
  orders,
  vehicles,
  drivers,
}: {
  orders: AssignedOrder[];
  vehicles: FleetVehicle[];
  drivers: LinkedDriver[];
}) {
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [selectedDrivers, setSelectedDrivers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const router = useRouter();

  function compatibleVehicles(order: AssignedOrder) {
    const weightText = (order.weight || "").trim().toLowerCase();
    const weightMatch = weightText.match(/^([0-9]+(?:\.[0-9]+)?)[ ]*(?:t|ton|tons|tonne|tonnes)?$/);
    if (!weightMatch || !order.truck_type) return [];
    const requiredTonnes = Number(weightMatch[1]);
    if (!Number.isFinite(requiredTonnes) || requiredTonnes <= 0) return [];
    return vehicles.filter(vehicle =>
      vehicle.capacity_tonnes !== null &&
      vehicle.capacity_tonnes >= requiredTonnes &&
      vehicle.vehicle_type.trim().toLowerCase() === order.truck_type!.trim().toLowerCase()
    );
  }

  async function assign(orderId: string) {
    const vehicleId = selected[orderId];
    const driverId = selectedDrivers[orderId];
    if (!vehicleId || !driverId) {
      alert("Select a compatible approved vehicle and one of your approved Drivers registered under your Transporter account.");
      return;
    }
    setBusy(orderId);
    try {
      const result = await assignTransporterLoadToFleet(orderId, vehicleId, driverId);
      alert(result.message);
      if (result.success) {
        setSelected(current => ({ ...current, [orderId]: "" }));
        setSelectedDrivers(current => ({ ...current, [orderId]: "" }));
        router.refresh();
      }
    } catch {
      alert("Fleet assignment failed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-sky-800/50 bg-[#10233b] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-bold text-sky-200">Orders from HK LOADX</h3>
        <span className="rounded-full border border-sky-700 px-3 py-1 text-xs text-sky-200">{orders.length} awaiting fleet assignment</span>
      </div>
      <p className="mt-2 text-sm text-slate-400">Choose a compatible approved vehicle and one of your approved Drivers registered under your Transporter account. The selected Driver will receive the order to accept or reject.</p>
      {!orders.length ? (
        <p className="mt-4 rounded-xl border border-slate-700 bg-[#071426] p-4 text-sm text-slate-400">No new HK LOADX orders are waiting for your fleet assignment.</p>
      ) : (
        <div className="mt-4 grid gap-4">
          {orders.map(order => {
            const matchingVehicles = compatibleVehicles(order);
            return (
              <article key={order.id} className="rounded-xl border border-slate-700 bg-[#071426] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-white">{order.pickup_city} → {order.drop_city}</p>
                    <p className="mt-1 text-xs text-slate-400">{order.material_type || "Material"} · {order.truck_type || "Truck type"} · {order.weight || "Weight pending"}</p>
                    <p className="mt-1 text-xs text-slate-400">Pickup: {order.pickup_date || "To be confirmed"}</p>
                  <p className="mt-2 text-sm font-semibold text-[#d4af57]">Your payout rate: {order.final_transporter_rate ? "₹" + order.final_transporter_rate.toLocaleString("en-IN") : "Awaiting Admin rate"}</p>
                  </div>
                  </div>
                {!matchingVehicles.length && (
                  <p className="mt-3 text-xs text-amber-300">No approved vehicle matches this order’s truck type and weight. Check the vehicle details or contact Admin if the load information needs review.</p>
                )}
                <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <select
                    value={selected[order.id] || ""}
                    onChange={event => setSelected(current => ({ ...current, [order.id]: event.target.value }))}
                    disabled={busy === order.id || !matchingVehicles.length}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-white"
                  >
                    <option value="">{matchingVehicles.length ? "Select compatible approved vehicle" : "No compatible approved vehicle"}</option>
                    {matchingVehicles.map(vehicle => (
                      <option key={vehicle.id} value={vehicle.id}>{vehicle.registration_number} · {vehicle.vehicle_type} · {vehicle.capacity_tonnes}T</option>
                    ))}
                  </select>
                  <select
                    value={selectedDrivers[order.id] || ""}
                    onChange={event => setSelectedDrivers(current => ({ ...current, [order.id]: event.target.value }))}
                    disabled={busy === order.id || !drivers.length}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-white"
                  >
                    <option value="">{drivers.length ? "Select your approved fleet Driver" : "No approved Drivers registered under your Transporter account"}</option>
                    {drivers.map(driver => <option key={driver.id} value={driver.id}>{driver.full_name ? `${driver.full_name} · ${driver.licence_number}` : driver.licence_number}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => assign(order.id)}
                    disabled={!selected[order.id] || !selectedDrivers[order.id] || busy === order.id || !matchingVehicles.length}
                    className="rounded-lg bg-[#d4af57] px-5 py-3 text-sm font-bold text-[#071426] disabled:opacity-40"
                  >
                    {busy === order.id ? "Assigning..." : "Assign to Driver"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
