"use client";

import { useState, useTransition } from "react";
import { reviewTransporterVehicle } from "./vehicle-actions";

export default function TransporterVehicleReviewActions({ vehicleId, status }: { vehicleId: string; status: string }) {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function review(decision: "approve" | "reject") {
    if (decision === "reject" && !window.confirm("Reject this fleet vehicle and keep it unavailable?")) return;
    setMessage("");
    startTransition(async () => {
      const result = await reviewTransporterVehicle(vehicleId, decision);
      setMessage(result.message);
    });
  }

  return <div className="mt-3 flex flex-wrap items-center gap-2">
    {status !== "approved" && <button disabled={pending} onClick={() => review("approve")} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold disabled:opacity-50">{pending ? "Saving..." : "Approve Vehicle"}</button>}
    {status !== "rejected" && <button disabled={pending} onClick={() => review("reject")} className="rounded-lg border border-red-700 px-3 py-2 text-xs font-semibold text-red-300 disabled:opacity-50">Reject Vehicle</button>}
    {message && <span role="status" className="text-xs text-slate-300">{message}</span>}
  </div>;
}
