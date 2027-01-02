"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const WHATSAPP_NUMBER = "918830599625";
const fieldClass = "mt-1 w-full rounded-lg border border-white/20 bg-[#071426] p-3 text-white placeholder:text-gray-500";

export default function ConnectLoadWhatsApp() {
  const [open, setOpen] = useState(false);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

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
    <>
      <button type="button" onClick={() => setOpen(true)} className="lx-btn lx-btn-whatsapp">
        <span aria-hidden="true">◉</span> Connect Load WhatsApp
      </button>
      {open && typeof document !== "undefined" && createPortal(
        <div
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}
          className="fixed inset-0 z-[10000] grid place-items-center overflow-y-auto overscroll-contain bg-black/80 p-3 sm:p-6"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="connect-load-whatsapp-title"
            className="my-auto max-h-[92vh] max-h-[92dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-2xl border border-emerald-400/30 bg-[#0b2039] p-5 shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold tracking-[.14em] text-emerald-300">WHATSAPP LOAD CONNECT</p>
                <h2 id="connect-load-whatsapp-title" className="mt-2 text-xl font-bold text-white">Connect Load WhatsApp</h2>
                <p className="mt-1 text-sm text-slate-300">Fill in your load details and send them directly to HK LOADX on WhatsApp.</p>
              </div>
              <button type="button" aria-label="Close form" onClick={() => setOpen(false)} className="shrink-0 rounded-lg border border-white/20 px-3 py-2 text-white">✕</button>
            </div>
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
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-sm text-gray-200">Weight
                  <input className={fieldClass} name="weight" maxLength={40} placeholder="e.g. 10 MT" />
                </label>
                <label className="text-sm text-gray-200">Truck Type
                  <select className={fieldClass} name="truck" defaultValue="">
                    <option value="">Select truck / vehicle type</option>
                    <optgroup label="Mini & Light Vehicles">
                      <option value="Tata Ace / Chota Hathi">Tata Ace / Chota Hathi</option>
                      <option value="Pickup (8–10 ft)">Pickup (8–10 ft)</option>
                      <option value="407 / 14 ft">407 / 14 ft</option>
                    </optgroup>
                    <optgroup label="Medium & Heavy Trucks">
                      <option value="17 ft truck">17 ft truck</option>
                      <option value="19 ft truck">19 ft truck</option>
                      <option value="20 ft truck">20 ft truck</option>
                      <option value="22 ft truck">22 ft truck</option>
                      <option value="24 ft truck">24 ft truck</option>
                      <option value="28 ft truck">28 ft truck</option>
                      <option value="32 ft SXL">32 ft SXL (Single Axle)</option>
                      <option value="32 ft MXL">32 ft MXL (Multi Axle)</option>
                      <option value="40 ft / 45 ft trailer">40 ft / 45 ft Trailer</option>
                    </optgroup>
                    <optgroup label="Special Vehicles">
                      <option value="20 ft container">20 ft Container</option>
                      <option value="40 ft container">40 ft Container</option>
                      <option value="Open body truck">Open Body Truck</option>
                      <option value="Flatbed / Platform">Flatbed / Platform</option>
                      <option value="Refrigerated truck">Refrigerated Truck</option>
                      <option value="Taurus / Dumper">Taurus / Dumper</option>
                      <option value="Tractor trolley">Tractor Trolley</option>
                    </optgroup>
                    <option value="Other / Need guidance">Other / Need guidance</option>
                  </select>
                </label>
              </div>
              <label className="text-sm text-gray-200">Pickup Date
                <input className={fieldClass} name="date" type="date" />
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-sm text-gray-200">Contact Person
                  <input className={fieldClass} name="contact" maxLength={100} placeholder="Your name" />
                </label>
                <label className="text-sm text-gray-200">Mobile
                  <input className={fieldClass} name="mobile" type="tel" maxLength={20} placeholder="Mobile number" />
                </label>
              </div>
              <div className="sticky bottom-0 -mx-1 mt-1 bg-[#0b2039] px-1 pb-1 pt-2">
                <button type="submit" disabled={opening} className="w-full rounded-lg bg-[#168C58] px-5 py-3 font-bold text-white hover:bg-[#117447] disabled:opacity-60">
                  {opening ? "Opening WhatsApp..." : "SEND LOAD DETAILS ON WHATSAPP"}
                </button>
                <p className="mt-2 text-xs text-slate-400">WhatsApp opens with your message ready. Review it and tap Send.</p>
              </div>
            </form>
          </section>
        </div>,
        document.body
      )}
    </>
  );
}
