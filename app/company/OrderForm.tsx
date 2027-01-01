
"use client";

import { useState } from "react";
import { createTransportOrder } from "./actions";
import WhatsAppChatLink from "../components/WhatsAppChatLink";

export default function OrderForm() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [whatsappMessage, setWhatsappMessage] = useState("");

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setMessage("");

    try {
      const loadDetails = {
        pickup: String(formData.get("pickup_city") || ""),
        drop: String(formData.get("drop_city") || ""),
        goods: String(formData.get("material_type") || "Not specified"),
      };
      const result = await createTransportOrder(formData);
      setMessage(result.message);
      if (result.success) {
        setWhatsappMessage(`Hello HK LOADX, I have posted a new load. Load ID: ${result.loadId || "Pending"}. Pickup: ${loadDetails.pickup}. Delivery: ${loadDetails.drop}. Goods: ${loadDetails.goods}. Please assist.`);
      }

      if (result.success) {
        const form = document.getElementById("transport-order-form") as HTMLFormElement;
        form?.reset();
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      id="transport-order-form"
      action={handleSubmit}
      className="mt-5 grid gap-4 sm:grid-cols-2"
    >
      <div>
        <label className="text-sm text-gray-300">Pickup City *</label>
        <input
          name="pickup_city"
          required
          placeholder="Enter pickup city"
          className="mt-2 w-full rounded-lg border border-white/20 bg-[#071426] p-3 text-white"
        />
      </div>

      <div>
        <label className="text-sm text-gray-300">Destination City *</label>
        <input
          name="drop_city"
          required
          placeholder="Enter destination city"
          className="mt-2 w-full rounded-lg border border-white/20 bg-[#071426] p-3 text-white"
        />
      </div>

      <div>
        <label className="text-sm text-gray-300">Material Type</label>
        <input
          name="material_type"
          placeholder="e.g. Steel, Cement, FMCG"
          className="mt-2 w-full rounded-lg border border-white/20 bg-[#071426] p-3 text-white"
        />
      </div>

      <div>
        <label className="text-sm text-gray-300">Truck Type</label>
        <select
          name="truck_type"
          defaultValue=""
          className="mt-2 w-full rounded-lg border border-white/20 bg-[#071426] p-3 text-white"
        >
          <option value="">Select Truck Type</option>
          <option value="Tata Ace">Tata Ace</option>
          <option value="Pickup">Pickup</option>
          <option value="14 Feet">14 Feet</option>
          <option value="17 Feet">17 Feet</option>
          <option value="19 Feet">19 Feet</option>
          <option value="22 Feet">22 Feet</option>
          <option value="32 Feet">32 Feet</option>
          <option value="Container">Container</option>
          <option value="Trailer">Trailer</option>
          <option value="Other">Other</option>
        </select>
      </div>

      <div>
        <label className="text-sm text-gray-300">Weight</label>
        <input
          name="weight"
          placeholder="e.g. 10 Ton"
          className="mt-2 w-full rounded-lg border border-white/20 bg-[#071426] p-3 text-white"
        />
      </div>

      <div>
        <label className="text-sm text-gray-300">Pickup Date</label>
        <input
          type="date"
          name="pickup_date"
          min={new Date().toISOString().split("T")[0]}
          className="mt-2 w-full rounded-lg border border-white/20 bg-[#071426] p-3 text-white"
        />
      </div>

      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-[#d4af57] px-6 py-3 font-bold text-[#071426] hover:bg-[#e7c879] disabled:opacity-50"
        >
          {loading ? "Submitting..." : "Submit Transport Order"}
        </button>
      </div>

      {message && (
        <p className="sm:col-span-2 rounded-lg bg-[#071426] p-3 text-sm text-white">
          {message}
        </p>
      )}
    </form>
  );
}
