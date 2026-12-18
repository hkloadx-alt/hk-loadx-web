"use client";

import { useState } from "react";
import { updateVehicleStatus } from "./actions/vehicle-status";

export default function VehicleStatusEditor({
  vehicleId,
  currentStatus,
}: {
  vehicleId: string;
  currentStatus: string;
}) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleUpdate(status: "approved" | "rejected") {
    const confirmed = window.confirm(
      `Are you sure you want to ${status} this vehicle?`
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    try {
      const result = await updateVehicleStatus(vehicleId, status);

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
    <div className="mt-3 flex flex-col gap-2">
      <span className="text-xs text-slate-300">
        Status: {currentStatus}
      </span>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={loading || currentStatus === "approved"}
          onClick={() => handleUpdate("approved")}
          className="rounded-md bg-green-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
        >
          Approve Vehicle
        </button>

        <button
          type="button"
          disabled={loading || currentStatus === "rejected"}
          onClick={() => handleUpdate("rejected")}
          className="rounded-md bg-red-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
        >
          Reject Vehicle
        </button>
      </div>

      {message && (
        <p className="text-xs text-red-400">{message}</p>
      )}
    </div>
  );
}