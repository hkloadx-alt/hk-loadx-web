import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Additional Service Terms",
  description: "Additional service conditions for waiting, loading, unloading, taxes and order changes at HK LOADX.",
  alternates: {
    canonical: "/service-terms",
  },
};

const sections = [
  {
    title: "1. Waiting and Detention Charges",
    content: "Applicable waiting or detention charges, if any, will depend on the waiting time and conditions agreed for the specific order. Such charges must be reported to and approved by HK LOADX Admin before they are accepted.",
  },
  {
    title: "2. Loading, Unloading and Labour",
    content: "Loading, unloading, labour, handling and related expenses will be borne by the party specified in the approved order. Any additional expense must be communicated to and approved by HK LOADX Admin in advance.",
  },
  {
    title: "3. Taxes and Invoices",
    content: "Applicable GST and other statutory taxes will be handled by the respective party according to its legal obligations. The transporter will issue the applicable transport invoice. HK LOADX will not issue a separate commission invoice.",
  },
  {
    title: "4. Late Payment",
    content: "If a payment is delayed beyond the agreed due date, HK LOADX may temporarily pause new order approvals or services until the outstanding amount is resolved. Any late payment charge will apply only if it was clearly agreed in advance and is permitted by applicable law.",
  },
  {
    title: "5. Route and Order Changes",
    content: "Any change in pickup location, delivery location, route, vehicle requirement, cargo details or other material order conditions must be reported to and approved by HK LOADX Admin before implementation. Additional costs arising from approved changes will be handled according to the revised order terms.",
  },
  {
    title: "6. Order-Specific Conditions",
    content: "The final rate, payment schedule, waiting period, additional charges and other special conditions will be confirmed by HK LOADX Admin for each order. Approved order-specific conditions will apply to that order.",
  },
  {
    title: "7. Compliance with Other Policies",
    content: "These Additional Service Terms must be read together with the HK LOADX Terms & Conditions, Payment Policy, Cancellation & Refund Policy and applicable Company or Driver/Transporter Agreement. Applicable laws will prevail where required.",
  },
];

export default function ServiceTermsPage() {
  return (
    <main className="min-h-screen bg-[#071426] px-5 py-10 text-[#f4f7fb] sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="text-sm text-[#f2d58a] hover:underline">
          ← Back to Home
        </Link>

        <header className="mt-8 border-b border-[#d6ad55]/30 pb-7">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#d6ad55]">
            HK LOADX
          </p>
          <h1 className="mt-3 text-3xl font-bold text-[#f2d58a] sm:text-4xl">
            Additional Service Terms
          </h1>
          <p className="mt-4 leading-7 text-[#a8b4c5]">
            These additional conditions explain charges, responsibilities and
            order-related arrangements applicable to HK LOADX services.
          </p>
        </header>

        <div className="mt-8 space-y-7">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-lg font-semibold text-[#f2d58a]">
                {section.title}
              </h2>
              <p className="mt-2 leading-7 text-[#d5dce6]">
                {section.content}
              </p>
            </section>
          ))}
        </div>

        <section className="mt-10 border-t border-[#d6ad55]/30 pt-7">
          <h2 className="text-lg font-semibold text-[#f2d58a]">Contact</h2>
          <p className="mt-2 leading-7 text-[#d5dce6]">
            For questions about these terms, contact HK LOADX at{" "}
            <a className="text-[#f2d58a] underline" href="mailto:info@hkloadx.com">
              info@hkloadx.com
            </a>.
          </p>
          <p className="mt-3">
            <a className="text-sm text-[#f2d58a] hover:underline" href="https://www.hkloadx.com">
              www.hkloadx.com
            </a>
          </p>
        </section>

        <footer className="mt-12 border-t border-[#d6ad55]/20 pt-5 text-sm text-[#a8b4c5]">
          Copyright HK LOADX. All rights reserved.
        </footer>
      </div>
    </main>
  );
}