"use client";

import { useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const fieldClass =
  "mt-2 w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-amber-400";

export default function GuestQuoteForm() {
  const supabase = useMemo(
    () =>
      createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        }
      ),
    []
  );

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [submittedReference, setSubmittedReference] = useState("");
  const [submittedReference, setSubmittedReference] = useState("");

  async function sendOtp() {
    setMessage("");
    const normalized = email.trim().toLowerCase();
    if (!normalized) return setMessage("Please enter your email address.");
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: normalized,
      options: { shouldCreateUser: true },
    });
    setBusy(false);
    if (error) return setMessage(error.message);
    setEmail(normalized);
    setOtpSent(true);
    setMessage("Verification code sent. Please check your inbox.");
  }

  async function verifyOtp() {
    setMessage("");
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: otp.trim(),
      type: "email",
    });
    setBusy(false);
    if (error) return setMessage(error.message);
    setVerified(true);
    setMessage("Email verified. You can now submit your quote request.");
  }

  async function submitBooking(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!verified) return setMessage("Please verify your email first.");
    const form = event.currentTarget;
    const values = new FormData(form);
    const payload = {
      company_name: String(values.get("company_name") || "").trim(),
      contact_person: String(values.get("contact_person") || "").trim(),
      mobile: String(values.get("mobile") || "").trim(),
      email: email.trim().toLowerCase(),
      pickup_city: String(values.get("pickup_city") || "").trim(),
      destination_city: String(values.get("destination_city") || "").trim(),
      goods_type: String(values.get("goods_type") || "").trim(),
      weight: values.get("weight") ? Number(values.get("weight")) : null,
      vehicle_type: String(values.get("vehicle_type") || "").trim() || null,
      pickup_date: String(values.get("pickup_date") || "").trim() || null,
    };

    if (
      !payload.company_name ||
      !payload.contact_person ||
      !payload.mobile ||
      !payload.pickup_city ||
      !payload.destination_city ||
      !payload.goods_type ||
      (payload.weight !== null &&
        (!Number.isFinite(payload.weight) || payload.weight <= 0))
    ) {
      return setMessage("Please check all required fields and weight.");
    }

    setBusy(true);
    const { data, error } = await supabase.rpc("submit_guest_booking", {
      p_company_name: payload.company_name,
      p_contact_person: payload.contact_person,
      p_mobile: payload.mobile,
      p_pickup_city: payload.pickup_city,
      p_destination_city: payload.destination_city,
      p_goods_type: payload.goods_type,
      p_weight: payload.weight,
      p_vehicle_type: payload.vehicle_type,
      p_pickup_date: payload.pickup_date || null,
    });
    await supabase.auth.signOut();
    setBusy(false);

    if (error) {
      setVerified(false);
      setOtpSent(false);
      setOtp("");
      return setMessage(
        "Booking could not be submitted. Please verify your email again and retry. " +
          error.message
      );
    }

    const result = data as { booking_reference?: string } | null;
    const reference = result?.booking_reference || "";
    setSubmittedReference(reference);
    form.reset();
    setEmail("");
    setOtp("");
    setOtpSent(false);
    setVerified(false);
    setMessage("Request received successfully. Save your booking reference to track your quote.");
  }

  return (
    <section className="rounded-2xl border border-amber-400/25 bg-[#0b2039] p-5 shadow-2xl sm:p-8">
      <form onSubmit={submitBooking} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-200">
          Company / Business Name *
          <input className={fieldClass} name="company_name" required maxLength={160} placeholder="Business name" />
        </label>
        <label className="text-sm font-semibold text-slate-200">
          Contact Person *
          <input className={fieldClass} name="contact_person" required maxLength={120} placeholder="Full name" />
        </label>
        <label className="text-sm font-semibold text-slate-200">
          Mobile Number *
          <input className={fieldClass} name="mobile" required inputMode="tel" autoComplete="tel" placeholder="+91 98765 43210" />
        </label>
        <label className="text-sm font-semibold text-slate-200">
          Email * (OTP verification)
          <input
            className={fieldClass}
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={otpSent || verified}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@company.com"
          />
          {!verified && !otpSent && (
            <button type="button" onClick={sendOtp} disabled={busy || !email.trim()} className="mt-3 rounded-full bg-amber-400 px-5 py-2 font-bold text-slate-950 disabled:opacity-50">
              {busy ? "Sending..." : "Send Email OTP"}
            </button>
          )}
          {otpSent && !verified && (
            <div className="mt-3 flex gap-2">
              <input className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-white" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))} placeholder="Enter OTP" />
              <button type="button" onClick={verifyOtp} disabled={busy || otp.length !== 6} className="rounded-lg bg-amber-400 px-4 py-2 font-bold text-slate-950 disabled:opacity-50">
                {busy ? "Verifying..." : "Verify"}
              </button>
            </div>
          )}
          {verified && <p className="mt-3 text-sm font-semibold text-emerald-300">Email verified</p>}
        </label>
        <label className="text-sm font-semibold text-slate-200">
          Pickup City *
          <input className={fieldClass} name="pickup_city" required maxLength={120} placeholder="Pickup city" />
        </label>
        <label className="text-sm font-semibold text-slate-200">
          Destination City *
          <input className={fieldClass} name="destination_city" required maxLength={120} placeholder="Destination city" />
        </label>
        <label className="text-sm font-semibold text-slate-200">
          Goods Type *
          <input className={fieldClass} name="goods_type" required maxLength={160} placeholder="e.g. Industrial goods" />
        </label>
        <label className="text-sm font-semibold text-slate-200">
          Approx. Weight (tonnes)
          <input className={fieldClass} name="weight" type="number" min="0.01" step="0.01" placeholder="e.g. 12" />
        </label>
        <label className="text-sm font-semibold text-slate-200">
          Vehicle Type
          <select className={fieldClass} name="vehicle_type" defaultValue="">
            <option value="">Select vehicle type</option>
            <option>Pickup / Tata Ace</option><option>14 ft</option><option>17 ft</option>
            <option>19 ft</option><option>20 ft</option><option>22 ft</option><option>24 ft</option>
            <option>28 ft</option><option>32 ft SXL</option><option>32 ft MXL</option>
            <option>Container</option><option>Trailer</option><option>Tanker</option><option>Tipper</option>
            <option>Other / Not sure</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-200">
          Preferred Pickup Date
          <input className={fieldClass} name="pickup_date" type="date" />
        </label>
        <div className="sm:col-span-2">
          <button type="submit" disabled={!verified || busy} className="w-full rounded-full bg-amber-400 px-6 py-4 font-extrabold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">
            {busy ? "Submitting..." : "Submit Booking Request"}
          </button>
          <p className="mt-3 text-center text-xs leading-5 text-slate-400">
            Email verification is required. Your mobile number is recorded but is not OTP-verified.
          </p>
          {message && <p role="status" className="mt-3 text-center text-sm text-amber-200">{message}</p>}
          {submittedReference && (
            <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-950/30 p-4 text-center">
              <p className="text-xs text-emerald-200">Your Booking Reference</p>
              <p className="mt-1 text-xl font-black tracking-wider text-emerald-300">{submittedReference}</p>
              <a href={`/request-quote/track?ref=${encodeURIComponent(submittedReference)}`} className="mt-3 inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950">Track / Respond to Quote</a>
            </div>
          )}
          {submittedReference && (
            <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-950/30 p-4 text-center">
              <p className="text-xs text-emerald-200">Your Booking Reference</p>
              <p className="mt-1 text-xl font-black tracking-wider text-emerald-300">{submittedReference}</p>
              <a href={`/request-quote/track?ref=${encodeURIComponent(submittedReference)}`} className="mt-3 inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950">Track / Respond to Quote</a>
            </div>
          )}
        </div>
      </form>
    </section>
  );
}
