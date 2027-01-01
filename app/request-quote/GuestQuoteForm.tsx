"use client";

import { useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import WhatsAppChatLink from "../components/WhatsAppChatLink";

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

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [submittedReference, setSubmittedReference] = useState("");
  const [submittedWhatsappMessage, setSubmittedWhatsappMessage] = useState("");

  async function sendOtp() {
    setMessage("");
    const normalized = email.trim().toLowerCase();
    if (!normalized) return setMessage("Please enter your email address.");
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: normalized,
        options: { shouldCreateUser: true },
      });
      if (error) return setMessage(error.message);
      setEmail(normalized);
      setOtpSent(true);
      setMessage("6-digit code sent. Check your email.");
    } catch {
      setMessage("We couldn't send the code. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp() {
    setMessage("");
    if (!/^\\d{6}$/.test(otp.trim())) return setMessage("Enter the 6-digit code sent to your email.");
    setBusy(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: otp.trim(),
        type: "email",
      });
      if (error) return setMessage(error.message);
      setVerified(true);
      setMessage("Email verified. Submit your load request.");
    } catch {
      setMessage("We couldn't verify the code. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submitBooking(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!verified) return setMessage("Please verify your email first.");

    const form = event.currentTarget;
    const values = new FormData(form);
    const contactPerson = String(values.get("contact_person") || "").trim();
    const payload = {
      company_name:
        String(values.get("company_name") || "").trim() || contactPerson,
      contact_person: contactPerson,
      mobile: String(values.get("mobile") || "").trim(),
      pickup_city: String(values.get("pickup_city") || "").trim(),
      destination_city: String(values.get("destination_city") || "").trim(),
      goods_type: String(values.get("goods_type") || "").trim(),
      weight: values.get("weight") ? Number(values.get("weight")) : null,
      vehicle_type: String(values.get("vehicle_type") || "").trim() || null,
      pickup_date: String(values.get("pickup_date") || "").trim() || null,
    };

    if (
      payload.contact_person.length < 2 ||
      payload.mobile.replace(/\D/g, "").length < 8 ||
      payload.pickup_city.length < 2 ||
      payload.destination_city.length < 2 ||
      payload.goods_type.length < 2 ||
      (payload.weight !== null &&
        (!Number.isFinite(payload.weight) || payload.weight <= 0))
    ) {
      return setMessage("Please check your details and enter a valid weight.");
    }

    setBusy(true);
    try {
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

      if (error) {
        setVerified(false);
        setOtpSent(false);
        setOtp("");
        return setMessage(
          "Request could not be submitted. Please verify your email again and retry. " +
            error.message
        );
      }

      const result = data as { success?: boolean; booking_reference?: string } | null;
      if (!result?.success || !result.booking_reference) {
        setVerified(false);
        setOtpSent(false);
        setOtp("");
        return setMessage("We couldn't confirm whether your load was posted. Please contact HK LOADX before retrying.");
      }
      setSubmittedReference(result.booking_reference);
      setSubmittedWhatsappMessage(`Hello HK LOADX, I have submitted a load request. Reference: ${result.booking_reference}. Pickup: ${payload.pickup_city}. Delivery: ${payload.destination_city}. Goods: ${payload.goods_type}. Contact person: ${payload.contact_person}. Please assist with my load request.`);
      form.reset();
      setEmail("");
      setOtp("");
      setOtpSent(false);
      setVerified(false);
      setMessage("Your load is posted. HK LOADX Admin will review it and contact you.");
    } catch {
      await supabase.auth.signOut();
      setVerified(false);
      setOtpSent(false);
      setOtp("");
      setMessage("We couldn't confirm whether your load was posted. Please contact HK LOADX before retrying.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-amber-400/25 bg-[#0b2039] shadow-2xl">
      <div className="border-b border-white/10 px-5 py-4 sm:px-7">
        <p className="text-xs font-bold tracking-[.18em] text-amber-300">QUICK LOAD REQUEST</p>
        <p className="mt-1 text-sm text-slate-300">One short form. Only essential details are required.</p>
      </div>

      <form onSubmit={submitBooking} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-7">
        <div className="sm:col-span-2">
          <h2 className="text-lg font-extrabold text-white">Where should we pick up and deliver?</h2>
        </div>

        <label className="text-sm font-semibold text-slate-200">
          Pickup City *
          <input className={fieldClass} name="pickup_city" required minLength={2} maxLength={120} placeholder="e.g. Pune" />
        </label>
        <label className="text-sm font-semibold text-slate-200">
          Drop City *
          <input className={fieldClass} name="destination_city" required minLength={2} maxLength={120} placeholder="e.g. Mumbai" />
        </label>
        <label className="sm:col-span-2 text-sm font-semibold text-slate-200">
          What are you sending? *
          <input className={fieldClass} name="goods_type" required minLength={2} maxLength={160} placeholder="e.g. Industrial goods" />
        </label>

        <details className="sm:col-span-2 rounded-xl border border-white/10 bg-slate-900/40 p-4">
          <summary className="cursor-pointer text-sm font-bold text-amber-300">Add weight, vehicle or pickup date (optional)</summary>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-200">
              Approx. Weight (tonnes)
              <input className={fieldClass} name="weight" type="number" min="0.01" step="0.01" placeholder="e.g. 12" />
            </label>
            <label className="text-sm font-semibold text-slate-200">
              Vehicle
              <select className={fieldClass} name="vehicle_type" defaultValue="">
                <option value="">Suggest the right vehicle</option>
                {vehicleOptions.map((vehicle) => <option key={vehicle}>{vehicle}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-200 sm:col-span-2">
              Pickup Date
              <input className={fieldClass} name="pickup_date" type="date" />
            </label>
          </div>
        </details>

        <div className="sm:col-span-2 border-t border-white/10 pt-4">
          <h2 className="text-lg font-extrabold text-white">Your contact details</h2>
          <p className="mt-1 text-sm text-slate-400">Share your Shipper name and the best way to contact you.</p>
        </div>

        <label className="sm:col-span-2 text-sm font-semibold text-slate-200">
          Shipper Name (optional)
          <input className={fieldClass} name="company_name" maxLength={160} autoComplete="organization" placeholder="Shipper or business name" />
        </label>
        <label className="text-sm font-semibold text-slate-200">
          Your Name *
          <input className={fieldClass} name="contact_person" required minLength={2} maxLength={120} autoComplete="name" placeholder="Your name" />
        </label>
        <label className="text-sm font-semibold text-slate-200">
          Mobile Number *
          <input className={fieldClass} name="mobile" required minLength={8} maxLength={20} inputMode="tel" autoComplete="tel" placeholder="+91 98765 43210" />
        </label>
        <label className="sm:col-span-2 text-sm font-semibold text-slate-200">
          Email Address * (OTP verification)
          <input
            className={fieldClass}
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={otpSent || verified}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com"
          />
        </label>

        {!verified && !otpSent && (
          <div className="sm:col-span-2">
            <button type="button" onClick={sendOtp} disabled={busy || !email.trim()} className="w-full rounded-full bg-amber-400 px-5 py-3 font-bold text-slate-950 disabled:opacity-50">
              {busy ? "Sending..." : "Send Email OTP"}
            </button>
          </div>
        )}
        {otpSent && !verified && (
          <div className="sm:col-span-2 flex flex-col gap-3 sm:flex-row">
            <input className="min-w-0 flex-1 rounded-xl border border-slate-600 bg-slate-900 px-4 py-3 text-white" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))} placeholder="Enter 6-digit code" />
            <button type="button" onClick={verifyOtp} disabled={busy || otp.length !== 6} className="rounded-full bg-amber-400 px-6 py-3 font-bold text-slate-950 disabled:opacity-50">
              {busy ? "Verifying..." : "Verify Email"}
            </button>
          </div>
        )}
        {verified && <p className="sm:col-span-2 text-sm font-bold text-emerald-300">✓ Email verified</p>}

        <button type="submit" disabled={!verified || busy} className="sm:col-span-2 w-full rounded-full bg-amber-400 px-6 py-4 font-extrabold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">
          {busy ? "Submitting..." : "Connect My Load"}
        </button>
        {message && <p role="status" className="sm:col-span-2 text-center text-sm text-amber-200">{message}</p>}
        {submittedReference && (
          <div className="sm:col-span-2 rounded-xl border border-emerald-400/30 bg-emerald-950/30 p-4 text-center">
            <p className="text-xs text-emerald-200">Your Load Reference</p>
            <p className="mt-1 text-xl font-black tracking-wider text-emerald-300">{submittedReference}</p>
            <p className="mt-2 text-sm text-emerald-200">Your load is now in the Admin Pending Loads queue. Keep this reference for support.</p>
            <div className="mt-3"><WhatsAppChatLink message={submittedWhatsappMessage} /></div>
          </div>
        )}
      </form>
    </section>
  );
}
