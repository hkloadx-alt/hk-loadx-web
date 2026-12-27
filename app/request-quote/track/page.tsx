import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import CustomerQuoteTracker from "./CustomerQuoteTracker";

export const metadata: Metadata = {
  title: "Track Your HK LOADX Quote",
  description: "Verify your email to view and respond to your HK LOADX transport quote.",
  robots: { index: false, follow: false },
};

function QuoteTrackerFallback() {
  return (
    <div className="rounded-xl border border-amber-400/20 bg-[#0b2039] p-5 text-sm text-slate-300">
      Loading your quote portal...
    </div>
  );
}

async function TrackQuoteContent({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; email?: string }>;
}) {
  const params = await searchParams;

  return <CustomerQuoteTracker initialReference={params.ref || ""} initialEmail={params.email || ""} />;
}

export default function TrackQuotePage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; email?: string }>;
}) {
  return (
    <main className="min-h-screen bg-[#06152a] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm font-semibold text-amber-300">← HK LOADX Home</Link>
        <header className="mb-8 mt-6">
          <p className="text-xs font-bold tracking-[.25em] text-amber-300">CUSTOMER QUOTE PORTAL</p>
          <h1 className="mt-3 text-3xl font-black">View & Respond to Quote</h1>
          <p className="mt-3 leading-7 text-slate-300">Enter your booking reference and verify the same email address used when submitting the booking.</p>
        </header>
        <Suspense fallback={<QuoteTrackerFallback />}>
          <TrackQuoteContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
