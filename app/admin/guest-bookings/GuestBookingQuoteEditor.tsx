"use client";

import { useState } from "react";
import { saveGuestBookingQuote } from "./actions";

type Props = {
  bookingId: string;
  companyQuote: number | null;
  driverPayout: number | null;
  disabled: boolean;
};

export default function GuestBookingQuoteEditor({ bookingId, companyQuote, driverPayout, disabled }: Props) {
  const [quote, setQuote] = useState(companyQuote?.toString() ?? "");
  const [payout, setPayout] = useState(driverPayout?.toString() ?? "");
  const [validity, setValidity] = useState("7");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const q = Number(quote);
    const p = Number(payout);
    const days = Number(validity);
    if (!quote.trim() || !payout.trim() || !Number.isFinite(q) || !Number.isFinite(p)) {
      setMessage("Enter both amounts.");
      return;
    }
    setBusy(true);
    const result = await saveGuestBookingQuote(bookingId, q, p, days);
    setBusy(false);
    setMessage(result.message);
  }

  return (
    <form onSubmit={submit} className="mt-5 rounded-xl border border-amber-400/20 bg-slate-950/70 p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="text-xs font-semibold text-slate-400">
          Customer Quote (₹)
          <input type="number" min="1" step="0.01" required value={quote} disabled={disabled || busy}
            onChange={(e) => setQuote(e.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base text-white disabled:opacity-50" />
        </label>
        <label className="text-xs font-semibold text-slate-400">
          Driver Payout (Admin only) (₹)
          <input type="number" min="1" step="0.01" required value={payout} disabled={disabled || busy}
            onChange={(e) => setPayout(e.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base text-white disabled:opacity-50" />
        </label>
        <label className="text-xs font-semibold text-slate-400">
          Quote Validity
          <select value={validity} disabled={disabled || busy} onChange={(e) => setValidity(e.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-base text-white disabled:opacity-50">
            <option value="1">1 day</option><option value="3">3 days</option><option value="7">7 days</option>
            <option value="15">15 days</option><option value="30">30 days</option>
          </select>
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={disabled || busy}
          className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">
          {busy ? "Saving..." : "Save Quote & Payout"}
        </button>
        {disabled && <span className="text-xs text-slate-500">This booking is no longer editable.</span>}
        {message && <p role="status" className="text-sm text-amber-200">{message}</p>}
      </div>
      <p className="mt-3 text-xs text-slate-500">Driver payout is internal and is never displayed to the customer.</p>
    </form>
  );
}
