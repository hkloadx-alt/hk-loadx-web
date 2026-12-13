
"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function UpdatePasswordPage() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("Verifying password reset link...");
  const [loading, setLoading] = useState(false);
  const verificationStarted = useRef(false);

  useEffect(() => {
    if (verificationStarted.current) return;
    verificationStarted.current = true;

    async function verifyLink() {
      const supabase = createClient();
      const url = new URL(window.location.href);

      const tokenHash = url.searchParams.get("token_hash");
      const type = url.searchParams.get("type");

      if (!tokenHash || type !== "recovery") {
        setMessage("Invalid password reset link. Please request a new one.");
        return;
      }

      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: "recovery",
      });

      if (error) {
        setMessage("This password reset link is invalid or expired. Please request a new one.");
        return;
      }

      window.history.replaceState({}, document.title, "/update-password");
      setReady(true);
      setMessage("");
    }

    verifyLink();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    setMessage("");

    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });

    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#071426] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#c9a45c]/30 bg-[#10223a] p-8 shadow-2xl">
        <h1 className="text-center text-3xl font-bold text-[#d8b56d]">
          HK LOADX
        </h1>

        <h2 className="mt-6 text-center text-xl font-semibold text-white">
          Reset Your Password
        </h2>

        <p className="mt-2 text-center text-sm text-gray-300">
          Create a new secure password.
        </p>

        {ready && (
          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label className="mb-2 block text-sm text-gray-200">
                New Password
              </label>
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-gray-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d8b56d]"
                placeholder="Enter new password"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-200">
                Confirm New Password
              </label>
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-lg border border-gray-600 bg-[#071426] px-4 py-3 text-white outline-none focus:border-[#d8b56d]"
                placeholder="Confirm new password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#d8b56d] px-4 py-3 font-semibold text-[#071426] disabled:opacity-60"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}

        {message && (
          <p role="status" className="mt-5 text-center text-sm text-gray-200">
            {message}
          </p>
        )}
      </div>
    </main>
  );
}
