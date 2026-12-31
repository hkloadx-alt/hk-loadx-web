"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/client";

export default function TransporterRegistrationPage() {
  const [businessName, setBusinessName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [gstin, setGstin] = useState("");
  const [address, setAddress] = useState("");
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleRegister(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!acceptedPolicies) {
      setError("Please accept the Terms & Conditions and Privacy Policy.");
      return;
    }
    if (!/^[0-9]{10}$/.test(phone.trim())) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (businessName.trim().length < 2 || contactPerson.trim().length < 2 || address.trim().length < 5) {
      setError("Please provide valid business and contact details.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signupError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login/transporter`,
          data: {
            account_type: "transporter",
            business_name: businessName.trim(),
            full_name: contactPerson.trim(),
            phone: phone.trim(),
            gstin: gstin.trim(),
            address: address.trim(),
            preferred_language: "en",
            accepted_terms: true,
            accepted_privacy_policy: true,
            accepted_policies_at: new Date().toISOString(),
            accepted_policies_version: "2026-12-19",
          },
        },
      });
      if (signupError) throw signupError;
      setMessage("Registration submitted. Please verify your email. Your Transporter account and documents will remain pending until HK LOADX Admin verification.");
      setBusinessName("");
      setContactPerson("");
      setPhone("");
      setEmail("");
      setPassword("");
      setGstin("");
      setAddress("");
      setAcceptedPolicies(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass = "mt-2 w-full rounded-lg border border-slate-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d4af57]";

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-10 text-white">
      <div className="mx-auto w-full max-w-2xl rounded-2xl border border-[#d4af57]/30 bg-[#10233b] p-6 shadow-2xl sm:p-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold">HK <span className="text-[#d4af57]">LOADX</span></h1>
          <p className="mt-2 text-sm text-slate-300">Transporter / Fleet Owner Registration</p>
          <p className="mt-1 text-xs text-slate-400">Register your business and manage your fleet through HK LOADX.</p>
        </div>

        {message && <p role="status" className="mt-6 rounded-lg border border-emerald-700 bg-emerald-950 p-3 text-sm text-emerald-200">{message}</p>}
        {error && <p role="alert" className="mt-6 rounded-lg border border-red-700 bg-red-950 p-3 text-sm text-red-200">{error}</p>}

        <form onSubmit={handleRegister} className="mt-7 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium sm:col-span-2">Business / Transport Name
            <input required minLength={2} value={businessName} onChange={e => setBusinessName(e.target.value)} className={inputClass} placeholder="Enter business name" />
          </label>
          <label className="text-sm font-medium">Owner / Contact Person
            <input required minLength={2} value={contactPerson} onChange={e => setContactPerson(e.target.value)} className={inputClass} placeholder="Full name" />
          </label>
          <label className="text-sm font-medium">Mobile Number
            <input required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, ""))} className={inputClass} placeholder="10-digit mobile" />
          </label>
          <label className="text-sm font-medium">Email Address
            <input required type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputClass} placeholder="Business email" />
          </label>
          <label className="text-sm font-medium">Password
            <input required type="password" minLength={8} value={password} onChange={e => setPassword(e.target.value)} className={inputClass} placeholder="Minimum 8 characters" />
          </label>
          <label className="text-sm font-medium">GSTIN <span className="text-slate-400">(Optional)</span>
            <input value={gstin} onChange={e => setGstin(e.target.value.toUpperCase())} className={inputClass} placeholder="GSTIN if available" />
          </label>
          <label className="text-sm font-medium sm:col-span-2">Business Address
            <textarea required minLength={5} rows={3} value={address} onChange={e => setAddress(e.target.value)} className={inputClass} placeholder="Complete business address" />
          </label>
          <label className="flex items-start gap-3 text-sm leading-6 text-slate-300 sm:col-span-2">
            <input type="checkbox" checked={acceptedPolicies} onChange={e => setAcceptedPolicies(e.target.checked)} required className="mt-1 accent-[#d4af57]" />
            <span>I agree to the <Link href="/terms" target="_blank" className="text-[#e5c575] underline">Terms & Conditions</Link> and <Link href="/privacy" target="_blank" className="text-[#e5c575] underline">Privacy Policy</Link>.</span>
          </label>
          <button type="submit" disabled={loading} className="rounded-lg bg-[#d4af57] px-5 py-3 font-bold text-[#071426] transition hover:bg-[#e5c575] disabled:opacity-60 sm:col-span-2">
            {loading ? "Submitting..." : "Register as Transporter"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">Already registered? <Link href="/login/transporter" className="text-[#d4af57] hover:underline">Login</Link></p>
      </div>
    </main>
  );
}
