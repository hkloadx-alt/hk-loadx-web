"use client";

import { useMemo, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const fieldClass =
  "mt-2 w-full rounded-xl border border-slate-600 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-amber-400";

const vehicleOptions = [
  "Pickup / Tata Ace", "14 ft", "17 ft", "19 ft", "20 ft", "22 ft",
  "24 ft", "28 ft", "32 ft SXL", "32 ft MXL", "Container", "Trailer",
  "Tanker", "Tipper", "Other / Not sure",
];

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

  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [submittedReference, setSubmittedReference] = useState("");

  function continueToContact() {
    const form = formRef.current;
    if (!form) return;
    const values = new FormData(form);
    const pickup = String(values.get("pickup_city") || "").trim();
    const destination = String(values.get("destination_city") || "").trim();
    const goods = String(values.get("goods_type") || "").trim();
    if (!pickup || !destination || !goods) {
      setMessage("Please enter pickup, destination and goods type.");
      return;
    }
    setMessage("");
    setStep(2);
  }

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
    setMessage("6-digit code sent. Check your email.");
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
    setMessage("Email verified. Submit your load request.");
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
      return setMessage("Please check your details and enter a valid weight.");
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
        "Request could not be submitted. Please verify your email again and retry. " +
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
    setStep(1);
    setMessage("Your load request is received. Save your reference to track the quote.");
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-amber-400/25 bg-[#0b2039] shadow-2xl">
      <div className="border-b border-white/10 px-5 py-4 sm:px-7">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[.18em] text-amber-300">QUICK LOAD REQUEST</p>
            <p className="mt-1 text-sm text-slate-300">Only 2 short steps. No account setup before requesting a quote.</p>
          </div>
          <span className="shrink-0 rounded-full bg-amber-400/10 px-3 py-1 text-xs font-bold text-amber-300">Step {step} of 2</span>
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-700">
          <div className={`h-full rounded-full bg-amber-400 transition-all ${step === 1 ? "w-1/2" : "w-full"}`} />
        </div>
      </div>

      <form ref={formRef} onSubmit={submitBooking} className="p-5 sm:p-7">
        <div className={step === 1 ? "grid grid-cols-1 gap-4 sm:grid-cols-2" : "hidden"}>
          <div className="sm:col-span-2">
            <h2 className="text-lg font-extrabold text-white">1. Where is your load going?</h2>
            <p className="mt-1 text-sm text-slate-400">Route and basic load details.</p>
          </div>
          <label className="text-sm font-semibold text-slate-200">
            Pickup City *
            <input className={fieldClass} name="pickup_city" required maxLength={120} placeholder="e.g. Pune" />
          </label>
          <label className="text-sm font-semibold text-slate-200">
            Drop City *
            <input className={fieldClass} name="destination_city" required maxLength={120} placeholder="e.g. Mumbai" />
          </label>
          <label className="text-sm font-semibold text-slate-200">
            What are you sending? *
            <input className={fieldClass} name="goods_type" required maxLength={160} placeholder="e.g. Industrial goods" />
          </label>
          <label className="text-sm font-semibold text-slate-200">
            Approx. Weight (tonnes)
            <input className={fieldClass} name="weight" type="number" min="0.01" step="0.01" placeholder="e.g. 12" />
          </label>
          <label className="text-sm font-semibold text-slate-200">
            Vehicle (optional)
            <select className={fieldClass} name="vehicle_type" defaultValue="">
              <option value="">Suggest the right vehicle</option>
              {vehicleOptions.map((vehicle) => <option key={vehicle}>{vehicle}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-200">
            Pickup Date (optional)
            <input className={fieldClass} name="pickup_date" type="date" />
          </label>
          <div className="sm:col-span-2 pt-2">
            <button type="button" onClick={continueToContact} className="w-full rounded-full bg-amber-400 px-6 py-4 font-extrabold text-slate-950 hover:bg-amber-300">
              Continue <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>

        <div className={step === 2 ? "grid grid-cols-1 gap-4 sm:grid-cols-2" : "hidden"}>
          <div className="sm:col-span-2">
            <h2 className="text-lg font-extrabold text-white">2. How can we contact you?</h2>
            <p className="mt-1 text-sm text-slate-400">Verify your email, then send the request.</p>
          </div>
          <label className="text-sm font-semibold text-slate-200">
            Company / Business Name *
            <input className={fieldClass} name="company_name" required maxLength={160} placeholder="Business name" />
          </label>
          <label className="text-sm font-semibold text-slate-200">
            Contact Person *
            <input className={fieldClass} name="contact_person" required maxLength={120} placeholder="Your name" />
          </label>
          <label className="text-sm font-semibold text-slate-200">
            Mobile Number *
            <input className={fieldClass} name="mobile" required inputMode="tel" autoComplete="tel" placeholder="+91 98765 43210" />
          </label>
          <label className="text-sm font-semibold text-slate-200">
            Email Address *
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
          </label>
          <div className="sm:col-span-2 rounded-xl border border-white/10 bg-slate-900/50 p-4">
            {!verified && !otpSent && (
              <button type="button" onClick={sendOtp} disabled={busy || !email.trim()} className="w-full rounded-full bg-amber-400 px-5 py-3 font-bold text-slate-950 disabled:opacity-50">
                {busy ? "Sending..." : "Verify Email"}
              </button>
            )}
            {otpSent && !verified && (
              <div className="flex flex-col gap-3 sm:flex-row">
                <input className="min-w-0 flex-1 rounded-xl border border-slate-600 bg-slate-900 px-4 py-3 text-white" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))} placeholder="Enter 6-digit code" />
                <button type="button" onClick={verifyOtp} disabled={busy || otp.length !== 6} className="rounded-full bg-amber-400 px-6 py-3 font-bold text-slate-950 disabled:opacity-50">
                  {busy ? "Verifying..." : "Confirm"}
                </button>
              </div>
            )}
            {verified && <p className="text-sm font-bold text-emerald-300">✓ Email verified</p>}
          </div>
          <div className="sm:col-span-2 flex flex-col-reverse gap-3 pt-2 sm:flex-row">
            <button type="button" onClick={() => { setMessage(""); setStep(1); }} className="rounded-full border border-slate-500 px-6 py-3 font-bold text-slate-200 hover:bg-white/5">
              ← Back
            </button>
            <button type="submit" disabled={!verified || busy} className="flex-1 rounded-full bg-amber-400 px-6 py-4 font-extrabold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">
              {busy ? "Submitting..." : "Submit Load Request"}
            </button>
          </div>
        </div>
        {message && <p role="status" className="mt-4 text-center text-sm text-amber-200">{message}</p>}
        {submittedReference && (
          <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-950/30 p-4 text-center">
            <p className="text-xs text-emerald-200">Your Load Reference</p>
            <p className="mt-1 text-xl font-black tracking-wider text-emerald-300">{submittedReference}</p>
            <a href={`/request-quote/track?ref=${encodeURIComponent(submittedReference)}`} className="mt-3 inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950">Track / Respond to Quote</a>
          </div>
        )}
      </form>
    </section>
  );
}
