"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { reviewDeliveryProof } from "./actions";

type Proof = {
  load_id: string;
  driver_user_id: string;
  delivery_photo_path: string;
  receipt_document_path: string | null;
  receiver_name: string;
  receiver_mobile: string;
  submitted_at: string;
  verification_status: string;
  admin_note: string | null;
  route: string;
  driverName: string;
  photoUrl: string | null;
  receiptUrl: string | null;
};

export default function DeliveryProofManager({ proofs }: { proofs: Proof[] }) {
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function review(loadId: string, action: "verify" | "reject") {
    setBusyId(loadId);
    setMessage("");
    try {
      const result = await reviewDeliveryProof(loadId, action, notes[loadId] || "");
      setMessage(result.message);
      if (result.success) router.refresh();
    } catch {
      setMessage("POD review failed. Please retry.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mb-8 rounded-xl border border-amber-400/25 bg-slate-900 p-5">
      <h2 className="text-xl font-bold text-amber-300">Delivery Proofs Awaiting Admin Verification</h2>
      <p className="mt-1 text-sm text-slate-400">Verify delivery photo and receiver details before marking the load delivered.</p>
      {message && <p role="status" className="mt-3 text-sm text-amber-200">{message}</p>}
      {proofs.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">No pending delivery proofs.</p>
      ) : (
        <div className="mt-4 grid gap-4">
          {proofs.map((proof) => (
            <article key={proof.load_id} className="rounded-lg border border-slate-700 bg-slate-950 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{proof.route}</p>
                  <p className="mt-1 text-xs text-slate-400">Driver: {proof.driverName} · Load {proof.load_id.slice(0,8)}</p>
                </div>
                <span className="rounded-full border border-amber-400/30 px-3 py-1 text-xs text-amber-300">POD Pending</span>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <p className="text-sm text-slate-300">Receiver: <strong>{proof.receiver_name}</strong></p>
                <p className="text-sm text-slate-300">Mobile: <strong>{proof.receiver_mobile}</strong></p>
              </div>
              <div className="mt-3 flex flex-wrap gap-3 text-sm">
                {proof.photoUrl && <a href={proof.photoUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-amber-300 underline">Open delivery photo</a>}
                {proof.receiptUrl && <a href={proof.receiptUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-amber-300 underline">Open signed receipt</a>}
              </div>
              <p className="mt-2 text-xs text-slate-500">Submitted: {new Date(proof.submitted_at).toLocaleString("en-IN")}</p>
              <textarea value={notes[proof.load_id] || ""} onChange={e=>setNotes(current=>({...current,[proof.load_id]:e.target.value}))} placeholder="Required reason if rejecting" rows={2} className="mt-3 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm text-white" />
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={busyId===proof.load_id} onClick={()=>review(proof.load_id,"verify")} className="rounded bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50">Verify POD & Mark Delivered</button>
                <button type="button" disabled={busyId===proof.load_id || (notes[proof.load_id]||"").trim().length<2} onClick={()=>review(proof.load_id,"reject")} className="rounded border border-red-400/50 px-4 py-2 text-sm font-semibold text-red-300 disabled:opacity-40">Reject POD</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
