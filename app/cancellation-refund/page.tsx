import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Cancellation & Refund Policy",
  description:
    "Read the HK LOADX cancellation and refund policy for transport orders, cancellation charges and eligible refunds.",
  alternates: {
    canonical: "/cancellation-refund",
  },
};

const sections = [
  {
    title: "1. Cancellation Request",
    text: "A company requesting cancellation of a confirmed order must contact HK LOADX through an authorized communication channel. Cancellation will be reviewed and confirmed by the Admin.",
  },
  {
    title: "2. Cancellation Before Dispatch",
    text: "If an order is cancelled before dispatch, any actual and approved costs already incurred for that order may be considered while determining the eligible refund. The Admin will review the order status and supporting details.",
  },
  {
    title: "3. Cancellation After Dispatch",
    text: "If cancellation is requested after dispatch, the amount payable or refundable will be assessed based on the journey completed, expenses incurred, transporter commitments and other applicable order terms.",
  },
  {
    title: "4. Refund Processing",
    text: "Any approved refund will be processed after payment verification and review of the applicable order details. Refunds will ordinarily be made to the verified payment account of the company that made the original payment.",
  },
  {
    title: "5. Transporter and Other Charges",
    text: "Approved transporter payments, completed services and other actual order-related expenses may be considered when calculating the final settlement. Any applicable amount will be reviewed against the approved order terms and supporting records.",
  },
  {
    title: "6. Cargo Claims and Insurance",
    text: "Claims relating to cargo loss or damage will be handled in accordance with the applicable goods-in-transit or marine cargo insurance policy, its coverage, exclusions and claim procedure. A cancellation or refund request does not automatically constitute an insurance claim.",
  },
  {
    title: "7. Review and Applicable Laws",
    text: "Each cancellation and refund request will be reviewed based on the circumstances, order records, approved terms and applicable laws. Nothing in this policy is intended to remove any rights that users have under applicable law.",
  },
  {
    title: "8. Policy Updates and Contact",
    text: "HK LOADX may update this policy when required. The updated version will be published on this page. For cancellation or refund requests, contact info@hkloadx.com.",
  },
];

export default function CancellationRefundPage() {
  return (
    <main className="min-h-screen bg-[#071426] px-4 py-12 text-[#f4f7fb] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="inline-flex items-center text-sm text-amber-300 transition hover:text-amber-200"
        >
          ← Back to Home
        </Link>

        <header className="mt-8 border-b border-amber-400/25 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-300">
            HK LOADX · Legal
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Cancellation & Refund Policy
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            Cancellation requests, order-related expenses and refund processing terms.
          </p>
        </header>

        <div className="mt-8 space-y-6">
          {sections.map((section) => (
            <section
              key={section.title}
              className="rounded-xl border border-amber-400/15 bg-slate-900/50 p-5 sm:p-6"
            >
              <h2 className="text-base font-semibold text-amber-200 sm:text-lg">
                {section.title}
              </h2>
              <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-base">
                {section.text}
              </p>
            </section>
          ))}
        </div>

        <footer className="mt-10 border-t border-amber-400/20 pt-6 text-sm text-slate-400">
          <p>
            Contact:{" "}
            <a
              href="mailto:info@hkloadx.com"
              className="text-amber-300 hover:text-amber-200"
            >
              info@hkloadx.com
            </a>
          </p>
          <p className="mt-3">Copyright HK LOADX. All rights reserved.</p>
        </footer>
      </div>
    </main>
  );
}