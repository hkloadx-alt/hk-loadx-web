
"use client";

import { useState } from "react";
import { updateCompanyAccountStatus } from "./actions/account-status";

export default function CompanyAccountStatusEditor({
  companyId,
  currentStatus,
}: {
  companyId: string;
  currentStatus: string | null;
}) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const isActive = currentStatus !== "inactive";

  async function handleToggle() {
    const nextStatus = isActive ? "inactive" : "active";

    const confirmed = window.confirm(
      `Are you sure you want to mark this company as ${nextStatus}?`
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    try {
      const result = await updateCompanyAccountStatus(
        companyId,
        nextStatus
      );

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
      <span
        className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
          isActive
            ? "bg-green-950 text-green-400"
            : "bg-red-950 text-red-400"
        }`}
      >
        {isActive ? "Active" : "Inactive"}
      </span>

      <button
        type="button"
        disabled={loading}
        onClick={handleToggle}
        className={`rounded-md px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
          isActive
            ? "border border-red-500 text-red-400 hover:bg-red-500 hover:text-white"
            : "border border-green-500 text-green-400 hover:bg-green-500 hover:text-white"
        }`}
      >
        {loading
          ? "Updating..."
          : isActive
            ? "Deactivate"
            : "Activate"}
      </button>

      {message && (
        <p className="text-xs text-red-400">{message}</p>
      )}
    </div>
  );
}
