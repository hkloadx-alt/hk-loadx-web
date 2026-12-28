"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { reviewLoadInsurance } from "./actions";

type Insurance = {
  load_id: string;
  company_name: string;
  route: string;
  pickup_date: string | null;
  insurer_name: string;
  policy_number: string;
  invoice_value: number;
  insured_value: number;
  policy_start_date: string;
  policy_expiry_date: string;
  theft_cover: boolean;
  verification_status: string;
  admin_note: string | null;
  created_at: string;
  document_url: string | null;
};

export default function InsuranceReviewManager({ documents }: { documents: Insurance[] }) {
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function review(loadId: string, action: "verify" | "reject") {
    const note = (notes[loadId] || "").trim();
    if (action === "reject" && note.length < 2) {
      setMessage("Insurance reject करण्यासाठी reason लिहा.");
      return;
    }
    setBusyId(loadId);
    setMessage("");
    try {
      const result = await reviewLoadInsurance(loadId, action, note);
      setMessage(result.message);
      if (result.success) router.refresh();
    } catch {
      setMessage("Insurance review failed. Please retry.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mb-8 rounded-xl border border-sky-400/25 bg-slate-900 p-5">
      <h2 className="text-xl font-bold text-sky-300">Goods-in-Transit Insurance Review</h2>
      <p className="mt-1 text-sm text-slate-400">Policy, invoice value, insured value and pickup-date validity verify करा. Theft cover policy मध्ये आहे का तेही तपासा.</p>
      {message && <p role="status" className="mt-3 text-sm text-sky-200">{message}</p>}
      {documents.length === 0 ? (
        <p className="mt-4 text-sm text-slate-400">No pending insurance documents.</p>
      ) : (
        <div className="mt-4 grid gap-4">
          {documents.map((doc) => (
            <article key={doc.load_id} className="rounded-lg border border-slate-700 bg-slate-950 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{doc.route}</p>
                  <p className="mt-1 text-xs text-slate-400">{doc.company_name} · Load {doc.load_id.slice(0, 8)}</p>
                </div>
                <span className="rounded-full border border-sky-400/30 px-3 py-1 text-xs text-sky-300">Insurance Pending</span>
              </div>
              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <p>Insurer: <strong>{doc.insurer_name}</strong></p>
                <p>Policy No: <strong>{doc.policy_number}</strong></p>
                <p>Invoice Value: <strong>₹{Number(doc.invoice_value).toLocaleString("en-IN")}</strong></p>
                <p>Insured Value: <strong>₹{Number(doc.insured_value).toLocaleString("en-IN")}</strong></p>
                <p>Policy Period: <strong>{doc.policy_start_date} to {doc.policy_expiry_date}</strong></p>
                <p>Pickup Date: <strong>{doc.pickup_date || "Not set"}</strong></p>
                <p>Theft Cover: <strong>{doc.theft_cover ? "Included" : "Not included / not declared"}</strong></p>
              </div>
              {doc.invoice_value !== doc.insured_value && <p className="mt-3 text-sm font-semibold text-red-300">Invoice and insured values do not match. Verification will be rejected by database.</p>}
              {doc.document_url && <a href={doc.document_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-sky-300 underline">Open insurance policy document</a>}
              <textarea value={notes[doc.load_id] || ""} onChange={(e) => setNotes(current => ({ ...current, [doc.load_id]: e.target.value }))} placeholder="Required reason if rejecting" rows={2} className="mt-3 w-full rounded border border-slate-700 bg-slate-900 p-2 text-sm text-white" />
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={busyId === doc.load_id} onClick={() => review(doc.load_id, "verify")} className="rounded bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50">Verify Insurance</button>
                <button type="button" disabled={busyId === doc.load_id || (notes[doc.load_id] || "").trim().length < 2} onClick={() => review(doc.load_id, "reject")} className="rounded border border-red-400/50 px-4 py-2 text-sm font-semibold text-red-300 disabled:opacity-40">Reject Insurance</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
