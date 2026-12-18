
"use client";

import { useMemo, useState } from "react";
import DriverStatusEditor from "./DriverStatusEditor";
import DriverAccountStatusEditor from "./DriverAccountStatusEditor";
import VehicleStatusEditor from "./VehicleStatusEditor";
import VehicleDocuments from "./VehicleDocuments";

type Vehicle = {
  id: string;
  vehicle_type: string;
  registration_number: string;
  capacity_tonnes: number | null;
  rc_document_path: string | null;
  vehicle_photo_path: string | null;
  verification_status: string;
};

type Driver = {
  id: string;
  user_id: string;
  licence_number: string | null;
  availability: boolean | null;
  verification_status: string;
  account_status: string;
  created_at: string | null;
  profiles: {
  full_name: string | null;
  phone: string | null;
}[] | null;
  vehicles: Vehicle[];
};

export default function DriverFilters({
  drivers,
}: {
  drivers: Driver[];
}) {
  const [search, setSearch] = useState("");
  const [verification, setVerification] = useState("all");
  const [accountStatus, setAccountStatus] = useState("all");
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);

  const filteredDrivers = useMemo(() => {
    return drivers.filter((driver) => {
      const term = search.toLowerCase();

    const matchesSearch = [
  driver.profiles?.[0]?.full_name,
  driver.profiles?.[0]?.phone,
  driver.licence_number,
  ...driver.vehicles.map((vehicle) => vehicle.registration_number),
].some((value) => value?.toLowerCase().includes(term));
      const matchesVerification =
        verification === "all" ||
        driver.verification_status.toLowerCase() === verification;

      const matchesAccount =
        accountStatus === "all" ||
        (driver.account_status || "active").toLowerCase() === accountStatus;

      return matchesSearch && matchesVerification && matchesAccount;
    });
  }, [drivers, search, verification, accountStatus]);

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 lg:flex-row">
        <input
          type="search"
          placeholder="Search name, phone, licence or vehicle number..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-yellow-400"
        />

        <select
          value={verification}
          onChange={(event) => setVerification(event.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white"
        >
          <option value="all">All Verification</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>

        <select
          value={accountStatus}
          onChange={(event) => setAccountStatus(event.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white"
        >
          <option value="all">All Accounts</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <p className="mb-3 text-sm text-slate-400">
        Showing {filteredDrivers.length} of {drivers.length} drivers
      </p>

      <div className="overflow-x-auto rounded-xl border border-slate-700">
        <table className="w-full text-left">
          <thead className="bg-slate-800 text-yellow-400">
            <tr>
              <th className="p-4">Driver</th>
              <th className="p-4">Phone</th>
              <th className="p-4">Licence</th>
              <th className="p-4">Vehicles</th>
              <th className="p-4">Availability</th>
              <th className="p-4">Verification</th>
              <th className="p-4">Account</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredDrivers.length > 0 ? (
              filteredDrivers.map((driver) => (
                <tr key={driver.id} className="border-t border-slate-700">
                  <td className="p-4 font-medium">
                    {driver.profiles?.[0]?.full_name || "Not provided"}
                  </td>

                  <td className="p-4">
                    {driver.profiles?.[0]?.phone || "N/A"}
                  </td>

                  <td className="p-4">
                    {driver.licence_number || "N/A"}
                  </td>

                  <td className="p-4">
                    {driver.vehicles?.length || 0}
                  </td>

                  <td className="p-4">
                    {driver.availability ? "Available" : "Unavailable"}
                  </td>

                  <td className="p-4">
                    {driver.verification_status}
                  </td>

                  <td className="p-4">
                    <DriverAccountStatusEditor
                      driverId={driver.id}
                      currentStatus={driver.account_status}
                    />
                  </td>

                  <td className="p-4">
                    <div className="flex min-w-40 flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDriver(driver)}
                        className="rounded-md border border-yellow-500 px-3 py-2 text-xs font-semibold text-yellow-400 hover:bg-yellow-500 hover:text-slate-950"
                      >
                        View Details
                      </button>

                      <DriverStatusEditor
                        driverId={driver.id}
                        currentStatus={driver.verification_status}
                      />
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8} className="p-8 text-center text-slate-400">
                  {drivers.length === 0
                    ? "No drivers registered yet."
                    : "No matching drivers found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedDriver && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setSelectedDriver(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-yellow-400">
                Driver Details
              </h2>
              <button
                type="button"
                onClick={() => setSelectedDriver(null)}
                className="text-xl text-slate-400 hover:text-white"
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { label: "Driver Name", value: selectedDriver.profiles?.[0]?.full_name },
{ label: "Phone", value: selectedDriver.profiles?.[0]?.phone },
                { label: "Licence Number", value: selectedDriver.licence_number },
                { label: "Verification", value: selectedDriver.verification_status },
                { label: "Account Status", value: selectedDriver.account_status },
                {
                  label: "Availability",
                  value: selectedDriver.availability ? "Available" : "Unavailable",
                },
                {
                  label: "Joined",
                  value: selectedDriver.created_at
                    ? new Date(selectedDriver.created_at).toLocaleString("en-IN")
                    : null,
                },
                { label: "Driver ID", value: selectedDriver.id },
              ].map((item) => (
                <div key={item.label} className="border-b border-slate-700 pb-3">
                  <p className="text-xs text-slate-400">{item.label}</p>
                  <p className="mt-1 break-words text-sm font-medium text-white">
                    {item.value || "Not provided"}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <h3 className="mb-3 font-semibold text-yellow-400">
                Registered Vehicles
              </h3>

              {selectedDriver.vehicles?.length ? (
                <div className="space-y-3">
                  {selectedDriver.vehicles.map((vehicle) => (
                    <div
                      key={vehicle.id}
                      className="rounded-lg border border-slate-700 p-4"
                    >
                      <p className="font-semibold text-white">
                        {vehicle.registration_number}
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        Type: {vehicle.vehicle_type}
                      </p>
                      <p className="text-sm text-slate-400">
                        Capacity: {vehicle.capacity_tonnes ?? "N/A"} tonnes
                      </p>
                      <p className="text-sm text-slate-400">
                        Verification: {vehicle.verification_status}
                      </p>
                      <VehicleStatusEditor vehicleId={vehicle.id} currentStatus={vehicle.verification_status} />
                      <VehicleDocuments vehicleId={vehicle.id} rcPath={vehicle.rc_document_path} photoPath={vehicle.vehicle_photo_path} />

                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">
                  No vehicles registered.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSelectedDriver(null)}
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
