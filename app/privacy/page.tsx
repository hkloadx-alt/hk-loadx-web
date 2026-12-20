import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Read the HK LOADX Privacy Policy explaining how personal, business, vehicle and order-related information is collected and used.",
  alternates: {
    canonical: "/privacy",
  },
};

const sections = [
  {
    title: "1. Introduction",
    text: "HK LOADX respects the privacy of companies, drivers, transporters and visitors using its website and services. This policy explains how information may be collected, used and shared.",
  },
  {
    title: "2. Information We Collect",
    text: "We may collect names, mobile numbers, email addresses, business details, addresses, identity and verification documents, driving licence details, vehicle registration documents, permits, insurance documents, vehicle photographs, payment references, and order or delivery information.",
  },
  {
    title: "3. How We Use Information",
    text: "Information may be used for account registration, identity and business verification, coordinating transport orders, communicating with users, processing and verifying payments, maintaining service records, improving security and complying with applicable laws.",
  },
  {
    title: "4. Sharing of Information",
    text: "Relevant order and contact information may be shared with the assigned driver, transporter or service provider when required to fulfil an order. Information may also be disclosed where required by law or to protect the rights and security of HK LOADX and its users. We aim to avoid unnecessary disclosure of confidential business information.",
  },
  {
    title: "5. Documents and Security",
    text: "Verification documents and account information are handled for legitimate business and operational purposes. HK LOADX takes reasonable measures intended to protect information against unauthorized access, misuse or disclosure. No online storage or transmission method can be guaranteed to be completely secure.",
  },
  {
    title: "6. Payments",
    text: "Payment references and transaction details may be used to verify payments and maintain order records. Users should share payment information only through official HK LOADX communication channels. HK LOADX does not ask users to publish sensitive banking credentials on the website.",
  },
  {
    title: "7. Location and Trip Updates",
    text: "Location or trip-progress information may be collected when provided by users or required for order coordination. Real-time GPS tracking will be used only if such a feature is introduced and appropriately disclosed to users.",
  },
  {
    title: "8. Cookies and Technical Information",
    text: "The website may process basic technical information, such as browser, device and usage data, to operate, secure and improve the website. Any use of cookies or similar technologies will be subject to applicable requirements.",
  },
  {
    title: "9. Data Retention and User Requests",
    text: "Information may be retained for as long as reasonably necessary for service delivery, verification, record keeping, dispute resolution and legal compliance. Users may contact HK LOADX to raise privacy-related requests. Such requests will be handled subject to applicable laws and legitimate record-retention requirements.",
  },
  {
    title: "10. Updates and Contact",
    text: "This Privacy Policy may be updated from time to time. The updated version will be published on this page. For privacy-related questions, contact info@hkloadx.com.",
  },
];

export default function PrivacyPage() {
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
            Privacy Policy
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            Learn how HK LOADX handles personal, business and order-related information.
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