"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { resubmitLoadInsurance } from "./actions";

type InsuranceRecord = {
  load_id: string;
  pickup_city: string;
  drop_city: string;
  pickup_date: string | null;
  verification_status: string;
  admin_note: string | null;
  insurer_name: string;
  policy_number: string;
};

export default function CompanyInsurance({ records }: { records: InsuranceRecord[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, string>>({});

  async function submit(loadId: string, formData: FormData) {
    setBusyId(loadId);
    setMessages((current) => ({ ...current, [loadId]: "" }));
    try {
      const result = await resubmitLoadInsurance(loadId, formData);
      setMessages((current) => ({ ...current, [loadId]: result.message }));
      if (result.success) router.refresh();
    } catch {
      setMessages((current) => ({ ...current, [loadId]: "Insurance upload failed. Please retry." }));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-[#d4af57]/30 bg-[#10233b] p-6">
      <h3 className="text-xl font-bold text-[#d4af57]">Goods-in-Transit Insurance</h3>
      <p className="mt-2 text-sm text-gray-300">Insurance upload is optional. If you choose to submit a policy, invoice value and insured value must match, and the policy must cover the pickup date. Orders and dispatch are not blocked if insurance is not submitted.</p>
      {records.length === 0 ? (
        <p className="mt-4 text-sm text-gray-400">No insurance document submitted. This is optional; your order can continue without it.</p>
      ) : (
        <div className="mt-4 grid gap-4">
          {records.map((record) => (
            <article key={record.load_id} className="rounded-xl border border-white/10 bg-[#071426] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{record.pickup_city} → {record.drop_city}</p>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${record.verification_status === "verified" ? "bg-green-500/15 text-green-300" : record.verification_status === "rejected" ? "bg-red-500/15 text-red-300" : "bg-yellow-500/15 text-yellow-200"}`}>{record.verification_status === "not_submitted" ? "Optional · Not submitted" : record.verification_status}</span>
              </div>
              <p className="mt-2 text-xs text-gray-400">Load ID: {record.load_id.slice(0, 8)} · Pickup: {record.pickup_date || "Not set"}</p>
              {(record.verification_status === "rejected" || record.verification_status === "not_submitted") && (
                <>
                  {record.verification_status === "rejected" && <p className="mt-3 rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">Admin note: {record.admin_note || "Please review your insurance details and resubmit."}</p>}
                  {record.verification_status === "not_submitted" && <p className="mt-3 text-sm text-yellow-200">Insurance is optional. Upload a policy only if you have one and want HK LOADX Admin to verify it.</p>}
                  <form action={(formData) => submit(record.load_id, formData)} className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div><label className="text-xs text-gray-300">Insurer Name *</label><input name="insurer_name" required defaultValue={record.insurer_name} className="mt-1 w-full rounded-lg border border-white/20 bg-[#10233b] p-2 text-sm text-white" /></div>
                    <div><label className="text-xs text-gray-300">Policy Number *</label><input name="policy_number" required defaultValue={record.policy_number} className="mt-1 w-full rounded-lg border border-white/20 bg-[#10233b] p-2 text-sm text-white" /></div>
                    <div><label className="text-xs text-gray-300">Invoice Value (₹) *</label><input name="invoice_value" type="number" min="0.01" step="0.01" required className="mt-1 w-full rounded-lg border border-white/20 bg-[#10233b] p-2 text-sm text-white" /></div>
                    <div><label className="text-xs text-gray-300">Insured Value (₹) *</label><input name="insured_value" type="number" min="0.01" step="0.01" required className="mt-1 w-full rounded-lg border border-white/20 bg-[#10233b] p-2 text-sm text-white" /></div>
                    <div><label className="text-xs text-gray-300">Policy Start Date *</label><input name="policy_start_date" type="date" required className="mt-1 w-full rounded-lg border border-white/20 bg-[#10233b] p-2 text-sm text-white" /></div>
                    <div><label className="text-xs text-gray-300">Policy Expiry Date *</label><input name="policy_expiry_date" type="date" required min={record.pickup_date || undefined} className="mt-1 w-full rounded-lg border border-white/20 bg-[#10233b] p-2 text-sm text-white" /></div>
                    <label className="flex items-center gap-2 text-sm text-gray-300 sm:col-span-2"><input type="checkbox" name="theft_cover" value="yes" /> Policy includes theft cover</label>
                    <div className="sm:col-span-2"><label className="text-xs text-gray-300">Updated Policy Document (PDF/JPG/PNG/WEBP, max 10 MB) *</label><input name="policy_document" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" required className="mt-1 block w-full text-sm text-gray-300 file:mr-3 file:rounded-lg file:border-0 file:bg-[#d4af57] file:px-3 file:py-2 file:font-semibold file:text-[#071426]" /></div>
                    <button type="submit" disabled={busyId === record.load_id} className="rounded-lg bg-[#d4af57] px-4 py-3 text-sm font-bold text-[#071426] disabled:opacity-50 sm:col-span-2">{busyId === record.load_id ? "Uploading..." : record.verification_status === "rejected" ? "Resubmit Insurance" : "Submit Insurance"}</button>
                  </form>
                  {messages[record.load_id] && <p role="status" className="mt-3 text-sm text-yellow-200">{messages[record.load_id]}</p>}
                </>
              )}
              {record.verification_status === "pending" && <p className="mt-3 text-sm text-yellow-200">Your insurance is awaiting Admin verification.</p>}
              {record.verification_status === "verified" && <p className="mt-3 text-sm text-green-300">Insurance verified by HK LOADX Admin.</p>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
