import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Read the Terms and Conditions governing HK LOADX transport coordination and logistics services across India.",
  alternates: {
    canonical: "https://www.hkloadx.com/terms",
  },
};

const sections = [
  {
    title: "1. Introduction",
    text: "These Terms & Conditions govern the use of the HK LOADX website, platform and transport coordination services.",
  },
  {
    title: "2. Nature of Services",
    text: "HK LOADX provides transport coordination services by connecting companies with its own drivers, registered drivers and independent transporters. HK LOADX coordinates the transportation process and is not automatically the owner or operator of every assigned vehicle.",
  },
  {
    title: "3. Registration and Accounts",
    text: "Users must provide accurate personal, business and contact information. HK LOADX may verify submitted details and restrict or suspend accounts containing incorrect or misleading information.",
  },
  {
    title: "4. Load Booking and Confirmation",
    text: "Submitting a load request does not guarantee acceptance. Every request is subject to Admin review, rate approval, vehicle availability and order confirmation.",
  },
  {
    title: "5. Payment Terms",
    text: "The standard company advance payment is 30%. Depending on the order, Admin may set an advance of 20%, 30% or 50%. Special approval may allow payment after delivery. The remaining amount shall be paid according to the approved order terms and applicable document verification.",
  },
  {
    title: "6. Invoices",
    text: "The transporter shall issue the applicable transport invoice. HK LOADX will not issue a separate commission invoice.",
  },
  {
    title: "7. Driver and Transporter Responsibilities",
    text: "Drivers and transporters must maintain valid driving licences, vehicle registration, permits, insurance and other legally required documents. They must handle goods responsibly and provide necessary trip and delivery updates.",
  },
  {
    title: "8. Cargo Information and Packaging",
    text: "Companies must provide accurate information about the goods, weight, quantity, nature of cargo and handling requirements. Goods must be properly packed and legally permitted for transportation.",
  },
  {
    title: "9. Goods-in-Transit Insurance",
    text: "Unless otherwise agreed in writing, the company must arrange applicable Goods-in-Transit or Marine Cargo Insurance before dispatch. The insured value should match the goods invoice value. Theft shall be covered only where expressly included in the insurance policy. HK LOADX Admin may verify the insurer, policy, insured value, validity and theft coverage before dispatch approval.",
  },
  {
    title: "10. Delivery and Proof of Delivery",
    text: "Delivery shall be recorded through applicable proof-of-delivery documents, acknowledgements or other approved records.",
  },
  {
    title: "11. Additional Charges",
    text: "Waiting, detention, loading, unloading, route changes and other additional charges shall apply only as approved by Admin and according to the agreed order terms.",
  },
  {
    title: "12. Cancellation and Refunds",
    text: "Order cancellation and refunds shall be governed by the separate HK LOADX Cancellation & Refund Policy and the approved order terms.",
  },
  {
    title: "13. Liability",
    text: "The responsibilities and liabilities of each party shall be determined by the actual service arrangement, agreed terms, applicable insurance coverage and applicable laws. Nothing in these Terms excludes liability that cannot legally be excluded.",
  },
  {
    title: "14. Prohibited Activities",
    text: "Users must not submit false information, misuse the platform, conduct unauthorized activities or bypass the agreed commercial arrangement.",
  },
  {
    title: "15. Account Suspension",
    text: "HK LOADX may restrict or suspend access in cases of fraud, misuse, false documents, non-payment or violation of these Terms, subject to applicable law.",
  },
  {
    title: "16. Force Majeure",
    text: "HK LOADX shall not be responsible for delays caused by events beyond reasonable control, subject to applicable law and the responsibilities agreed by the parties.",
  },
  {
    title: "17. Privacy",
    text: "Personal and business information shall be handled according to the HK LOADX Privacy Policy.",
  },
  {
    title: "18. Changes to Terms",
    text: "HK LOADX may update these Terms when necessary. Updated terms will be published on the website.",
  },
  {
    title: "19. Governing Law",
    text: "These Terms shall be governed by the laws of India. Disputes shall be subject to the jurisdiction of the competent courts, as applicable.",
  },
  {
    title: "20. Contact Information",
    text: "Email: info@hkloadx.com | Website: www.hkloadx.com",
  },
];

export default function TermsPage() {
  return (
    <main className="min-h-screen px-4 py-12 sm:px-6 lg:px-8">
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
            Terms & Conditions
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            Please read these terms carefully before using HK LOADX services.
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
          <p className="mt-3">© HK LOADX. All rights reserved.</p>
        </footer>
      </div>
    </main>
  );
}
