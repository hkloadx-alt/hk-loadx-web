"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { assignLoadToTransporter } from "./actions";

type Transporter = {
  id: string;
  business_name: string;
  has_active_payee: boolean;
};

export default function TransporterFleetLoadAssignment({
  loadId,
  rateAgreed,
  transporters,
}: {
  loadId: string;
  rateAgreed: boolean;
  transporters: Transporter[];
}) {
  const [transporterId, setTransporterId] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function assign() {
    if (!rateAgreed) {
      alert("Final company rate agreement is required.");
      return;
    }
    const selected = transporters.find(item => item.id === transporterId);
    if (!selected || !selected.has_active_payee) {
      alert("Select a Transporter with an active Admin-linked payout account.");
      return;
    }
    setBusy(true);
    try {
      const result = await assignLoadToTransporter(loadId, transporterId);
      alert(result.message);
      if (result.success) router.refresh();
    } catch {
      alert("Transporter assignment failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 space-y-2 rounded-md border border-sky-800/70 bg-slate-950 p-2">
      <p className="text-[11px] font-semibold text-sky-300">Assign order to Transporter</p>
      <p className="text-[11px] text-slate-400">Transporter will select its own approved fleet vehicle and linked Driver.</p>
      <select
        value={transporterId}
        onChange={event => setTransporterId(event.target.value)}
        disabled={!rateAgreed || busy}
        className="w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white disabled:opacity-50"
      >
        <option value="">{rateAgreed ? "Select approved Transporter" : "Final rate agreement required"}</option>
        {transporters.map(item => (
          <option key={item.id} value={item.id} disabled={!item.has_active_payee}>
            {item.business_name}{item.has_active_payee ? "" : " · payout mapping required"}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={assign}
        disabled={!rateAgreed || !transporterId || busy || !transporters.some(item => item.id === transporterId && item.has_active_payee)}
        className="w-full rounded-md bg-sky-400 px-3 py-2 text-xs font-bold text-slate-950 disabled:opacity-40"
      >
        {busy ? "Assigning..." : "Send Order to Transporter"}
      </button>
    </div>
  );
}
