"use client";

import { useState, useTransition } from "react";
import { reviewTransporter } from "./actions";

export default function TransporterReviewActions({ transporterId, status }: { transporterId: string; status: string }) {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function review(decision: "approve" | "reject") {
    if (decision === "reject" && !window.confirm("Reject this transporter registration?")) return;
    setMessage("");
    startTransition(async () => {
      const result = await reviewTransporter(transporterId, decision);
      setMessage(result.message);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "approved" && <button disabled={pending} onClick={() => review("approve")} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{pending ? "Saving..." : "Approve"}</button>}
      {status !== "rejected" && <button disabled={pending} onClick={() => review("reject")} className="rounded-lg border border-red-700 px-3 py-2 text-xs font-semibold text-red-300 disabled:opacity-50">Reject</button>}
      {message && <span role="status" className="text-xs text-slate-300">{message}</span>}
    </div>
  );
}
