"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateAssignedLoad } from "./actions/load";

type AssignedLoad = {
  id: string;
  pickup_city: string;
  drop_city: string;
  material_type: string | null;
  truck_type: string | null;
  weight: string | null;
  pickup_date: string | null;
  final_company_rate: number | null;
  status: string;
  driver_response: string | null;
};

export default function AssignedLoads({
  loads,
}: {
  loads: AssignedLoad[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function handleAction(loadId: string, action: "accept" | "reject" | "start" | "deliver") {
    setBusyId(loadId);
    setMessage("");

    try {
      const result = await updateAssignedLoad(loadId, action);
      setMessage(result.message);

      if (result.success) {
        router.refresh();
      }
    } catch {
      setMessage("Unable to update load. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-[#d4af57]/30 bg-[#10233b] p-6">
      <h3 className="text-xl font-bold">My Assigned Loads</h3>
      <p className="mt-1 text-sm text-gray-400">
        Review your assigned transport orders and update their progress.
      </p>

      {message && (
        <p className="mt-4 rounded-lg bg-[#071426] p-3 text-sm text-[#d4af57]" role="status">
          {message}
        </p>
      )}

      {loads.length === 0 ? (
        <p className="mt-5 text-sm text-gray-400">
          No loads assigned to you right now.
        </p>
      ) : (
        <div className="mt-5 grid gap-4">
          {loads.map((load) => (
            <div key={load.id} className="rounded-xl border border-gray-700 bg-[#071426] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold">
                    {load.pickup_city} → {load.drop_city}
                  </p>
                  <p className="mt-1 text-sm text-gray-400">
                    {load.material_type || "Material not specified"} · {load.truck_type || "Truck not specified"}
                  </p>
                </div>
                <span className="rounded-full border border-[#d4af57]/40 px-3 py-1 text-xs capitalize text-[#d4af57]">
                  {load.status.replaceAll("_", " ")}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-gray-500">Weight</p>
                  <p className="mt-1">{load.weight || "N/A"} tonnes</p>
                </div>
                <div>
                  <p className="text-gray-500">Pickup Date</p>
                  <p className="mt-1">{load.pickup_date || "N/A"}</p>
                </div>
                <div>
                  <p className="text-gray-500">Final Agreed Rate</p>
                  <p className="mt-1 text-[#d4af57]">
                    {load.final_company_rate == null ? "Not available" : `₹${load.final_company_rate}`}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {load.status === "assigned" && load.driver_response === "pending" && (
                  <>
                    <button
                      disabled={busyId === load.id}
                      onClick={() => handleAction(load.id, "accept")}
                      className="rounded-lg bg-[#d4af57] px-4 py-2 text-sm font-semibold text-[#071426] disabled:opacity-50"
                    >
                      {busyId === load.id ? "Please wait..." : "Accept Load"}
                    </button>
                    <button
                      disabled={busyId === load.id}
                      onClick={() => handleAction(load.id, "reject")}
                      className="rounded-lg border border-red-400/50 px-4 py-2 text-sm text-red-300 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </>
                )}

                {load.status === "accepted" && load.driver_response === "accepted" && (
                  <button
                    disabled={busyId === load.id}
                    onClick={() => handleAction(load.id, "start")}
                    className="rounded-lg bg-[#d4af57] px-4 py-2 text-sm font-semibold text-[#071426] disabled:opacity-50"
                  >
                    {busyId === load.id ? "Please wait..." : "Start Trip"}
                  </button>
                )}

                {load.status === "in_transit" && load.driver_response === "accepted" && (
                  <button
                    disabled={busyId === load.id}
                    onClick={() => handleAction(load.id, "deliver")}
                    className="rounded-lg bg-[#d4af57] px-4 py-2 text-sm font-semibold text-[#071426] disabled:opacity-50"
                  >
                    {busyId === load.id ? "Please wait..." : "Mark Delivered"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
