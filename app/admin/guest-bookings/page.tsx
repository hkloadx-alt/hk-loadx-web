import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/server";
import GuestBookingQuoteEditor from "./GuestBookingQuoteEditor";
import GuestBookingVerification from "./GuestBookingVerification";

export const instant = false;

type GuestBooking = {
  id: string;
  booking_reference: string;
  company_name: string;
  contact_person: string;
  mobile: string;
  email: string | null;
  pickup_city: string;
  destination_city: string;
  goods_type: string;
  weight: number | null;
  vehicle_type: string | null;
  pickup_date: string | null;
  company_quote: number | null;
  driver_payout: number | null;
  status: string;
  quote_expires_at: string | null;
  converted_load_id: string | null;
  business_verification_status: string;
  created_at: string;
};

const money = (value: number | null) =>
  value === null ? "Not set" : "₹" + Number(value).toLocaleString("en-IN");

export default async function GuestBookingsPage() {
  const supabase = await createClient();
  // Authentication and the independent Admin-role check can run together.
  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);

  const { data: { user }, error: authError } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;

  if (authError || !user || adminError || isAdmin !== true) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("booking_requests")
    .select("id, booking_reference, company_name, contact_person, mobile, email, pickup_city, destination_city, goods_type, weight, vehicle_type, pickup_date, company_quote, driver_payout, status, quote_expires_at, converted_load_id, business_verification_status, created_at")
    .order("created_at", { ascending: false });

  const bookings = (data || []) as GuestBooking[];
  const bookingCounts = bookings.reduce(
    (counts, booking) => {
      if (booking.status === "pending") counts.pending += 1;
      if (booking.status === "quoted") counts.quoted += 1;
      if (booking.status === "accepted") counts.accepted += 1;
      return counts;
    },
    { pending: 0, quoted: 0, accepted: 0 }
  );

  return (
    <main className="min-h-screen bg-[#071426] p-4 text-white sm:p-6">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-amber-400/25 pb-5">
          <div>
            <p className="text-xs font-bold tracking-[.22em] text-amber-300">HK LOADX ADMIN</p>
            <h1 className="mt-2 text-3xl font-black">Guest Bookings</h1>
            <p className="mt-2 text-sm text-slate-400">Public quote requests, separate from approved Shipper orders.</p>
          </div>
          <Link href="/admin" className="rounded-lg border border-amber-400/40 px-4 py-2 text-sm text-amber-300">Back to Dashboard</Link>
        </header>

        {error ? (
          <div className="rounded-xl border border-red-500/40 bg-red-950/40 p-5 text-red-200">
            Guest bookings could not be loaded: {error.message}
          </div>
        ) : (
          <>
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["Total Requests", bookings.length],
                ["Pending", bookingCounts.pending],
                ["Quoted", bookingCounts.quoted],
                ["Accepted", bookingCounts.accepted],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-xl border border-slate-700 bg-slate-900 p-4">
                  <p className="text-sm text-slate-400">{label}</p>
                  <p className="mt-2 text-2xl font-bold text-amber-300">{value}</p>
                </div>
              ))}
            </div>

            {bookings.length === 0 ? (
              <div className="rounded-xl border border-slate-700 bg-slate-900 p-8 text-center text-slate-300">
                No guest booking requests yet.
              </div>
            ) : (
              <div className="space-y-4">
                {bookings.map((booking) => (
                  <article key={booking.id} className="rounded-xl border border-slate-700 bg-slate-900 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold tracking-wider text-amber-300">{booking.booking_reference}</p>
                        <h2 className="mt-1 text-xl font-bold">{booking.company_name}</h2>
                        <p className="text-sm text-slate-400">{booking.contact_person} · {booking.mobile}{booking.email ? " · " + booking.email : ""}</p>
                      </div>
                      <span className="rounded-full border border-amber-300/30 px-3 py-1 text-xs font-bold uppercase text-amber-200">{booking.status.replaceAll("_", " ")}</span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                      <div><p className="text-slate-500">Pickup</p><p>{booking.pickup_city}</p></div>
                      <div><p className="text-slate-500">Destination</p><p>{booking.destination_city}</p></div>
                      <div><p className="text-slate-500">Goods</p><p>{booking.goods_type}</p></div>
                      <div><p className="text-slate-500">Weight</p><p>{booking.weight === null ? "Not set" : booking.weight + " tonnes"}</p></div>
                      <div><p className="text-slate-500">Vehicle</p><p>{booking.vehicle_type || "Not set"}</p></div>
                      <div><p className="text-slate-500">Pickup Date</p><p>{booking.pickup_date || "Not set"}</p></div>
                      <div><p className="text-slate-500">Shipper Quote</p><p className="font-semibold text-emerald-300">{money(booking.company_quote)}</p></div>
                      <div><p className="text-slate-500">Driver Payout (Admin only)</p><p className="font-semibold text-sky-300">{money(booking.driver_payout)}</p></div>
                    </div>
                    <p className="mt-4 text-xs text-slate-500">Received: {new Date(booking.created_at).toLocaleString("en-IN")}</p>
                    {booking.status !== "converted" ? (
                      <>
                      <GuestBookingQuoteEditor
                        bookingId={booking.id}
                        companyQuote={booking.company_quote}
                        driverPayout={booking.driver_payout}
                        disabled={["accepted", "declined", "converted", "cancelled"].includes(booking.status)}
                      />
                      {booking.email && (
                        <div className="mt-3 flex flex-wrap gap-3 text-xs">
                          <a
                            href={`/request-quote/track?ref=${encodeURIComponent(booking.booking_reference)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-amber-300 underline"
                          >
                            Open Customer Quote Portal
                          </a>
                          <a
                            href={`mailto:${encodeURIComponent(booking.email)}?subject=${encodeURIComponent("HK LOADX transport quote " + booking.booking_reference)}&body=${encodeURIComponent("Your HK LOADX quote is ready. Open this secure page and verify your email to view and respond: " + (process.env.NEXT_PUBLIC_SITE_URL || "https://www.hkloadx.com") + "/request-quote/track?ref=" + booking.booking_reference)}`}
                            className="font-semibold text-amber-300 underline"
                          >
                            Prepare Customer Email
                          </a>
                        </div>
                      )}
                      </>
                    ) : null}
                    <GuestBookingVerification bookingId={booking.id} status={booking.status} initialWeight={booking.weight} initialVehicleType={booking.vehicle_type} businessVerificationStatus={booking.business_verification_status} initialConvertedLoadId={booking.converted_load_id} />
                    {booking.converted_load_id && (
                      <p className="mt-3 break-all text-xs text-emerald-300">
                        Converted Load: {booking.converted_load_id}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
