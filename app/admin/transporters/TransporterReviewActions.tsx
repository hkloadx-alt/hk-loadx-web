"use client";

import { useState, useTransition } from "react";
import { reviewTransporter } from "./actions";

export default function TransporterReviewActions({
  transporterId,
  status,
  accountStatus,
}: {
  transporterId: string;
  status: string;
  accountStatus: string;
}) {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function review(decision: "approve" | "reject" | "suspend" | "reactivate") {
    const prompts = {
      approve: "Approve and activate this pending Transporter?",
      reject: "Reject this Transporter registration?",
      suspend: "Suspend this Transporter? Active or queued orders must be cleared first.",
      reactivate: "Reactivate this previously approved Transporter?",
    };
    if (!window.confirm(prompts[decision])) return;
    setMessage("");
    startTransition(async () => {
      const result = await reviewTransporter(transporterId, decision);
      setMessage(result.message);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === "pending" && accountStatus === "pending" && <button disabled={pending} onClick={() => review("approve")} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{pending ? "Saving..." : "Approve"}</button>}
      {status !== "rejected" && <button disabled={pending} onClick={() => review("reject")} className="rounded-lg border border-red-700 px-3 py-2 text-xs font-semibold text-red-300 disabled:opacity-50">Reject</button>}
      {status === "approved" && accountStatus === "active" && <button disabled={pending} onClick={() => review("suspend")} className="rounded-lg border border-amber-600 px-3 py-2 text-xs font-semibold text-amber-300 disabled:opacity-50">Suspend</button>}
      {status === "approved" && accountStatus === "inactive" && <button disabled={pending} onClick={() => review("reactivate")} className="rounded-lg border border-emerald-700 px-3 py-2 text-xs font-semibold text-emerald-300 disabled:opacity-50">Reactivate</button>}
      {message && <span role="status" className="text-xs text-slate-300">{message}</span>}
    </div>
  );
}
