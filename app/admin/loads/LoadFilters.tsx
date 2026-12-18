
"use client";

import { useMemo, useState } from "react";
import RateEditor from "./RateEditor";

type Company = {
  company_name: string | null;
  phone: string | null;
};

type Load = {
  id: string;
  company_id: string | null;
  pickup_city: string;
  drop_city: string;
  material_type: string | null;
  truck_type: string | null;
  weight: string | null;
  pickup_date: string | null;
  company_rate: number | null;
  status: string;
  assigned_to: string | null;
  created_at: string;
  companies: Company | Company[] | null;
};

export default function LoadFilters({ loads }: { loads: Load[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [selectedLoad, setSelectedLoad] = useState<Load | null>(null);

  const filteredLoads = useMemo(() => {
    return loads.filter((load) => {
      const company = Array.isArray(load.companies)
        ? load.companies[0]
        : load.companies;

      const term = search.toLowerCase();

      const matchesSearch = [
        company?.company_name,
        load.pickup_city,
        load.drop_city,
        load.material_type,
        load.truck_type,
        load.id,
      ].some((value) => value?.toLowerCase().includes(term));

      const matchesStatus =
        status === "all" || load.status.toLowerCase() === status;

      return matchesSearch && matchesStatus;
    });
  }, [loads, search, status]);

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          placeholder="Search company, route, material or order ID..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-yellow-400"
        />

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-yellow-400"
        >
          <option value="all">All Order Statuses</option>
          <option value="pending">Pending</option>
          <option value="assigned">Assigned</option>
          <option value="in_transit">In Transit</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <p className="mb-3 text-sm text-slate-400">
        Showing {filteredLoads.length} of {loads.length} orders
      </p>

      <div className="overflow-x-auto rounded-xl border border-slate-700">
        <table className="w-full text-left">
          <thead className="bg-slate-800 text-yellow-400">
            <tr>
              <th className="p-4">Company</th>
              <th className="p-4">Route</th>
              <th className="p-4">Material</th>
              <th className="p-4">Truck Type</th>
              <th className="p-4">Pickup Date</th>
              <th className="p-4">Company Rate</th>
              <th className="p-4">Status</th>
              <th className="p-4">Assignment</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredLoads.length > 0 ? (
              filteredLoads.map((load) => {
                const company = Array.isArray(load.companies)
                  ? load.companies[0]
                  : load.companies;

                return (
                  <tr
                    key={load.id}
                    className="border-t border-slate-700 hover:bg-slate-900"
                  >
                    <td className="p-4 font-medium">
                      {company?.company_name || "Unknown Company"}
                    </td>

                    <td className="p-4">
                      <div className="min-w-40">
                        <p>{load.pickup_city}</p>
                        <p className="text-xs text-slate-400">
                          to {load.drop_city}
                        </p>
                      </div>
                    </td>

                    <td className="p-4">{load.material_type || "N/A"}</td>
                    <td className="p-4">{load.truck_type || "N/A"}</td>

                    <td className="p-4">
                      {load.pickup_date
                        ? new Date(load.pickup_date).toLocaleDateString("en-IN")
                        : "N/A"}
                    </td>

                    <td className="p-4">
                      <RateEditor
                        loadId={load.id}
                        currentRate={load.company_rate}
                        assigned={Boolean(load.assigned_to)}
                      />
                    </td>

                    <td className="p-4">
                      <span className="rounded-full bg-slate-800 px-3 py-1 text-sm">
                        {load.status}
                      </span>
                    </td>

                    <td className="p-4">
                      {load.assigned_to ? "Assigned" : "Not Assigned"}
                    </td>

                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => setSelectedLoad(load)}
                        className="whitespace-nowrap rounded-md border border-yellow-500 px-3 py-2 text-xs font-semibold text-yellow-400 hover:bg-yellow-500 hover:text-slate-950"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={9} className="p-8 text-center text-slate-400">
                  {loads.length === 0
                    ? "No transport orders received yet."
                    : "No matching orders found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedLoad && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setSelectedLoad(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-yellow-400">
                Transport Order Details
              </h2>

              <button
                type="button"
                onClick={() => setSelectedLoad(null)}
                className="rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close details"
              >
                X
              </button>
            </div>

            <div className="space-y-4">
              {[
                { label: "Order ID", value: selectedLoad.id },
                {
                  label: "Company",
                  value: (Array.isArray(selectedLoad.companies)
                    ? selectedLoad.companies[0]?.company_name
                    : selectedLoad.companies?.company_name) || "N/A",
                },
                { label: "Pickup City", value: selectedLoad.pickup_city },
                { label: "Destination", value: selectedLoad.drop_city },
                { label: "Material", value: selectedLoad.material_type },
                { label: "Truck Type", value: selectedLoad.truck_type },
                { label: "Weight", value: selectedLoad.weight },
                { label: "Pickup Date", value: selectedLoad.pickup_date },
                {
                  label: "Company Rate",
                  value:
                    selectedLoad.company_rate !== null
                      ? `₹${selectedLoad.company_rate.toLocaleString("en-IN")}`
                      : "Not Set",
                },
                { label: "Status", value: selectedLoad.status },
                {
                  label: "Assignment",
                  value: selectedLoad.assigned_to
                    ? "Driver Assigned"
                    : "Not Assigned",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="border-b border-slate-700 pb-3"
                >
                  <p className="text-xs text-slate-400">{item.label}</p>
                  <p className="mt-1 break-words text-sm font-medium text-white">
                    {item.value || "Not provided"}
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSelectedLoad(null)}
              className="mt-6 w-full rounded-lg bg-yellow-500 px-4 py-3 font-bold text-slate-950 hover:bg-yellow-400"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
