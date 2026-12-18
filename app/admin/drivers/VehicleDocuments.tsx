
"use client";

import { useState } from "react";
import { getVehicleDocumentUrl } from "./actions/documents";

export default function VehicleDocuments({
  vehicleId,
  rcPath,
  photoPath,
}: {
  vehicleId: string;
  rcPath: string | null;
  photoPath: string | null;
}) {
  const [loading, setLoading] = useState<"rc" | "photo" | null>(null);
  const [error, setError] = useState("");

  async function openDocument(type: "rc" | "photo") {
    setLoading(type);
    setError("");

    try {
      const result = await getVehicleDocumentUrl(vehicleId, type);

      if (!result.success || !result.url) {
        setError(result.message || "Unable to access document.");
        return;
      }

      window.open(result.url, "_blank", "noopener,noreferrer");
    } catch {
      setError("Unable to open document. Please try again.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="mt-3">
      <p className="mb-2 text-sm font-medium text-slate-300">
        Vehicle Documents
      </p>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!rcPath || loading !== null}
          onClick={() => openDocument("rc")}
          className="rounded-lg border border-yellow-500/50 px-3 py-2 text-sm text-yellow-300 hover:bg-yellow-500/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading === "rc" ? "Opening..." : "View RC Book"}
        </button>

        <button
          type="button"
          disabled={!photoPath || loading !== null}
          onClick={() => openDocument("photo")}
          className="rounded-lg border border-yellow-500/50 px-3 py-2 text-sm text-yellow-300 hover:bg-yellow-500/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading === "photo" ? "Opening..." : "View Vehicle Photo"}
        </button>
      </div>

      {error && (
        <p className="mt-2 text-sm text-red-300">{error}</p>
      )}
    </div>
  );
}
