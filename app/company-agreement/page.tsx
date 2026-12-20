import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Company Service Agreement",
  description:
    "Read the HK LOADX Company Service Agreement covering transport coordination, order approvals, payments, insurance and company responsibilities.",
  alternates: {
    canonical: "/company-agreement",
  },
};

const sections = [
  {
    title: "1. Nature of Services",
    text: "HK LOADX coordinates goods transportation between companies and suitable transport partners, including HK LOADX registered drivers and independent transporters. The actual vehicle owner and service provider may vary by order.",
  },
  {
    title: "2. Order Requests and Rate Approval",
    text: "The company must provide accurate pickup, delivery, cargo and vehicle requirement details. An order is subject to Admin review, rate approval and confirmation. The final approved rate and order-specific conditions will be communicated before dispatch.",
  },
  {
    title: "3. Payment Terms",
    text: "The standard company advance is 30%. Depending on the order, the Admin may approve an advance of 20%, 30% or 50%. In specially approved cases, payment may be permitted after delivery. The remaining amount must be paid according to the approved order terms and applicable Payment Policy.",
  },
  {
    title: "4. Company Responsibilities",
    text: "The company must provide accurate cargo details, invoice value, weight, dimensions, loading and unloading requirements, addresses and contact information. The company is responsible for proper packaging and for providing documents and permissions required for lawful transportation.",
  },
  {
    title: "5. Driver and Transporter Requirements",
    text: "The assigned driver or transporter is expected to maintain applicable driving licence, vehicle registration, permits and insurance documents, and to use a roadworthy vehicle. HK LOADX coordinates the assignment and may verify relevant documents.",
  },
  {
    title: "6. Goods-in-Transit Insurance",
    text: "Unless otherwise agreed in writing, the company must arrange suitable Goods-in-Transit or Marine Cargo Insurance before dispatch. The insured value should match the goods invoice value. Theft is covered only where the insurance policy expressly includes theft cover. HK LOADX may verify the insurer, policy, insured value, validity and theft coverage before approving dispatch. Insurance coverage remains subject to the insurer's policy terms, exclusions and conditions.",
  },
  {
    title: "7. Delivery and Proof of Delivery",
    text: "The company should cooperate in receiving the goods and completing delivery confirmation. Proof of Delivery or other required delivery documents may be used for order closure and payment settlement.",
  },
  {
    title: "8. Additional Charges and Changes",
    text: "Waiting, detention, loading, unloading, route changes or other additional charges must be communicated to and approved by the Admin wherever required before they are incurred. Approved order-specific charges may be payable by the company.",
  },
  {
    title: "9. Confidentiality and Business Conduct",
    text: "The company must protect confidential pricing, business and operational information received through HK LOADX. Users must not misuse shared information or bypass an agreed commercial arrangement in a manner that violates the applicable order terms.",
  },
  {
    title: "10. Cancellation and Disputes",
    text: "Order cancellation, refunds and settlement will be handled under the applicable HK LOADX policies and approved order terms. Disputes will be reviewed based on order records, communications and applicable laws.",
  },
  {
    title: "11. Acceptance",
    text: "By accepting this agreement during registration or order confirmation, the company acknowledges that it has read and agreed to these terms, together with the applicable HK LOADX Terms & Conditions and policies.",
  },
  {
    title: "12. Contact",
    text: "For questions about this agreement, contact info@hkloadx.com.",
  },
];

export default function CompanyAgreementPage() {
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
            Company Service Agreement
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            Service terms and responsibilities for companies using HK LOADX transport coordination services.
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