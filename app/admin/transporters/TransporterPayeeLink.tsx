"use client";

import { useState, useTransition } from "react";
import { linkTransporterPayee } from "./payee-actions";

type Payee = { id: string; transporter_name: string; is_active: boolean; transporter_id: string | null };
export default function TransporterPayeeLink({ transporterId, businessName, payees }: { transporterId: string; businessName: string; payees: Payee[] }) {
  const [selected, setSelected] = useState(payees.find(p => p.transporter_id === transporterId)?.id || "");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const eligible = payees.filter(p => p.is_active && (!p.transporter_id || p.transporter_id === transporterId) && p.transporter_name.trim().toLowerCase() === businessName.trim().toLowerCase());
  const linked = payees.find(p => p.transporter_id === transporterId);
  function submit() {
    if (!selected) return;
    startTransition(async () => {
      const result = await linkTransporterPayee(transporterId, selected);
      setMessage(result.message);
    });
  }
  return <div className="mt-4 rounded-lg border border-slate-700 bg-slate-950 p-3">
    <p className="text-sm font-semibold text-slate-200">Verified payout account</p>
    {linked ? <p className="mt-1 text-xs text-emerald-300">Linked: {linked.transporter_name} · {linked.id.slice(0, 8)}</p> : <p className="mt-1 text-xs text-amber-300">No payout account linked yet.</p>}
    <div className="mt-2 flex flex-wrap gap-2">
      <select value={selected} onChange={e => setSelected(e.target.value)} className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-900 p-2 text-sm text-white">
        <option value="">Select matching active payout account</option>
        {eligible.map(p => <option key={p.id} value={p.id}>{p.transporter_name} · {p.id.slice(0, 8)}</option>)}
      </select>
      <button type="button" disabled={!selected || pending || selected === linked?.id} onClick={submit} className="rounded bg-yellow-500 px-3 py-2 text-xs font-bold text-slate-950 disabled:opacity-40">{pending ? "Saving..." : "Link account"}</button>
    </div>
    {message && <p role="status" className="mt-2 text-xs text-slate-300">{message}</p>}
  </div>;
}
