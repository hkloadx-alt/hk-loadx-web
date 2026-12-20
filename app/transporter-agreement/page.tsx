import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Driver & Transporter Agreement",
  description: "Driver and transporter terms, responsibilities and service conditions for HK LOADX.",
  alternates: {
    canonical: "/transporter-agreement",
  },
};

const sections = [
  {
    title: "1. Registration and Verification",
    content: "Drivers and transporters must provide accurate personal, business and vehicle information. Valid Driving Licence, Registration Certificate (RC), permits, vehicle insurance and other required documents must be submitted for verification. HK LOADX may reject or suspend registrations if documents are incomplete, invalid or misleading.",
  },
  {
    title: "2. Vehicle Responsibility",
    content: "The driver or transporter is responsible for providing a roadworthy, legally compliant and suitable vehicle for the accepted order. The vehicle must have valid registration, permits, insurance and required safety equipment.",
  },
  {
    title: "3. Order Acceptance and Performance",
    content: "Drivers and transporters must accept and perform orders only after confirmation by HK LOADX Admin. They must follow the approved route and order instructions, provide accurate trip progress updates and inform Admin promptly about delays or operational issues.",
  },
  {
    title: "4. Cargo Safety and Responsibility",
    content: "The driver or transporter must take reasonable care of the goods while they are in their custody and follow applicable transport and safety laws. Any accident, damage, shortage, loss, theft or delay must be reported to HK LOADX Admin immediately. Responsibility will be determined according to the actual arrangement, applicable law and relevant insurance terms.",
  },
  {
    title: "5. Cargo Insurance",
    content: "Cargo insurance must be arranged by the company unless another arrangement is agreed in writing before dispatch. The driver or transporter must cooperate with reasonable document and claim requirements. Theft is covered only where the applicable insurance policy expressly includes theft cover.",
  },
  {
    title: "6. Payment Terms",
    content: "Transporter payment amounts and timing will be confirmed by HK LOADX Admin for each order. Where applicable, a partial advance may be released only after the relevant company advance has been received. The remaining payment is processed after delivery and verification of required documents, subject to the approved order terms.",
  },
  {
    title: "7. Delivery Proof and Documents",
    content: "The driver or transporter must submit valid Proof of Delivery (POD), delivery confirmation, photographs and other documents requested for the order. Delays in submitting required documents may delay payment processing.",
  },
  {
    title: "8. Additional Charges and Changes",
    content: "Waiting, detention, loading, unloading, route changes or other additional charges must be reported to and approved by HK LOADX Admin in advance. Unapproved additional charges may not be accepted for payment.",
  },
  {
    title: "9. Confidentiality and Business Conduct",
    content: "Drivers and transporters must protect company, customer, shipment and commercial information. They must not misuse information received through HK LOADX or bypass the approved commercial arrangement to directly approach or transact with parties introduced through HK LOADX for the purpose of avoiding agreed terms.",
  },
  {
    title: "10. Legal Compliance",
    content: "Drivers and transporters must comply with applicable transport, road safety, labour, tax and other relevant laws. They must not carry prohibited or unlawful goods or provide false documents or information.",
  },
  {
    title: "11. Suspension and Termination",
    content: "HK LOADX may suspend or discontinue access to its services in cases of false information, invalid documents, misconduct, non-performance, safety violations, unauthorised charges or breach of this Agreement, subject to applicable law and pending order obligations.",
  },
  {
    title: "12. Acceptance",
    content: "By registering with HK LOADX, accepting an order or using its services, the driver or transporter confirms that they have read and agree to these terms and the applicable order-specific instructions and policies.",
  },
];

export default function TransporterAgreementPage() {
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
            Driver &amp; Transporter Agreement
          </h1>
          <p className="mt-4 leading-7 text-[#a8b4c5]">
            These terms explain the responsibilities and service conditions
            applicable to drivers and transporters working with HK LOADX.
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
            For questions about this Agreement, contact HK LOADX at{" "}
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