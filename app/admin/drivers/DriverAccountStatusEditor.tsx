
"use client";

import { useState } from "react";
import { updateDriverAccountStatus } from "./actions/account-status";

export default function DriverAccountStatusEditor({
  driverId,
  currentStatus,
}: {
  driverId: string;
  currentStatus: string;
}) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleUpdate(status: "active" | "inactive") {
    const confirmed = window.confirm(
      `Are you sure you want to set this driver account as ${status}?`
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    try {
      const result = await updateDriverAccountStatus(driverId, status);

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
    <div className="flex min-w-36 flex-col gap-2">
      <button
        type="button"
        disabled={loading}
        onClick={() =>
          handleUpdate(currentStatus === "active" ? "inactive" : "active")
        }
        className={`rounded-md px-3 py-2 text-xs font-semibold text-white disabled:opacity-40 ${
          currentStatus === "active"
            ? "bg-red-700 hover:bg-red-600"
            : "bg-green-700 hover:bg-green-600"
        }`}
      >
        {loading
          ? "Updating..."
          : currentStatus === "active"
            ? "Deactivate"
            : "Activate"}
      </button>

      {message && (
        <p className="text-xs text-red-400">{message}</p>
      )}
    </div>
  );
}
