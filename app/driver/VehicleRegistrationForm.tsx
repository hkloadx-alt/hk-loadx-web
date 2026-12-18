
"use client";

import { useState } from "react";
import { registerVehicle } from "./actions/vehicle";

export default function VehicleRegistrationForm() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const result = await registerVehicle(formData);

      if (!result.success) {
        setError(result.message);
        return;
      }

      setMessage(result.message);

      const form = document.getElementById(
        "vehicle-registration-form"
      ) as HTMLFormElement | null;

      form?.reset();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      id="vehicle-registration-form"
      action={handleSubmit}
      className="mt-5 grid gap-4 sm:grid-cols-2"
    >
      <div>
        <label className="mb-2 block text-sm text-gray-300">
          Vehicle Type *
        </label>
        <select
          name="vehicle_type"
          required
          className="w-full rounded-lg border border-gray-600 bg-[#071426] p-3 text-white"
        >
          <option value="">Select Vehicle Type</option>
          <option value="Open Truck">Open Truck</option>
          <option value="Container">Container</option>
          <option value="Trailer">Trailer</option>
          <option value="Tanker">Tanker</option>
          <option value="Tipper">Tipper</option>
          <option value="LCV">LCV</option>
          <option value="Pickup">Pickup</option>
          <option value="Other">Other</option>
        </select>
      </div>

      <div>
        <label className="mb-2 block text-sm text-gray-300">
          Vehicle Registration Number *
        </label>
        <input
          name="registration_number"
          required
          placeholder="e.g. MH12AB1234"
          maxLength={20}
          className="w-full rounded-lg border border-gray-600 bg-[#071426] p-3 uppercase text-white"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm text-gray-300">
          Capacity (Tonnes)
        </label>
        <input
          name="capacity_tonnes"
          type="number"
          min="0.1"
          step="0.1"
          placeholder="e.g. 15"
          className="w-full rounded-lg border border-gray-600 bg-[#071426] p-3 text-white"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm text-gray-300">
          RC Book Photo / PDF *
        </label>
        <input
          name="rc_document"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          required
          className="w-full rounded-lg border border-gray-600 bg-[#071426] p-3 text-sm text-white"
        />
      </div>

      <div className="sm:col-span-2">
        <label className="mb-2 block text-sm text-gray-300">
          Vehicle Photo *
        </label>
        <input
          name="vehicle_photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          className="w-full rounded-lg border border-gray-600 bg-[#071426] p-3 text-sm text-white"
        />
      </div>

      {error && (
        <p className="sm:col-span-2 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {message && (
        <p className="sm:col-span-2 rounded-lg bg-green-500/10 p-3 text-sm text-green-300">
          {message}
        </p>
      )}

      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-[#d4af57] px-5 py-3 font-semibold text-[#071426] hover:bg-[#e5c36c] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Submitting..." : "Register Vehicle"}
        </button>

        <p className="mt-2 text-xs text-gray-400">
          Your vehicle will remain pending until HK LOADX Admin verifies it.
        </p>
      </div>
    </form>
  );
}
