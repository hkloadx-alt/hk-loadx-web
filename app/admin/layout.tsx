import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};
export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <style>{`
        .admin-nav {
          position: sticky;
          top: 0;
          z-index: 50;
          background: rgba(7, 19, 38, 0.96);
          backdrop-filter: blur(16px);
          border-bottom: 1px solid rgba(234, 179, 8, 0.25);
        }

        .admin-logo {
          background: linear-gradient(90deg, #eab308, #fff1a8, #d4a017);
          background-size: 200% auto;
          color: transparent;
          background-clip: text;
          animation: goldShine 4s linear infinite;
        }

        @keyframes goldShine {
          to { background-position: 200% center; }
        }

        .admin-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 10px;
          color: #cbd5e1;
          transition: all 0.3s ease;
        }

        .admin-link:hover {
          color: #facc15;
          border-color: #d4a017;
          background: rgba(234,179,8,0.10);
          transform: translateY(-2px);
          box-shadow: 0 0 18px rgba(234,179,8,0.14);
        }

        .admin-visit {
          background: linear-gradient(110deg, #b8860b, #facc15, #b8860b);
          background-size: 200% auto;
          color: #111827;
          font-weight: 700;
          transition: all 0.3s ease;
        }

        .admin-visit:hover {
          background-position: right center;
          transform: translateY(-2px);
          box-shadow: 0 0 20px rgba(250,204,21,0.3);
        }

        @media (max-width: 760px) {
          .admin-nav > div { align-items: flex-start; padding-inline: 14px; gap: 12px; }
          .admin-nav nav { width: 100%; justify-content: flex-start; gap: 7px; }
          .admin-nav .admin-link { min-height: 44px; padding: 9px 11px; font-size: 13px; }
        }
        @media (max-width: 420px) {
          .admin-nav nav { display: flex; }
          .admin-nav .admin-link { flex: 1 1 calc(50% - 7px); min-width: 0; white-space: normal; justify-content: center; text-align: center; }
        }
      `}</style>

      <header className="admin-nav text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">

          <Link href="/admin" className="group">
            <div className="admin-logo text-2xl font-black tracking-wider">
              HK LOADX
            </div>
            <div className="text-[10px] tracking-[3px] text-slate-400">
              ENTERPRISE CONTROL PANEL
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-2">
            <Link href="/admin" className="admin-link">
              <span>⌂</span> Dashboard
            </Link>

            <Link href="/admin/companies" className="admin-link">
              <span>▣</span> Shippers
            </Link>

            <Link href="/admin/drivers" className="admin-link">
              <span>♙</span> Drivers
            </Link>

            <Link href="/admin/transporters" className="admin-link">
              <span>🚚</span> Transporters
            </Link>

            <Link href="/admin/enquiries" className="admin-link">
              <span>✉</span> Enquiries
            </Link>

            <Link href="/admin/guest-bookings" className="admin-link">
              <span>▤</span> Guest Bookings
            </Link>

            <Link href="/admin/payments" className="admin-link">
              <span>₹</span> Payments
            </Link>

            <Link href="/admin/super-control" className="admin-link">
              <span>⚙</span> Super Control
            </Link>

            <Link href="/" className="admin-link admin-visit">
              Visit Website ↗
            </Link>
          </nav>
        </div>
      </header>

      {children}
    </>
  );
}