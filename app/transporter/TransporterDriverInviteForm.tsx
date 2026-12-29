"use client";

import { useState } from "react";
import { inviteTransporterDriver } from "./actions";

export default function TransporterDriverInviteForm({ enabled }: { enabled: boolean }) {
  const [message, setMessage] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(formData: FormData) {
    setBusy(true);
    setMessage("");
    setInviteUrl("");
    const result = await inviteTransporterDriver(formData);
    setMessage(result.message);
    if (result.success && "inviteUrl" in result && result.inviteUrl) setInviteUrl(result.inviteUrl);
    setBusy(false);
  }

  async function copyInvite() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setMessage("Invitation link copied. Share it with the invited Driver.");
    } catch {
      setMessage("Copy was blocked by the browser. Select and copy the invitation link below.");
    }
  }

  return (
    <form action={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
      <input name="full_name" required maxLength={100} disabled={!enabled || busy}
        placeholder="Driver full name"
        className="min-w-0 rounded-lg border border-slate-600 bg-[#071426] px-4 py-3 text-sm text-white placeholder:text-slate-500" />
      <input name="email" type="email" required maxLength={254} disabled={!enabled || busy}
        placeholder="Driver email address"
        className="min-w-0 rounded-lg border border-slate-600 bg-[#071426] px-4 py-3 text-sm text-white placeholder:text-slate-500" />
      <input name="phone" type="tel" required inputMode="numeric" pattern="[0-9]{10}" maxLength={10} disabled={!enabled || busy}
        placeholder="10-digit mobile number"
        className="min-w-0 rounded-lg border border-slate-600 bg-[#071426] px-4 py-3 text-sm text-white placeholder:text-slate-500" />
      <input name="licence_number" required maxLength={40} disabled={!enabled || busy}
        placeholder="Driving Licence number"
        className="min-w-0 rounded-lg border border-slate-600 bg-[#071426] px-4 py-3 text-sm text-white placeholder:text-slate-500" />
      <button disabled={!enabled || busy} className="rounded-lg bg-[#d4af57] px-5 py-3 text-sm font-semibold text-[#071426] disabled:cursor-not-allowed disabled:opacity-40 sm:col-span-2">
        {busy ? "Creating invitation..." : "Create New Driver Invitation"}
      </button>
      {message && <p aria-live="polite" className="text-sm text-[#d4af57] sm:col-span-2">{message}</p>}
      {inviteUrl && (
        <div className="grid gap-2 rounded-xl border border-slate-700 bg-[#071426] p-3 sm:col-span-2">
          <p className="text-xs text-slate-400">Secure registration link · valid for 7 days · single use</p>
          <input readOnly value={inviteUrl} aria-label="Driver registration invitation link"
            className="w-full rounded-lg border border-slate-700 bg-[#10233b] px-3 py-2 text-xs text-white" />
          <button type="button" onClick={copyInvite}
            className="rounded-lg border border-[#d4af57]/60 px-4 py-2 text-sm font-semibold text-[#d4af57]">
            Copy Invitation Link
          </button>
        </div>
      )}
    </form>
  );
}
