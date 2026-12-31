"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";

export default function TransporterLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    const supabase = createClient();
    try {
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (loginError || !data.user) {
        setError(loginError?.message?.toLowerCase().includes("email not confirmed") ? "Please verify your email address before logging in." : "Invalid email or password.");
        return;
      }
      const { data: profile, error: profileError } = await supabase
        .from("profiles").select("role").eq("id", data.user.id).single();
      if (profileError || profile?.role !== "transporter") {
        await supabase.auth.signOut();
        setError("This account is not registered as an HK LOADX Transporter.");
        return;
      }
      router.push("/transporter");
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
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/update-password`,
      });
      if (resetError) setError(resetError.message);
      else setMessage("Password reset email sent. Please check your inbox.");
    } catch {
      setError("Unable to send password reset email. Please try again.");
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#071426] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#d4af57]/30 bg-[#10233b] p-6 shadow-2xl sm:p-8">
        <h1 className="text-center text-3xl font-bold text-white">HK <span className="text-[#d4af57]">LOADX</span></h1>
        <p className="mt-2 text-center text-sm text-slate-300">Transporter / Fleet Owner Login</p>
        <form onSubmit={handleLogin} className="mt-8 space-y-5">
          <label className="block text-sm text-slate-200">Email Address
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d4af57]" placeholder="Enter registered email" />
          </label>
          <label className="block text-sm text-slate-200">Password
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d4af57]" placeholder="Enter password" />
          </label>
          <div className="text-right"><button type="button" onClick={handleForgotPassword} disabled={resetLoading} className="text-sm text-[#d4af57] hover:text-[#e5c575] disabled:opacity-60">{resetLoading ? "Sending..." : "Forgot Password?"}</button></div>
          {message && <p role="status" className="rounded-lg bg-emerald-950 p-3 text-sm text-emerald-200">{message}</p>}
          {error && <p role="alert" className="rounded-lg border border-red-700 bg-red-950 p-3 text-sm text-red-200">{error}</p>}
          <button type="submit" disabled={loading} className="w-full rounded-lg bg-[#d4af57] py-3 font-bold text-[#071426] disabled:opacity-60">{loading ? "Signing in..." : "Login as Transporter"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-300">New Transporter? <Link href="/register/transporter" className="font-semibold text-[#d4af57] hover:underline">Register Here</Link></p>
        <p className="mt-3 text-center text-sm text-slate-400"><Link href="/login" className="hover:text-white">Back to Login Options</Link></p>
      </div>
    </main>
  );
}
