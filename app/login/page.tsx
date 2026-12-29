
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../lib/supabase/client";

export default function LoginPage() {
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
        await supabase.auth.signInWithPassword({ email, password });

      if (loginError || !data.user) {
        setError("Invalid email or password.");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profileError || profile?.role !== "admin") {
        await supabase.auth.signOut();
        setError("Admin access is not authorized.");
        return;
      }

      router.push("/admin");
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
    <main className="min-h-screen flex items-center justify-center bg-[#071426] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#c9a44c]/30 bg-[#10233b] p-8 shadow-2xl">
        <h1 className="text-center text-3xl font-bold text-white">
          HK <span className="text-[#d4af57]">LOADX</span>
        </h1>

                <p className="mt-2 text-center text-sm text-gray-300">
          Choose Your Login Portal
        </p>

        <div className="mt-6 grid grid-cols-3 gap-2">
          <Link href="/login/company" className="rounded-xl border border-[#c9a44c]/40 bg-[#071426] p-4 text-center text-white transition hover:border-[#d4af57] hover:bg-[#172d47]">
            <span className="block text-lg font-bold text-[#d4af57]">Company</span>
            <span className="mt-1 block text-xs text-gray-300">Company Login</span>
          </Link>
          <Link href="/login/driver" className="rounded-xl border border-[#c9a44c]/40 bg-[#071426] p-4 text-center text-white transition hover:border-[#d4af57] hover:bg-[#172d47]">
            <span className="block text-lg font-bold text-[#d4af57]">Driver</span>
            <span className="mt-1 block text-xs text-gray-300">Driver Login</span>
          </Link>
          <Link href="/login/transporter" className="rounded-xl border border-[#c9a44c]/40 bg-[#071426] p-3 text-center text-white transition hover:border-[#d4af57] hover:bg-[#172d47]">
            <span className="block text-sm font-bold text-[#d4af57]">Transporter</span>
            <span className="mt-1 block text-[11px] text-gray-300">Fleet Login</span>
          </Link>
        </div>

        <p className="mt-7 text-center text-sm font-semibold text-[#d4af57]">Admin Secure Login</p>

        <form onSubmit={handleLogin} className="mt-5 space-y-5">
          <div>
            <label className="mb-2 block text-sm text-white">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d4af57]"
              placeholder="Enter your email"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-white">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d4af57]"
              placeholder="Enter your password"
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

          {error && (
            <p className="text-sm text-red-400" role="alert">{error}</p>
          )}

          {message && (
            <p className="text-sm text-green-400" role="status">{message}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#d4af57] py-3 font-bold text-[#071426] transition hover:bg-[#e5c575] disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Secure Admin Login"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-gray-400">
          Authorized HK LOADX administrators only.
        </p>
      </div>
    </main>
  );
}
