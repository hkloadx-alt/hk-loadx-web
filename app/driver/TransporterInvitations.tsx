"use client";

import { useState } from "react";
import { respondToTransporterInvitation } from "../transporter/actions";

type Invitation = { id: string; link_status: string; transporters: { business_name: string } | { business_name: string }[] | null };

export default function TransporterInvitations({ invitations }: { invitations: Invitation[] }) {
  const [items, setItems] = useState(invitations);
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState("");

  async function respond(id: string, decision: "approve" | "reject") {
    setBusyId(id);
    const result = await respondToTransporterInvitation(id, decision);
    setMessage(result.message);
    if (result.success) setItems(current => current.filter(item => item.id !== id));
    setBusyId("");
  }

  return (
    <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
      <h3 className="text-xl font-bold">Transporter Invitations</h3>
      <p className="mt-2 text-sm text-slate-400">Accept only if you agree to work with this Transporter. Your consent is required before the link becomes active.</p>
      {items.length ? <div className="mt-4 space-y-3">{items.map(item => {
        const transporter = Array.isArray(item.transporters) ? item.transporters[0] : item.transporters;
        return <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700 bg-[#071426] p-4">
          <div><p className="font-semibold">{transporter?.business_name || "HK LOADX Transporter"}</p><p className="mt-1 text-xs text-amber-300">Pending your response</p></div>
          <div className="flex gap-2">
            <button disabled={busyId === item.id} onClick={() => respond(item.id, "approve")} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold disabled:opacity-50">Accept</button>
            <button disabled={busyId === item.id} onClick={() => respond(item.id, "reject")} className="rounded-lg border border-red-700 px-4 py-2 text-sm text-red-300 disabled:opacity-50">Decline</button>
          </div>
        </div>;
      })}</div> : <p className="mt-4 text-sm text-slate-400">No pending transporter invitations.</p>}
      {message && <p aria-live="polite" className="mt-3 text-sm text-[#d4af57]">{message}</p>}
    </section>
  );
}
