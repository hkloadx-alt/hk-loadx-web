"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/client";

type Quote = {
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
};

export default function CustomerQuoteTracker({ initialReference = "", initialEmail = "" }: { initialReference?: string; initialEmail?: string }) {
  // Use the same @supabase/ssr browser client as registration so OTP sessions
  // are stored and read consistently across the quote and registration pages.
  const supabase = createClient();
  const [reference, setReference] = useState(initialReference);
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(0);

  useEffect(() => {
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, []);

  async function sendOtp() {
    setMessage("");
    if (!reference.trim() || !email.trim()) {
      setMessage("Enter your booking reference and the same verified email used for the booking.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: true },
    });
    setBusy(false);
    if (error) return setMessage(error.message);
    setOtpSent(true);
    setMessage("6-digit verification code sent to your email.");
  }

  async function verifyAndLoad() {
    setBusy(true);
    setMessage("");
    const { error: otpError } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: otp.trim(),
      type: "email",
    });
    if (otpError) {
      setBusy(false);
      return setMessage(otpError.message);
    }
    const { data, error } = await supabase.rpc("get_guest_booking_quote", {
      p_booking_reference: reference.trim().toUpperCase(),
    });
    setBusy(false);
    if (error) return setMessage(error.message);
    setQuote(data as Quote);
    setVerified(true);
    setMessage("Booking verified. Your customer quote details are shown below.");
  }

  async function respond(action: "accept" | "decline") {
    setBusy(true);
    setMessage("");
    const { data, error } = await supabase.rpc("respond_to_guest_booking_quote", {
      p_booking_reference: reference.trim().toUpperCase(),
      p_action: action,
    });
    setBusy(false);
    if (error) return setMessage(error.message);
    const result = data as { message?: string; status?: string };
    setQuote((current) => current ? { ...current, status: result.status || current.status } : current);
    setMessage(result.message || "Your response has been recorded.");
  }

  const expired = quote?.quote_expires_at ? now > 0 && new Date(quote.quote_expires_at).getTime() <= now : false;
  const canRespond = verified && quote?.status === "quoted" && !expired && quote.company_quote !== null;

  return (
    <section className="rounded-2xl border border-amber-400/25 bg-[#0b2039] p-5 shadow-2xl sm:p-8">
      {!verified ? (
        <div className="grid gap-4">
          <label className="text-sm font-semibold text-slate-200">Booking Reference
            <input value={reference} onChange={(e) => setReference(e.target.value.toUpperCase())} placeholder="HKQ-XXXXXXXXXX" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-white" />
          </label>
          <label className="text-sm font-semibold text-slate-200">Registered Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Same email used for booking" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-white" />
          </label>
          {!otpSent ? (
            <button type="button" disabled={busy} onClick={sendOtp} className="rounded-full bg-amber-400 px-5 py-3 font-bold text-slate-950 disabled:opacity-50">{busy ? "Sending..." : "Send Email OTP"}</button>
          ) : (
            <div className="flex gap-2">
              <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="6-digit OTP" className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-white" />
              <button type="button" disabled={busy || otp.length !== 6} onClick={verifyAndLoad} className="rounded-lg bg-amber-400 px-5 py-3 font-bold text-slate-950 disabled:opacity-50">{busy ? "Checking..." : "Verify & View"}</button>
            </div>
          )}
        </div>
      ) : quote ? (
        <div>
          <p className="text-xs font-bold tracking-widest text-amber-300">{quote.booking_reference}</p>
          <h2 className="mt-2 text-2xl font-bold">{quote.company_name}</h2>
          <p className="mt-3 text-lg font-semibold">{quote.pickup_city} → {quote.destination_city}</p>
          <div className="mt-4 grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
            <p>Goods: {quote.goods_type}</p>
            <p>Weight: {quote.weight == null ? "Not specified" : quote.weight + " tonnes"}</p>
            <p>Vehicle: {quote.vehicle_type || "Not specified"}</p>
            <p>Pickup date: {quote.pickup_date || "To be confirmed"}</p>
          </div>
          <div className="mt-5 rounded-xl border border-amber-400/25 bg-slate-950 p-5">
            <p className="text-sm text-slate-400">{quote.status === "converted" ? "HK LOADX Load Request" : "HK LOADX Customer Quote"}</p>
            <p className="mt-1 text-3xl font-black text-amber-300">{quote.status === "converted" ? "Load posted successfully" : quote.company_quote == null ? "Not issued yet" : "₹" + Number(quote.company_quote).toLocaleString("en-IN")}</p>
            {quote.quote_expires_at && <p className="mt-2 text-xs text-slate-500">Valid until {new Date(quote.quote_expires_at).toLocaleString("en-IN")}</p>}
          </div>
          <p className="mt-4 text-sm text-slate-300">Status: {quote.status === "converted" ? "Pending Admin Review" : quote.status.replaceAll("_", " ")}</p>
          {quote.status === "converted" && <p className="mt-2 text-sm text-slate-400">Your load request is in the HK LOADX Admin queue. Admin will review the details and contact you for the next steps.</p>}
          {canRespond && (
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" disabled={busy} onClick={() => respond("accept")} className="rounded-lg bg-emerald-500 px-5 py-3 font-bold text-slate-950 disabled:opacity-50">Accept Quote</button>
              <button type="button" disabled={busy} onClick={() => respond("decline")} className="rounded-lg border border-red-400/60 px-5 py-3 font-semibold text-red-300 disabled:opacity-50">Decline Quote</button>
            </div>
          )}
          {expired && <p className="mt-3 text-sm text-red-300">This quote has expired. Please contact HK LOADX.</p>}
          {quote.status === "accepted" && (
            <div className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-950/30 p-4">
              <p className="text-sm text-emerald-200">Quote accepted. Create a Shipper Account with this same verified email to continue the next steps from your Shipper Dashboard. Email verification is required; Admin approval is not.</p>
              <Link href={`/register/company?email=${encodeURIComponent(email.trim().toLowerCase())}`} className="mt-3 inline-flex rounded-lg bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950">Create Shipper Account</Link>
              <p className="mt-2 text-xs text-slate-400">Registration is optional. You can continue using Track Quote with email OTP.</p>
            </div>
          )}
        </div>
      ) : null}
      {message && <p role="status" className="mt-4 text-sm text-amber-200">{message}</p>}
      <p className="mt-5 text-xs text-slate-500">Your customer page never displays internal driver payout or HK LOADX margin details.</p>
    </section>
  );
}
