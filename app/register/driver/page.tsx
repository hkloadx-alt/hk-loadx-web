
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/client";

export default function DriverRegistrationPage() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [licenceNumber, setLicenceNumber] = useState("");
  const [language, setLanguage] = useState("en");
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!acceptedPolicies) {
      setError("Please accept the Terms & Conditions and Privacy Policy.");
      return;
    }
    setLoading(true);

    const supabase = createClient();

    try {
      const { data, error: signupError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            preferred_language: language,
            account_type: "driver",
            licence_number: licenceNumber.trim(),
            accepted_terms: true,
            accepted_privacy_policy: true,
            accepted_policies_at: new Date().toISOString(),
            accepted_policies_version: "2026-12-19",
          },
        },
      });

      if (signupError) {
        setError(signupError.message);
        return;
      }

      

      setMessage(
        "Registration submitted! Please check your email and confirm your email address. Your driver verification is pending."
      );

      setFullName("");
      setPhone("");
      setEmail("");
      setPassword("");
      setLicenceNumber("");
      setAcceptedPolicies(false);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-12">
      <div className="mx-auto w-full max-w-xl rounded-2xl border border-[#c9a44c]/30 bg-[#10233b] p-6 shadow-2xl sm:p-8">
        <h1 className="text-center text-3xl font-bold text-white">
          HK <span className="text-[#d4af57]">LOADX</span>
        </h1>

        <p className="mt-2 text-center text-sm text-gray-300">
          Driver Registration
        </p>

        <form onSubmit={handleRegister} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm text-white">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d4af57]"
              placeholder="Enter full name"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-white">Mobile Number</label>
            <input
              type="tel"
              required
              pattern="[0-9]{10}"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              className="w-full rounded-lg border border-gray-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d4af57]"
              placeholder="10-digit mobile number"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-white">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d4af57]"
              placeholder="Enter email address"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-white">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d4af57]"
              placeholder="Minimum 8 characters"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-white">
              Driving Licence Number
            </label>
            <input
              required
              value={licenceNumber}
              onChange={(e) => setLicenceNumber(e.target.value.toUpperCase())}
              className="w-full rounded-lg border border-gray-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d4af57]"
              placeholder="Enter licence number"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-white">
              Preferred Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-[#071426] px-4 py-3 text-white"
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="mr">Marathi</option>
              <option value="gu">Gujarati</option>
              <option value="pa">Punjabi</option>
              <option value="bn">Bengali</option>
              <option value="ta">Tamil</option>
              <option value="te">Telugu</option>
              <option value="kn">Kannada</option>
              <option value="ml">Malayalam</option>
              <option value="or">Odia</option>
              <option value="as">Assamese</option>
            </select>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-950 p-3 text-sm text-red-300">
              {error}
            </p>
          )}

          {message && (
            <p role="status" className="rounded-lg bg-green-950 p-3 text-sm text-green-300">
              {message}
            </p>
          )}

          <label className="flex items-start gap-3 text-sm leading-6 text-gray-300">
            <input
              type="checkbox"
              checked={acceptedPolicies}
              onChange={(e) => setAcceptedPolicies(e.target.checked)}
              required
              className="mt-1 accent-[#d4af57]"
            />
            <span>
              I agree to the{" "}
              <Link href="/terms" target="_blank" className="text-[#e5c575] underline">
                Terms &amp; Conditions
              </Link>
              {" "}and{" "}
              <Link href="/privacy" target="_blank" className="text-[#e5c575] underline">
                Privacy Policy
              </Link>.
            </span>
          </label>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#d4af57] py-3 font-bold text-[#071426] transition hover:bg-[#e5c575] disabled:opacity-60"
          >
            {loading ? "Submitting..." : "Register as Driver"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-400">
          Already registered?{" "}
          <Link href="/login" className="text-[#d4af57] hover:underline">
            Admin Login
          </Link>
        </p>
      </div>
    </main>
  );
}
