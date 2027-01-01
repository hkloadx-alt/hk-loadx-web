"use client";

import { useState } from "react";

const WHATSAPP_NUMBER = "918830599625";
const fieldClass = "mt-1 w-full rounded-lg border border-white/20 bg-[#071426] p-3 text-white placeholder:text-gray-500";

export default function ConnectLoadWhatsApp() {
  const [opening, setOpening] = useState(false);

  function sendLoadDetails(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) || "").trim();
    const message = [
      "Hello HK LOADX, I want to connect a load through WhatsApp.",
      "Pickup: " + value("pickup"),
      "Delivery: " + value("delivery"),
      "Goods: " + value("goods"),
      "Weight: " + (value("weight") || "Not specified"),
      "Truck Type: " + (value("truck") || "Not specified"),
      "Pickup Date: " + (value("date") || "To be confirmed"),
      "Contact Person: " + (value("contact") || "Not provided"),
      "Mobile: " + (value("mobile") || "Not provided"),
    ].join("\n");
    setOpening(true);
    window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
    setOpening(false);
  }

  return (
    <section className="rounded-2xl border border-emerald-400/30 bg-[#0b2039] p-5">
      <p className="text-xs font-extrabold tracking-[.14em] text-emerald-300">WHATSAPP LOAD CONNECT</p>
      <h3 className="mt-2 text-lg font-bold text-white">Connect Load WhatsApp</h3>
      <p className="mt-1 text-sm text-slate-300">Fill in your load details and send them directly to HK LOADX on WhatsApp.</p>
      <form onSubmit={sendLoadDetails} className="mt-4 grid gap-3">
        <label className="text-sm text-gray-200">Pickup Location *
          <input className={fieldClass} name="pickup" required minLength={2} maxLength={120} placeholder="e.g. Pune" />
        </label>
        <label className="text-sm text-gray-200">Delivery Location *
          <input className={fieldClass} name="delivery" required minLength={2} maxLength={120} placeholder="e.g. Mumbai" />
        </label>
        <label className="text-sm text-gray-200">Goods Details *
          <input className={fieldClass} name="goods" required minLength={2} maxLength={160} placeholder="e.g. Industrial goods" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm text-gray-200">Weight
            <input className={fieldClass} name="weight" maxLength={40} placeholder="e.g. 10 MT" />
          </label>
          <label className="text-sm text-gray-200">Truck Type
            <input className={fieldClass} name="truck" maxLength={80} placeholder="e.g. 32 ft" />
          </label>
        </div>
        <label className="text-sm text-gray-200">Pickup Date
          <input className={fieldClass} name="date" type="date" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm text-gray-200">Contact Person
            <input className={fieldClass} name="contact" maxLength={100} placeholder="Your name" />
          </label>
          <label className="text-sm text-gray-200">Mobile
            <input className={fieldClass} name="mobile" type="tel" maxLength={20} placeholder="Mobile number" />
          </label>
        </div>
        <button type="submit" disabled={opening} className="mt-1 w-full rounded-lg bg-[#168C58] px-5 py-3 font-bold text-white hover:bg-[#117447] disabled:opacity-60">
          {opening ? "Opening WhatsApp..." : "CONNECT LOAD WHATSAPP"}
        </button>
        <p className="text-xs text-slate-400">WhatsApp opens with your message ready. Review it and tap Send.</p>
      </form>
    </section>
  );
}
