import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Request a Transport Quote",
  description:
    "Share your pickup, destination and vehicle requirements with HK LOADX to request a goods transportation quote.",
  alternates: { canonical: "https://www.hkloadx.com/request-quote" },
};

const fieldClass =
  "w-full rounded-lg border border-slate-600 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-amber-400";

export default function RequestQuotePage() {
  return (
    <main className="min-h-screen bg-[#06152a] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm font-semibold text-amber-300 hover:text-amber-200">
          ← HK LOADX Home
        </Link>
        <header className="mb-8 mt-6">
          <p className="text-xs font-bold tracking-[.25em] text-amber-300">TRANSPORT REQUIREMENT</p>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">Request a Quote</h1>
          <p className="mt-3 max-w-2xl leading-7 text-slate-300">
            Tell us about your business and shipment. Our team will review the requirement and share a quote.
          </p>
        </header>

        <section className="rounded-2xl border border-amber-400/25 bg-[#0b2039] p-5 shadow-2xl sm:p-8">
          <div className="mb-6 rounded-xl border border-amber-300/25 bg-amber-300/10 p-4 text-sm leading-6 text-amber-100">
            Mobile OTP verification is being configured. Your details will not be submitted or stored until mobile verification is active.
          </div>

          <form className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-200">
              Company / Business Name *
              <input className={fieldClass + " mt-2"} name="company_name" required maxLength={160} placeholder="Business name" />
            </label>
            <label className="text-sm font-semibold text-slate-200">
              Contact Person *
              <input className={fieldClass + " mt-2"} name="contact_person" required maxLength={120} placeholder="Full name" />
            </label>
            <label className="text-sm font-semibold text-slate-200">
              Mobile Number *
              <input className={fieldClass + " mt-2"} name="mobile" required inputMode="tel" autoComplete="tel" placeholder="+91 98765 43210" />
            </label>
            <label className="text-sm font-semibold text-slate-200">
              Email
              <input className={fieldClass + " mt-2"} name="email" type="email" autoComplete="email" placeholder="name@company.com" />
            </label>
            <label className="text-sm font-semibold text-slate-200">
              Pickup City *
              <input className={fieldClass + " mt-2"} name="pickup_city" required maxLength={120} placeholder="Pickup city" />
            </label>
            <label className="text-sm font-semibold text-slate-200">
              Destination City *
              <input className={fieldClass + " mt-2"} name="destination_city" required maxLength={120} placeholder="Destination city" />
            </label>
            <label className="text-sm font-semibold text-slate-200">
              Goods Type *
              <input className={fieldClass + " mt-2"} name="goods_type" required maxLength={160} placeholder="e.g. Industrial goods" />
            </label>
            <label className="text-sm font-semibold text-slate-200">
              Approx. Weight (tonnes)
              <input className={fieldClass + " mt-2"} name="weight" type="number" min="0.01" step="0.01" placeholder="e.g. 12" />
            </label>
            <label className="text-sm font-semibold text-slate-200">
              Vehicle Type
              <select className={fieldClass + " mt-2"} name="vehicle_type" defaultValue="">
                <option value="">Select vehicle type</option>
                <option value="Pickup / Tata Ace">Pickup / Tata Ace</option>
                <option value="14 ft">14 ft</option>
                <option value="17 ft">17 ft</option>
                <option value="19 ft">19 ft</option>
                <option value="20 ft">20 ft</option>
                <option value="22 ft">22 ft</option>
                <option value="24 ft">24 ft</option>
                <option value="28 ft">28 ft</option>
                <option value="32 ft SXL">32 ft SXL</option>
                <option value="32 ft MXL">32 ft MXL</option>
                <option value="Container">Container</option>
                <option value="Trailer">Trailer</option>
                <option value="Tanker">Tanker</option>
                <option value="Tipper">Tipper</option>
                <option value="Other / Not sure">Other / Not sure</option>
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-200">
              Preferred Pickup Date
              <input className={fieldClass + " mt-2"} name="pickup_date" type="date" />
            </label>
            <div className="sm:col-span-2">
              <button type="button" disabled className="w-full cursor-not-allowed rounded-full bg-amber-400/50 px-6 py-4 font-extrabold text-slate-950 opacity-70">
                Mobile OTP setup pending
              </button>
              <p className="mt-3 text-center text-xs leading-5 text-slate-400">
                No booking is created on this page yet. Once OTP verification is enabled, verified requests will be sent securely to HK LOADX.
              </p>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
