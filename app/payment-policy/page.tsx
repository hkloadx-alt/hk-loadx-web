import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Payment Policy",
  description:
    "Read the HK LOADX payment policy for company advances, transporter payments, payment verification and settlement.",
  alternates: {
    canonical: "/payment-policy",
  },
};

const sections = [
  {
    title: "1. Accepted Payment Methods",
    text: "Payments must be made through bank transfer or UPI using payment details communicated through official HK LOADX channels. Do not rely on payment details received from unauthorized persons.",
  },
  {
    title: "2. Company Advance Payment",
    text: "The standard company advance is 30% of the approved order amount. Depending on the order, the Admin may set an advance of 20%, 30% or 50%. In specially approved cases, payment may be permitted after delivery. The applicable advance and payment schedule will be communicated for each order.",
  },
  {
    title: "3. Remaining Company Payment",
    text: "The remaining amount must be paid according to the approved order terms, generally after delivery and verification of the required delivery documents. Any different payment arrangement must be approved by the Admin.",
  },
  {
    title: "4. Payment Reference and Verification",
    text: "Companies should submit the UTR number or payment reference through the authorized process. A screenshot, receipt or UTR reference alone does not confirm payment. Payment is treated as received only after the amount is verified as credited to the designated bank account.",
  },
  {
    title: "5. Transporter Payments",
    text: "Transporter payments are determined separately for each order by the Admin. Where a transporter advance applies, it will be released only after the applicable company advance has been received. The remaining transporter amount is settled after delivery and verification of the required documents, subject to the approved order terms.",
  },
  {
    title: "6. Late or Pending Payments",
    text: "If a payment is delayed, HK LOADX may hold dispatch, pause the order or restrict approval of further orders until the outstanding amount is resolved. Any late-payment charge will apply only if it was clearly agreed in advance.",
  },
  {
    title: "7. Failed, Incorrect or Duplicate Payments",
    text: "Users should promptly inform HK LOADX about failed, incorrect or duplicate transactions and provide the relevant transaction reference. Any correction or refund will be reviewed after transaction verification.",
  },
  {
    title: "8. Official Payment Communication",
    text: "Bank account and UPI details are not published as public payment instructions on the website. Applicable payment details and order-specific instructions will be shared through authorized HK LOADX communication channels.",
  },
  {
    title: "9. Policy Updates and Contact",
    text: "Payment terms may be updated when required. The payment arrangement approved for a particular order will apply to that order. For payment-related questions, contact info@hkloadx.com.",
  },
];

export default function PaymentPolicyPage() {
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
            Payment Policy
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            Payment methods, advances, verification and settlement terms for HK LOADX orders.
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