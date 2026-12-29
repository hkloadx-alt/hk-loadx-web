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
  final_company_rate: number | null;
};

type FleetVehicle = {
  id: string;
  registration_number: string;
  vehicle_type: string;
  capacity_tonnes: number | null;
};

type LinkedDriver = { id: string; licence_number: string };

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
  const availableVehicles = vehicles.filter(v => v.capacity_tonnes !== null && v.capacity_tonnes > 0);

  async function assign(orderId: string) {
    const vehicleId = selected[orderId];
    const driverId = selectedDrivers[orderId];
    if (!vehicleId || !driverId) {
      alert("Select an available approved vehicle and one of your accepted linked Drivers.");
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
      <p className="mt-2 text-sm text-slate-400">Choose one of your available approved vehicles and one of your accepted linked Drivers. The selected Driver will receive the order to accept or reject.</p>
      {!orders.length ? (
        <p className="mt-4 rounded-xl border border-slate-700 bg-[#071426] p-4 text-sm text-slate-400">No new HK LOADX orders are waiting for your fleet assignment.</p>
      ) : (
        <div className="mt-4 grid gap-4">
          {orders.map(order => (
            <article key={order.id} className="rounded-xl border border-slate-700 bg-[#071426] p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-white">{order.pickup_city} → {order.drop_city}</p>
                  <p className="mt-1 text-xs text-slate-400">{order.material_type || "Material"} · {order.truck_type || "Truck type"} · {order.weight || "Weight pending"}</p>
                  <p className="mt-1 text-xs text-slate-400">Pickup: {order.pickup_date || "To be confirmed"}</p>
                </div>
                <p className="text-sm font-semibold text-[#d4af57]">{order.final_company_rate ? "₹" + order.final_company_rate.toLocaleString("en-IN") : "Rate pending"}</p>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <select
                  value={selected[order.id] || ""}
                  onChange={event => setSelected(current => ({ ...current, [order.id]: event.target.value }))}
                  disabled={busy === order.id}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-white"
                >
                  <option value="">{availableVehicles.length ? "Select your available approved vehicle" : "No available approved fleet vehicle"}</option>
                  {availableVehicles.map(vehicle => (
                    <option key={vehicle.id} value={vehicle.id}>{vehicle.registration_number} · {vehicle.vehicle_type} · {vehicle.capacity_tonnes}T</option>
                  ))}
                </select>
                <select
                  value={selectedDrivers[order.id] || ""}
                  onChange={event => setSelectedDrivers(current => ({ ...current, [order.id]: event.target.value }))}
                  disabled={busy === order.id}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-white"
                >
                  <option value="">{drivers.length ? "Select your accepted Driver" : "No accepted linked Drivers"}</option>
                  {drivers.map(driver => <option key={driver.id} value={driver.id}>{driver.licence_number}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => assign(order.id)}
                  disabled={!selected[order.id] || !selectedDrivers[order.id] || busy === order.id}
                  className="rounded-lg bg-[#d4af57] px-5 py-3 text-sm font-bold text-[#071426] disabled:opacity-40"
                >
                  {busy === order.id ? "Assigning..." : "Assign to Driver"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
