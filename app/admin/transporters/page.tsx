export const instant = false;

import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import TransporterReviewActions from "./TransporterReviewActions";
import TransporterVehicleReviewActions from "./TransporterVehicleReviewActions";
import TransporterPayeeLink from "./TransporterPayeeLink";

export default async function AdminTransportersPage() {
  const supabase = await createClient();
  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);
  if (authResult.error || !authResult.data.user || adminResult.error || adminResult.data !== true) {
    redirect("/login");
  }

  const { data: transporters, error } = await supabase
    .from("transporters")
    .select("id, business_name, contact_person, email, phone, gstin, address, verification_status, account_status, created_at")
    .order("created_at", { ascending: false });

  const { data: payoutPayees } = await supabase
    .from("transporter_payees")
    .select("id, transporter_name, is_active, transporter_id")
    .order("created_at", { ascending: false });

  const { data: fleetVehicles, error: fleetError } = await supabase
    .from("transporter_vehicles")
    .select("id, transporter_id, vehicle_type, registration_number, capacity_tonnes, verification_status, availability, rc_document_path, vehicle_photo_path, created_at, transporters:transporters!transporter_vehicles_transporter_id_fkey(business_name, contact_person)")
    .order("created_at", { ascending: false });

  const vehiclesWithDocuments = await Promise.all((fleetVehicles || []).map(async vehicle => {
    const [rc, photo] = await Promise.all([
      supabase.storage.from("hkloadx-private-documents").createSignedUrl(vehicle.rc_document_path, 600),
      supabase.storage.from("hkloadx-private-documents").createSignedUrl(vehicle.vehicle_photo_path, 600),
    ]);
    return { ...vehicle, rcUrl: rc.data?.signedUrl || null, photoUrl: photo.data?.signedUrl || null };
  }));

  const pending = (transporters || []).filter(item => item.verification_status === "pending").length;
  const approved = (transporters || []).filter(item => item.verification_status === "approved").length;
  const rejected = (transporters || []).filter(item => item.verification_status === "rejected").length;

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-white sm:p-6">
      <div className="mx-auto max-w-7xl">
        <h1 className="text-3xl font-bold text-yellow-400">Transporter Management</h1>
        <p className="mt-2 text-sm text-slate-400">Review transporter businesses and control fleet account activation.</p>
        {error ? (
          <div className="mt-6 rounded-xl border border-red-700 bg-red-950 p-4 text-red-200">Unable to load transporters: {error.message}</div>
        ) : (
          <>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[{label:"Pending",value:pending},{label:"Approved",value:approved},{label:"Rejected",value:rejected}].map(item => (
                <div key={item.label} className="rounded-xl border border-slate-700 bg-slate-900 p-4">
                  <p className="text-sm text-slate-400">{item.label}</p>
                  <p className="mt-1 text-2xl font-bold text-yellow-400">{item.value}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 space-y-4">
              {(transporters || []).map(item => (
                <article key={item.id} className="rounded-xl border border-slate-700 bg-slate-900 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="text-lg font-bold">{item.business_name}</h2>
                      <p className="mt-1 text-sm text-slate-300">{item.contact_person} · {item.phone}</p>
                      <p className="mt-1 break-all text-sm text-slate-400">{item.email}</p>
                      <p className="mt-2 text-xs text-slate-400">GSTIN: {item.gstin || "Not provided"}</p>
                      <p className="mt-1 text-xs text-slate-400">{item.address}</p>
                      <p className="mt-2 text-xs capitalize text-yellow-400">{item.verification_status} · {item.account_status}</p>
                    </div>
                    <div className="space-y-3"><TransporterReviewActions transporterId={item.id} status={item.verification_status} accountStatus={item.account_status} /><TransporterPayeeLink transporterId={item.id} businessName={item.business_name} payees={payoutPayees || []} /></div>
                  </div>
                </article>
              ))}
              {!transporters?.length && <p className="rounded-xl border border-slate-700 bg-slate-900 p-5 text-sm text-slate-400">No transporter registrations yet.</p>}
            </div>
          </>
        )}
        <section className="mt-10 border-t border-slate-700 pt-8">
          <h2 className="text-2xl font-bold text-yellow-400">Fleet Vehicle Verification</h2>
          <p className="mt-2 text-sm text-slate-400">Review the RC document and vehicle photo. Approved vehicles remain unavailable until driver linking and load assignment are completed.</p>
          {fleetError ? (
            <p className="mt-4 rounded-xl border border-red-700 bg-red-950 p-4 text-sm text-red-200">Unable to load fleet vehicles: {fleetError.message}</p>
          ) : vehiclesWithDocuments.length ? (
            <div className="mt-5 space-y-4">
              {vehiclesWithDocuments.map(vehicle => {
                const transporter = Array.isArray(vehicle.transporters) ? vehicle.transporters[0] : vehicle.transporters;
                return <article key={vehicle.id} className="rounded-xl border border-slate-700 bg-slate-900 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold">{vehicle.registration_number}</h3>
                      <p className="mt-1 text-sm text-slate-300">{vehicle.vehicle_type} · {vehicle.capacity_tonnes ?? "Capacity not provided"} tonnes</p>
                      <p className="mt-1 text-sm text-slate-400">Transporter: {transporter?.business_name || "Unknown"} · {transporter?.contact_person || ""}</p>
                      <p className="mt-2 text-xs capitalize text-yellow-400">Verification: {vehicle.verification_status} · {vehicle.availability ? "Available" : "Unavailable"}</p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-sm">
                      {vehicle.rcUrl ? <a href={vehicle.rcUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-600 px-3 py-2 text-sky-300 underline">View RC (10 min)</a> : <span className="text-red-300">RC unavailable</span>}
                      {vehicle.photoUrl ? <a href={vehicle.photoUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-600 px-3 py-2 text-sky-300 underline">View Vehicle Photo (10 min)</a> : <span className="text-red-300">Photo unavailable</span>}
                    </div>
                  </div>
                  <TransporterVehicleReviewActions vehicleId={vehicle.id} status={vehicle.verification_status} />
                </article>;
              })}
            </div>
          ) : <p className="mt-4 rounded-xl border border-slate-700 bg-slate-900 p-5 text-sm text-slate-400">No transporter fleet vehicles submitted yet.</p>}
        </section>
      </div>
    </main>
  );
}
