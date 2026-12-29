"use client";

import { useState, useTransition } from "react";
import { registerTransporterVehicle } from "./actions";

export default function TransporterVehicleForm({ enabled }: { enabled: boolean }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  function submit(formData: FormData) {
    setMessage("");
    startTransition(async () => {
      const result = await registerTransporterVehicle(formData);
      setSuccess(result.success);
      setMessage(result.message);
    });
  }

  return (
    <form action={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
      <label className="text-sm text-slate-200">Vehicle Type
        <input name="vehicle_type" required disabled={!enabled || pending} placeholder="e.g. 32 FT Container" className="mt-1 w-full rounded-lg border border-slate-600 bg-[#071426] px-3 py-2.5 text-white disabled:opacity-50" />
      </label>
      <label className="text-sm text-slate-200">Registration Number
        <input name="registration_number" required disabled={!enabled || pending} placeholder="MH12AB1234" className="mt-1 w-full rounded-lg border border-slate-600 bg-[#071426] px-3 py-2.5 uppercase text-white disabled:opacity-50" />
      </label>
      <label className="text-sm text-slate-200">Capacity (Tonnes)
        <input name="capacity_tonnes" type="number" min="0.1" step="0.1" disabled={!enabled || pending} placeholder="Optional" className="mt-1 w-full rounded-lg border border-slate-600 bg-[#071426] px-3 py-2.5 text-white disabled:opacity-50" />
      </label>
      <label className="text-sm text-slate-200">RC Document
        <input name="rc_document" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" required disabled={!enabled || pending} className="mt-1 block w-full text-xs text-slate-300 file:mr-2 file:rounded file:border-0 file:bg-slate-700 file:px-3 file:py-2 file:text-white disabled:opacity-50" />
      </label>
      <label className="text-sm text-slate-200 sm:col-span-2">Vehicle Photo
        <input name="vehicle_photo" type="file" accept=".jpg,.jpeg,.png,.webp" required disabled={!enabled || pending} className="mt-1 block w-full text-xs text-slate-300 file:mr-2 file:rounded file:border-0 file:bg-slate-700 file:px-3 file:py-2 file:text-white disabled:opacity-50" />
      </label>
      <p className="text-xs text-slate-400 sm:col-span-2">Maximum 5 MB per file. RC accepts PDF, JPG, PNG or WEBP; vehicle photo accepts JPG, PNG or WEBP.</p>
      {message && <p role="status" className={`rounded-lg p-3 text-sm sm:col-span-2 ${success ? "bg-emerald-950 text-emerald-200" : "bg-red-950 text-red-200"}`}>{message}</p>}
      <button type="submit" disabled={!enabled || pending} className="rounded-lg bg-[#d4af57] px-4 py-3 font-bold text-[#071426] disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2">{pending ? "Submitting..." : "Add Fleet Vehicle"}</button>
    </form>
  );
}
