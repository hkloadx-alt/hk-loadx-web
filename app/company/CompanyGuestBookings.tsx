"use client";

import { useEffect, useState } from "react";
import { respondToCompanyGuestQuote } from "./guest-booking-actions";

type GuestBooking = {
  id: string;
  booking_reference: string;
  company_name: string;
  pickup_city: string;
  destination_city: string;
  goods_type: string;
  weight: number | null;
  vehicle_type: string | null;
  pickup_date: string | null;
  company_quote: number | null;
  quote_expires_at: string | null;
  status: string;
  created_at: string;
};

export default function CompanyGuestBookings({
  bookings,
  error,
}: {
  bookings: GuestBooking[];
  error: string | null;
}) {
  const [busyReference, setBusyReference] = useState("");
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(0);

  useEffect(() => {
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, []);

  async function respond(reference: string, action: "accept" | "decline") {
    setBusyReference(reference);
    setMessage("");
    const result = await respondToCompanyGuestQuote(reference, action);
    setBusyReference("");
    setMessage(result.message);
  }

  return (
    <section className="mt-6 rounded-2xl border border-[#d4af57]/30 bg-[#10233b] p-6">
      <h3 className="text-xl font-bold text-[#d4af57]">My Guest Quote Requests</h3>
      <p className="mt-2 text-sm text-gray-300">
        Guest quote requests made using this Shipper account email also appear here.
      </p>
      {error ? (
        <p className="mt-4 text-sm text-red-300">Guest quotes could not be loaded: {error}</p>
      ) : bookings.length === 0 ? (
        <p className="mt-4 text-sm text-gray-400">No guest quote requests found for this Shipper email.</p>
      ) : (
        <div className="mt-5 grid gap-4">
          {bookings.map((booking) => {
            const expired = booking.quote_expires_at
              ? now > 0 && new Date(booking.quote_expires_at).getTime() <= now
              : false;
            const canRespond = booking.status === "quoted" && !expired && booking.company_quote !== null;
            return (
              <article key={booking.id} className="rounded-xl border border-white/10 bg-[#071426] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold tracking-wider text-amber-300">{booking.booking_reference}</p>
                    <h4 className="mt-1 font-semibold">{booking.company_name}</h4>
                    <p className="mt-1 text-sm text-gray-300">{booking.pickup_city} → {booking.destination_city}</p>
                  </div>
                  <span className="rounded-full bg-[#d4af57]/15 px-3 py-1 text-xs font-semibold capitalize text-[#d4af57]">
                    {booking.status.replaceAll("_", " ")}
                  </span>
                </div>
                <div className="mt-3 grid gap-2 text-sm text-gray-300 sm:grid-cols-2">
                  <p>Goods: {booking.goods_type}</p>
                  <p>Weight: {booking.weight == null ? "Not specified" : booking.weight + " tonnes"}</p>
                  <p>Vehicle: {booking.vehicle_type || "Not specified"}</p>
                  <p>Pickup date: {booking.pickup_date || "To be confirmed"}</p>
                </div>
                <div className="mt-4 rounded-lg border border-amber-400/20 bg-slate-950 p-3">
                  <p className="text-xs text-slate-400">HK LOADX Quote</p>
                  <p className="mt-1 text-xl font-bold text-amber-300">
                    {booking.company_quote == null ? "Awaiting quote" : "₹" + Number(booking.company_quote).toLocaleString("en-IN")}
                  </p>
                  {booking.quote_expires_at && (
                    <p className="mt-1 text-xs text-slate-500">
                      Valid until {new Date(booking.quote_expires_at).toLocaleString("en-IN")}
                    </p>
                  )}
                </div>
                {canRespond && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button type="button" disabled={!!busyReference} onClick={() => respond(booking.booking_reference, "accept")} className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50">
                      {busyReference === booking.booking_reference ? "Saving..." : "Accept Quote"}
                    </button>
                    <button type="button" disabled={!!busyReference} onClick={() => respond(booking.booking_reference, "decline")} className="rounded-lg border border-red-400/60 px-4 py-2 text-sm font-semibold text-red-300 disabled:opacity-50">
                      Decline Quote
                    </button>
                  </div>
                )}
                {expired && booking.status === "quoted" && (
                  <p className="mt-3 text-xs text-red-300">This quote has expired. Please contact HK LOADX.</p>
                )}
              </article>
            );
          })}
        </div>
      )}
      {message && <p role="status" className="mt-4 text-sm text-amber-200">{message}</p>}
      <p className="mt-4 text-xs text-slate-500">Only bookings sent to this registered Shipper email are shown. Internal driver payout and margin are never displayed.</p>
    </section>
  );
}
