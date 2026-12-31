"use client";
import { useState, useTransition } from "react";
import { assignTransporterFleetDriver } from "./actions";
type Vehicle = { id: string; registration_number: string; assigned_driver_id: string | null };
type Driver = { id: string; licence_number: string; full_name?: string };
export default function TransporterFleetAssignment({ enabled, vehicles, drivers }: { enabled: boolean; vehicles: Vehicle[]; drivers: Driver[] }) {
  const [vehicleId, setVehicleId] = useState("");
  const [driverId, setDriverId] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();
  const selectedVehicle = vehicles.find(vehicle => vehicle.id === vehicleId);
  function submit(formData: FormData) { setMessage(""); startTransition(async () => { const result = await assignTransporterFleetDriver(formData); setSuccess(result.success); setMessage(result.message); }); }
  if (!vehicles.length || !drivers.length) return <p className="mt-3 text-sm text-slate-400">Default Driver assignment is available when an approved fleet vehicle is available and an approved Driver is registered under your Transporter account. Vehicles already assigned to active orders stay locked.</p>;
  return <form action={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
    <label className="text-sm text-slate-200">Approved Vehicle<select name="vehicle_id" required value={vehicleId} onChange={e => setVehicleId(e.target.value)} disabled={!enabled || pending} className="mt-1 w-full rounded-lg border border-slate-600 bg-[#071426] px-3 py-3 text-white"><option value="">Select vehicle</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.registration_number}{v.assigned_driver_id ? " · Driver assigned" : ""}</option>)}</select></label>
    <label className="text-sm text-slate-200">Fleet Driver<select name="driver_id" required value={driverId} onChange={e => setDriverId(e.target.value)} disabled={!enabled || pending} className="mt-1 w-full rounded-lg border border-slate-600 bg-[#071426] px-3 py-3 text-white"><option value="">Select Driver</option>{drivers.map(d => <option key={d.id} value={d.id}>{d.full_name ? `${d.full_name} · ${d.licence_number}` : d.licence_number}</option>)}</select></label>
    {selectedVehicle?.assigned_driver_id && selectedVehicle.assigned_driver_id !== driverId && <p className="text-sm text-amber-300 sm:col-span-2">This vehicle already has a Driver assigned. A reassignment workflow is not enabled yet.</p>}
    {message && <p role="status" className={success ? "text-sm text-emerald-300 sm:col-span-2" : "text-sm text-red-300 sm:col-span-2"}>{message}</p>}
    <button type="submit" disabled={!enabled || pending || !vehicleId || !driverId || Boolean(selectedVehicle?.assigned_driver_id && selectedVehicle.assigned_driver_id !== driverId)} className="rounded-lg bg-[#d4af57] px-4 py-3 font-bold text-[#071426] disabled:opacity-50 sm:col-span-2">{pending ? "Assigning..." : "Assign Driver"}</button>
  </form>;
}