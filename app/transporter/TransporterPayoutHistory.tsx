type Payout = {
  payment_id: string;
  amount: number;
  payment_method: string | null;
  transaction_reference: string | null;
  payment_status: string;
  payment_stage: string | null;
  paid_at: string | null;
  created_at: string;
  pickup_city: string | null;
  drop_city: string | null;
};

const money = (value: number) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
export default function TransporterPayoutHistory({ payouts, error }: { payouts: Payout[]; error: string | null }) {
  return <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
    <h3 className="text-xl font-bold">Payout History & Settlements</h3>
    <p className="mt-1 text-sm text-slate-400">Only payouts linked to your verified HK LOADX transporter account are shown.</p>
    {error ? <p className="mt-4 rounded-lg border border-amber-700 bg-amber-950/40 p-3 text-sm text-amber-200">Payout history is temporarily unavailable. Please contact Admin if this continues.</p>
      : payouts.length ? <div className="mt-4 space-y-3">{payouts.map(p => <article key={p.payment_id} className="rounded-xl border border-slate-700 bg-[#071426] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-lg font-bold text-[#d4af57]">{money(p.amount)}</p><p className="mt-1 text-sm text-slate-300">{p.pickup_city || "—"} → {p.drop_city || "—"}</p></div>
          <span className={`rounded-full border px-3 py-1 text-xs capitalize ${p.payment_status === "paid" ? "border-emerald-700 text-emerald-300" : "border-amber-700 text-amber-200"}`}>{p.payment_status}</span>
        </div>
        <div className="mt-3 grid gap-2 text-xs text-slate-400 sm:grid-cols-2">
          <p>Stage: <span className="capitalize text-slate-200">{p.payment_stage || "—"}</span></p>
          <p>Method: <span className="text-slate-200">{p.payment_method || "—"}</span></p>
          <p>UTR: <span className="break-all text-slate-200">{p.transaction_reference || "—"}</span></p>
          <p>Date: <span className="text-slate-200">{new Date(p.paid_at || p.created_at).toLocaleDateString("en-IN")}</span></p>
        </div>
      </article>)}</div>
      : <p className="mt-4 rounded-xl border border-slate-700 bg-[#071426] p-4 text-sm text-slate-400">No transporter payouts recorded yet.</p>}
  </section>;
}
