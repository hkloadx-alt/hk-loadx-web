
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";

export default function CompanyLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    const supabase = createClient();

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError || !data.user) {
        setError("Invalid email or password.");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profileError || profile?.role !== "company") {
        await supabase.auth.signOut();
        setError("This account is not registered as an HK LOADX company.");
        return;
      }

      const { data: company, error: companyError } = await supabase
        .from("companies")
        .select("verification_status, account_status")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (companyError || !company) {
        await supabase.auth.signOut();
        setError("Company registration record not found. Please contact HK LOADX Admin.");
        return;
      }

      if (company.verification_status === "pending") {
        await supabase.auth.signOut();
        setError("Your company registration is pending Admin approval.");
        return;
      }

      if (company.verification_status === "rejected") {
        await supabase.auth.signOut();
        setError("Your company registration has been rejected. Please contact HK LOADX Admin.");
        return;
      }

      if (
        company.verification_status !== "approved" ||
        company.account_status !== "active"
      ) {
        await supabase.auth.signOut();
        setError("Your company account is inactive. Please contact HK LOADX Admin.");
        return;
      }

      router.push("/company");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your registered email address first.");
      return;
    }

    setResetLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/update-password`,
        }
      );

      if (error) {
        setError(error.message);
      } else {
        setMessage("Password reset email sent. Please check your inbox.");
      }
    } catch {
      setError("Unable to send reset email. Please try again.");
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-12">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-[#c9a44c]/30 bg-[#10233b] p-6 shadow-2xl sm:p-8">
        <h1 className="text-center text-3xl font-bold text-white">
          HK <span className="text-[#d4af57]">LOADX</span>
        </h1>

        <p className="mt-2 text-center text-sm text-gray-300">
          Company Login
        </p>

        <form onSubmit={handleLogin} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-200">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d4af57]"
              placeholder="Enter company email"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-200">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d4af57]"
              placeholder="Enter password"
            />
          </div>

          <div className="text-right">
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={resetLoading}
              className="text-sm text-[#d4af57] hover:text-[#e5c575] disabled:opacity-60"
            >
              {resetLoading ? "Sending..." : "Forgot Password?"}
            </button>
          </div>

          {message && (
            <p className="text-sm text-green-400" role="status">
              {message}
            </p>
          )}

          {error && (
            <p
              className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300"
              role="alert"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#d4af57] px-4 py-3 font-bold text-[#071426] transition hover:bg-[#e5c36b] disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Login as Company"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-300">
          New Company?{" "}
          <Link
            href="/register/company"
            className="font-semibold text-[#d4af57] hover:underline"
          >
            Register Here
          </Link>
        </p>

        <p className="mt-3 text-center text-sm text-gray-400">
          <Link href="/register" className="hover:text-white">
            Back to Registration Options
          </Link>
        </p>
      </div>
    </main>
  );
}
