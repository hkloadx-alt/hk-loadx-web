"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { updateAssignedLoad, updateTripLocation, type TripLocationInput } from "./actions/load";
import { createClient } from "../../lib/supabase/client";

type AssignedLoad = {
  id: string;
  pickup_city: string;
  drop_city: string;
  material_type: string | null;
  truck_type: string | null;
  weight: string | null;
  pickup_date: string | null;
  final_company_rate: number | null;
  status: string;
  driver_response: string | null;
  deliveryProofStatus?: string | null;
  deliveryProofNote?: string | null;
};

export default function AssignedLoads({
  loads,
  userId,
}: {
  loads: AssignedLoad[];
  userId: string;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function handleAction(loadId: string, action: "accept" | "reject" | "start") {
    setBusyId(loadId);
    setMessage("");

    try {
      // The browser permission prompt and first GPS fix happen only after
      // the Driver explicitly taps Start Trip.
      const location = action === "start" ? await getCurrentTripLocation() : undefined;
      const result = await updateAssignedLoad(loadId, action, location);
      setMessage(result.message);

      if (result.success) {
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to update load. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-[#d4af57]/30 bg-[#10233b] p-6">
      <h3 className="text-xl font-bold">My Assigned Loads</h3>
      <p className="mt-1 text-sm text-gray-400">
        Review your assigned transport orders and update their progress.
      </p>

      {message && (
        <p className="mt-4 rounded-lg bg-[#071426] p-3 text-sm text-[#d4af57]" role="status">
          {message}
        </p>
      )}

      {loads.length === 0 ? (
        <p className="mt-5 text-sm text-gray-400">
          No loads assigned to you right now.
        </p>
      ) : (
        <div className="mt-5 grid gap-4">
          {loads.map((load) => (
            <div key={load.id} className="rounded-xl border border-gray-700 bg-[#071426] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold">
                    {load.pickup_city} → {load.drop_city}
                  </p>
                  <p className="mt-1 text-sm text-gray-400">
                    {load.material_type || "Material not specified"} · {load.truck_type || "Truck not specified"}
                  </p>
                </div>
                <span className="rounded-full border border-[#d4af57]/40 px-3 py-1 text-xs capitalize text-[#d4af57]">
                  {load.status.replaceAll("_", " ")}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-gray-500">Weight</p>
                  <p className="mt-1">{load.weight || "N/A"} tonnes</p>
                </div>
                <div>
                  <p className="text-gray-500">Pickup Date</p>
                  <p className="mt-1">{load.pickup_date || "N/A"}</p>
                </div>
                <div>
                  <p className="text-gray-500">Final Agreed Rate</p>
                  <p className="mt-1 text-[#d4af57]">
                    {load.final_company_rate == null ? "Not available" : `₹${load.final_company_rate}`}
                  </p>
                </div>
              </div>

              {load.status === "in_transit" && !load.deliveryProofStatus && (
                <TripLocationTracker loadId={load.id} />
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {load.status === "assigned" && load.driver_response === "pending" && (
                  <>
                    <button
                      disabled={busyId === load.id}
                      onClick={() => handleAction(load.id, "accept")}
                      className="rounded-lg bg-[#d4af57] px-4 py-2 text-sm font-semibold text-[#071426] disabled:opacity-50"
                    >
                      {busyId === load.id ? "Please wait..." : "Accept Load"}
                    </button>
                    <button
                      disabled={busyId === load.id}
                      onClick={() => handleAction(load.id, "reject")}
                      className="rounded-lg border border-red-400/50 px-4 py-2 text-sm text-red-300 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </>
                )}

                {load.status === "accepted" && load.driver_response === "accepted" && (
                  <button
                    disabled={busyId === load.id}
                    onClick={() => handleAction(load.id, "start")}
                    className="rounded-lg bg-[#d4af57] px-4 py-2 text-sm font-semibold text-[#071426] disabled:opacity-50"
                  >
                    {busyId === load.id ? "Getting GPS fix..." : "Start Trip · Share Location"}
                  </button>
                )}

                {load.status === "in_transit" && load.driver_response === "accepted" && (
                  <DeliveryProofForm
                    loadId={load.id}
                    userId={userId}
                    proofStatus={load.deliveryProofStatus || null}
                    adminNote={load.deliveryProofNote || null}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}



function getCurrentTripLocation(): Promise<TripLocationInput> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("This device or browser does not support GPS location."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => resolve({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy_m: position.coords.accuracy,
        heading_deg: position.coords.heading,
        speed_mps: position.coords.speed,
      }),
      (error) => {
        const message = error.code === error.PERMISSION_DENIED
          ? "Location permission denied. Allow location access in your browser settings, then try again."
          : error.code === error.POSITION_UNAVAILABLE
            ? "Device location is unavailable. Turn ON Location Services and try again."
            : "Could not get a GPS fix. Keep Location Services ON and try again.";
        reject(new Error(message));
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  });
}

function TripLocationTracker({ loadId }: { loadId: string }) {
  const [status, setStatus] = useState("Connecting to GPS…");
  const [lastUpdate, setLastUpdate] = useState<string | null>(null);
  const lastSentAt = useRef(0);
  const sending = useRef(false);

  useEffect(() => {
    if (!navigator.geolocation) {
      setStatus("GPS is not supported by this browser.");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setStatus("GPS active · sharing trip location");
        if (Date.now() - lastSentAt.current < 30000 || sending.current) return;

        sending.current = true;
        const location: TripLocationInput = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy_m: position.coords.accuracy,
          heading_deg: position.coords.heading,
          speed_mps: position.coords.speed,
        };

        void updateTripLocation(loadId, location)
          .then((result) => {
            if (result.success) {
              lastSentAt.current = Date.now();
              setLastUpdate(new Date().toLocaleTimeString("en-IN"));
            } else {
              setStatus(result.message);
            }
          })
          .catch(() => setStatus("GPS update failed. Check your connection and location permission."))
          .finally(() => { sending.current = false; });
      },
      (error) => {
        setStatus(error.code === error.PERMISSION_DENIED
          ? "Location permission is blocked. Allow it in browser settings."
          : "GPS signal unavailable. Turn ON device Location Services.");
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [loadId]);

  return (
    <div className="mt-3 rounded-lg border border-emerald-400/20 bg-emerald-950/30 px-3 py-2 text-xs">
      <p className="font-semibold text-emerald-300">{status}</p>
      <p className="mt-1 text-emerald-100/70">
        {lastUpdate ? `Last server update: ${lastUpdate}` : "Waiting for the next GPS update…"}
        {" "}Keep this page open during the trip; mobile browsers may pause location updates in the background.
      </p>
    </div>
  );
}

function DeliveryProofForm({ loadId, userId, proofStatus, adminNote }: {
  loadId: string;
  userId: string;
  proofStatus: string | null;
  adminNote: string | null;
}) {
  const router = useRouter();
  const [receiverName, setReceiverName] = useState("");
  const [receiverMobile, setReceiverMobile] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!photo) return setMessage("Delivery photo is required.");
    const photoTypes = ["image/jpeg", "image/png", "image/webp"];
    const receiptTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    const maxFileSize = 5 * 1024 * 1024;
    if (!photoTypes.includes(photo.type) || photo.size > maxFileSize) {
      return setMessage("Delivery photo must be JPG, PNG or WEBP and maximum 5 MB.");
    }
    if (receipt && (!receiptTypes.includes(receipt.type) || receipt.size > maxFileSize)) {
      return setMessage("Receipt must be PDF, JPG, PNG or WEBP and maximum 5 MB.");
    }
    setBusy(true);
    const supabase = createClient();
    const ext = (file: File) => file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const photoPath = `${userId}/pod/${loadId}/delivery-${crypto.randomUUID()}.${ext(photo)}`;
    const receiptPath = receipt ? `${userId}/pod/${loadId}/receipt-${crypto.randomUUID()}.${ext(receipt)}` : null;
    try {
      const photoUpload = await supabase.storage.from("hkloadx-private-documents").upload(photoPath, photo, { contentType: photo.type, upsert: false });
      if (photoUpload.error) throw new Error(photoUpload.error.message);
      if (receipt && receiptPath) {
        const receiptUpload = await supabase.storage.from("hkloadx-private-documents").upload(receiptPath, receipt, { contentType: receipt.type, upsert: false });
        if (receiptUpload.error) throw new Error(receiptUpload.error.message);
      }
      const { data, error } = await supabase.rpc("driver_submit_delivery_proof", {
        p_load_id: loadId,
        p_delivery_photo_path: photoPath,
        p_receipt_document_path: receiptPath,
        p_receiver_name: receiverName.trim(),
        p_receiver_mobile: receiverMobile.trim(),
      });
      if (error) throw new Error(error.message);
      const result = data as { success?: boolean } | null;
      if (!result?.success) throw new Error("POD submission failed.");
      setMessage("POD submitted. Waiting for Admin verification.");
      router.refresh();
    } catch (error) {
      // The RPC may have committed even if its response was lost.
      // Check the database before deleting uploads so referenced POD files survive.
      const { data: savedProof, error: proofCheckError } = await supabase
        .from("load_delivery_proofs")
        .select("delivery_photo_path, receipt_document_path")
        .eq("load_id", loadId)
        .eq("driver_user_id", userId)
        .maybeSingle();

      if (!proofCheckError) {
        const referencedPaths = new Set(
          [savedProof?.delivery_photo_path, savedProof?.receipt_document_path].filter(
            (path): path is string => Boolean(path)
          )
        );
        const unreferencedPaths = [photoPath, receiptPath].filter(
          (path): path is string => Boolean(path) && !referencedPaths.has(path)
        );

        if (unreferencedPaths.length > 0) {
          await supabase.storage.from("hkloadx-private-documents").remove(unreferencedPaths);
        }
      }

      setMessage(error instanceof Error ? error.message : "POD submission failed.");
    } finally {
      setBusy(false);
    }
  }

  if (proofStatus === "pending") {
    return <p className="text-xs font-semibold text-amber-300">POD submitted · Admin verification pending</p>;
  }
  if (proofStatus === "verified") {
    return <p className="text-xs font-semibold text-emerald-300">POD verified by Admin</p>;
  }

  return (
    <form onSubmit={submit} className="mt-3 w-full rounded-lg border border-amber-400/20 bg-slate-900 p-3">
      <p className="text-sm font-bold text-amber-300">Submit Proof of Delivery (POD)</p>
      {proofStatus === "rejected" && <p className="mt-1 text-xs text-red-300">Admin note: {adminNote || "Please resubmit clear documents."}</p>}
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <input required value={receiverName} onChange={e=>setReceiverName(e.target.value)} placeholder="Receiver full name" className="rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
        <input required value={receiverMobile} onChange={e=>setReceiverMobile(e.target.value)} placeholder="Receiver mobile" className="rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
        <label className="text-xs text-slate-400">Delivery photo (JPG/PNG/WEBP · max 5 MB)
          <input required type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPhoto(e.target.files?.[0] || null)} className="mt-1 block w-full text-xs" />
        </label>
        <label className="text-xs text-slate-400">Signed receipt (optional)
          <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" onChange={e=>setReceipt(e.target.files?.[0] || null)} className="mt-1 block w-full text-xs" />
        </label>
      </div>
      <button type="submit" disabled={busy} className="mt-3 rounded bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-50">{busy ? "Uploading..." : "Submit POD for Verification"}</button>
      {message && <p role="status" className="mt-2 text-xs text-amber-200">{message}</p>}
    </form>
  );
}
