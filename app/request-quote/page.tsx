import type { Metadata } from "next";
import Link from "next/link";
import GuestQuoteForm from "./GuestQuoteForm";

export const metadata: Metadata = {
  title: "Start Your Transport Request | HK LOADX",
  description:
    "Start your transport request with HK LOADX. Share your pickup, destination and vehicle requirements and let our team coordinate the right transport solution.",
  alternates: { canonical: "https://www.hkloadx.com/request-quote" },
  openGraph: {
    title: "Start Your Transport Request | HK LOADX | HK LOADX",
    description:
      "Share your pickup, destination and vehicle requirements with HK LOADX to request a goods transportation quote across India.",
    url: "https://www.hkloadx.com/request-quote",
    siteName: "HK LOADX",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "/hk-loadx-banner.webp",
        width: 1672,
        height: 941,
        alt: "HK LOADX Transport and Logistics Network Across India",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Start Your Transport Request | HK LOADX | HK LOADX",
    description:
      "Connect your shipment with HK LOADX. Share your transport requirements for coordinated goods movement across India.",
    images: ["/hk-loadx-banner.webp"],
  },
};

export default function RequestQuotePage() {
  return (
    <main className="min-h-screen bg-[#06152a] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm font-semibold text-amber-300 hover:text-amber-200">
          ← HK LOADX Home
        </Link>
        <header className="mb-8 mt-6">
          <p className="text-xs font-bold tracking-[.25em] text-amber-300">HK LOADX LOAD CONNECT</p>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">Start Your Transport Request</h1>
          <p className="mt-3 max-w-2xl leading-7 text-slate-300">
            Share your business and shipment details. HK LOADX will review your requirement and coordinate the right transport solution.
          </p>
        </header>
        <GuestQuoteForm />
      </div>
    </main>
  );
}
