"use client";

import { useState } from "react";
import { inviteTransporterDriver } from "./actions";

export default function TransporterDriverInviteForm({ enabled }: { enabled: boolean }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(formData: FormData) {
    setBusy(true);
    setMessage("");
    const result = await inviteTransporterDriver(formData);
    setMessage(result.message);
    setBusy(false);
  }

  return (
    <form action={submit} className="mt-4 flex flex-col gap-3 sm:flex-row">
      <input name="licence_number" required maxLength={40} disabled={!enabled || busy}
        placeholder="Driver's exact Driving Licence number"
        className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-[#071426] px-4 py-3 text-sm text-white placeholder:text-slate-500" />
      <button disabled={!enabled || busy} className="rounded-lg bg-[#d4af57] px-5 py-3 text-sm font-semibold text-[#071426] disabled:cursor-not-allowed disabled:opacity-40">
        {busy ? "Sending..." : "Send Driver Invitation"}
      </button>
      {message && <p aria-live="polite" className="basis-full text-sm text-[#d4af57]">{message}</p>}
    </form>
  );
}
