
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setCompanyRate } from "./actions";

export default function RateEditor({
  loadId,
  currentRate,
  assigned,
  negotiationStatus,
  companyLinked,
}: {
  loadId: string;
  currentRate: number | null;
  assigned: boolean;
  negotiationStatus: string;
  companyLinked: boolean;
}) {
  const router = useRouter();
  const [rate, setRate] = useState(
    currentRate !== null ? String(currentRate) : ""
  );
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    const numericRate = Number(rate);

    if (!rate.trim() || !Number.isFinite(numericRate) || numericRate <= 0) {
      setMessage("Enter a valid rate greater than zero.");
      return;
    }

    if (!companyLinked) {
      setMessage("Link this Shipper to a Shipper account record before sending a quote.");
      return;
    }

    if (assigned) {
      setMessage("Initial quote has already been sent. Use negotiation controls.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const result = await setCompanyRate(loadId, numericRate);
      setMessage(result.message);

      if (result.success) {
        router.refresh();
      }
    } catch {
      setMessage("Unable to save rate. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-w-44 space-y-2">
      {!companyLinked ? (
        <p className="max-w-48 text-xs text-amber-300">Link this Shipper to a Shipper account record from Admin → Guest Bookings before sending a quote.</p>
      ) : null}
      <input
        type="number"
        min="0.01"
        step="0.01"
        value={rate}
        disabled={!companyLinked || assigned || negotiationStatus !== "not_started" || saving}
        onChange={(event) => setRate(event.target.value)}
        placeholder="Enter ₹ rate"
        className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-yellow-400 disabled:opacity-50"
      />

      <button
        type="button"
        onClick={handleSave}
        disabled={!companyLinked || assigned || negotiationStatus !== "not_started" || saving}
        className="w-full rounded-md bg-yellow-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-400 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saving ? "Sending..." : "Send Initial Quote"}
      </button>

      {message && (
        <p className="max-w-48 break-words text-xs text-slate-300">
          {message}
        </p>
      )}
    </div>
  );
}
