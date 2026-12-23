"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { companyRespondToRate } from "./actions";

type NegotiationEvent = {
  id: string;
  actor_role: string;
  event_type: string;
  offered_rate: number | null;
  message: string | null;
  round_no: number;
  created_at: string;
};

export default function CompanyRateNegotiation({
  loadId,
  quote,
  companyOffer,
  finalRate,
  negotiationStatus,
  rounds,
  history,
}: {
  loadId: string;
  quote: number | null;
  companyOffer: number | null;
  finalRate: number | null;
  negotiationStatus: string;
  rounds: number;
  history: NegotiationEvent[];
}) {
  const router = useRouter();
  const [offerRate, setOfferRate] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const canRespond =
    negotiationStatus === "quoted" ||
    negotiationStatus === "admin_countered";

  async function respond(action: "accept" | "offer" | "reject") {
    const numericRate = Number(offerRate);

    if (
      action === "offer" &&
      (!offerRate.trim() || !Number.isFinite(numericRate) || numericRate <= 0)
    ) {
      setNotice("Enter a valid offer rate greater than zero.");
      return;
    }

    setBusy(true);
    setNotice("");

    try {
      const result = await companyRespondToRate(
        loadId,
        action,
        action === "offer" ? numericRate : undefined,
        message
      );

      setNotice(result.message);

      if (result.success) {
        setOfferRate("");
        setMessage("");
        router.refresh();
      }
    } catch {
      setNotice("Unable to submit your response. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const formatRate = (rate: number | null) =>
    rate === null ? "Not available" : `₹${Number(rate).toLocaleString("en-IN")}`;

  return (
    <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
      <h4 className="font-semibold text-[#d4af57]">Rate Negotiation</h4>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-xs text-gray-400">HK LOADX Quote</p>
          <p className="mt-1 font-semibold">{formatRate(quote)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Your Offer</p>
          <p className="mt-1 font-semibold">{formatRate(companyOffer)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Final Agreed Rate</p>
          <p className="mt-1 font-bold text-green-400">{formatRate(finalRate)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Negotiation Status</p>
          <p className="mt-1 font-semibold capitalize text-[#d4af57]">
            {negotiationStatus.replaceAll("_", " ")}
          </p>
          <p className="mt-1 text-xs text-gray-400">Offer rounds: {rounds}/3</p>
        </div>
      </div>

      {canRespond && (
        <div className="space-y-3 rounded-lg border border-[#d4af57]/20 bg-[#10233b] p-4">
          <p className="text-sm text-gray-300">
            Review the HK LOADX quote. You can accept it or submit a counter offer.
          </p>

          <input
            type="number"
            min="0.01"
            step="0.01"
            value={offerRate}
            onChange={(event) => setOfferRate(event.target.value)}
            placeholder="Enter your counter offer (₹)"
            disabled={busy || rounds >= 3}
            className="w-full rounded-md border border-slate-700 bg-[#071426] px-3 py-2 text-sm text-white outline-none focus:border-yellow-400 disabled:opacity-50"
          />

          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Message (optional)"
            rows={2}
            disabled={busy}
            className="w-full rounded-md border border-slate-700 bg-[#071426] px-3 py-2 text-sm text-white outline-none focus:border-yellow-400 disabled:opacity-50"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => respond("accept")}
              className="rounded-md bg-green-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              Accept Quote
            </button>
            <button
              type="button"
              disabled={busy || rounds >= 3}
              onClick={() => respond("offer")}
              className="rounded-md bg-yellow-500 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50"
            >
              Send Counter Offer
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Are you sure you want to reject this rate?")) {
                  respond("reject");
                }
              }}
              className="rounded-md border border-red-500/60 px-4 py-2 text-sm font-semibold text-red-300 disabled:opacity-50"
            >
              Reject Rate
            </button>
          </div>

          {rounds >= 3 && (
            <p className="text-xs text-yellow-300">
              Maximum 3 counter-offer rounds reached. You can still accept the current quote.
            </p>
          )}
        </div>
      )}

      {negotiationStatus === "company_offered" && (
        <p className="rounded-lg border border-yellow-500/20 bg-yellow-500/10 p-3 text-sm text-yellow-200">
          Your offer has been sent. Please wait for HK LOADX Admin response.
        </p>
      )}

      {negotiationStatus === "agreed" && (
        <p className="rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-300">
          Final rate agreed. Your order can proceed to driver assignment.
        </p>
      )}

      {negotiationStatus === "rejected" && (
        <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
          This rate negotiation was rejected. Please contact HK LOADX Admin.
        </p>
      )}

      {notice && <p className="text-sm text-yellow-200">{notice}</p>}

      <div>
        <h5 className="text-sm font-semibold text-gray-200">Negotiation History</h5>
        {history.length > 0 ? (
          <div className="mt-2 space-y-2">
            {history.map((event) => (
              <div key={event.id} className="rounded-md bg-[#071426] p-3 text-xs">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-semibold capitalize text-[#d4af57]">
                    {event.actor_role} · {event.event_type.replaceAll("_", " ")}
                  </span>
                  <span className="text-gray-500">
                    {new Date(event.created_at).toLocaleString("en-IN")}
                  </span>
                </div>
                {event.offered_rate !== null && (
                  <p className="mt-1 text-gray-200">
                    Rate: {formatRate(event.offered_rate)}
                  </p>
                )}
                {event.message && (
                  <p className="mt-1 text-gray-400">{event.message}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-gray-500">
            No negotiation history available for this order yet.
          </p>
        )}
      </div>
    </div>
  );
}