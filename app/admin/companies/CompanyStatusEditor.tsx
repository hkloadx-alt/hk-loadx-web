
"use client";

import { useState } from "react";
import { updateCompanyStatus } from "./actions/status";

export default function CompanyStatusEditor({
  companyId,
  currentStatus,
}: {
  companyId: string;
  currentStatus: string | null;
}) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleUpdate(status: "approved" | "rejected") {
    const confirmed = window.confirm(
      `Are you sure you want to ${status} this company?`
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    try {
      const result = await updateCompanyStatus(companyId, status);

      if (!result.success) {
        setMessage(result.message);
        return;
      }

      window.location.reload();
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-w-40 flex-col gap-2">
      <div className="flex gap-2">
        <button
          type="button"
          disabled={loading || currentStatus === "approved"}
          onClick={() => handleUpdate("approved")}
          className="rounded-md bg-green-700 px-3 py-2 text-xs font-semibold text-white hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? "Saving..." : "Approve"}
        </button>

        <button
          type="button"
          disabled={loading || currentStatus === "rejected"}
          onClick={() => handleUpdate("rejected")}
          className="rounded-md bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? "Saving..." : "Reject"}
        </button>
      </div>

      {message && (
        <p className="text-xs text-red-400">{message}</p>
      )}
    </div>
  );
}
