
export const instant = false;

import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";

export default async function AdminDashboard() {
  const supabase = await createClient();

  // Authentication and the independent Admin-role check can run together.
  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);

  const {
    data: { user },
    error: authError,
  } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;

  if (authError || !user || adminError || isAdmin !== true) {
    redirect("/login");
  }

  const [
    enquiriesResult,
    pendingResult,
    companiesResult,
    driversResult,
    loadsResult,
    pendingLoadsResult,
    recentEnquiriesResult,
  ] = await Promise.all([
    supabase.from("enquiries").select("id", { count: "exact", head: true }),
    supabase.from("enquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("companies").select("id", { count: "exact", head: true }),
    supabase.from("drivers").select("id", { count: "exact", head: true }),
    supabase.from("loads").select("id", { count: "exact", head: true }),
    supabase.from("loads").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("enquiries").select("id, status").order("created_at", { ascending: false }).limit(6),
  ]);

  const stats = [
    { title: "Total Enquiries", value: enquiriesResult.count ?? 0 },
    { title: "Pending Enquiries", value: pendingResult.count ?? 0 },
    { title: "Total Companies", value: companiesResult.count ?? 0 },
    { title: "Total Drivers", value: driversResult.count ?? 0 },
    { title: "Total Loads", value: loadsResult.count ?? 0 },
    { title: "Pending Loads", value: pendingLoadsResult.count ?? 0 },
  ];

  const cards = [
    {
      title: "Enquiries",
      description: "Manage customer enquiries.",
      href: "/admin/enquiries",
      icon: "✉",
    },
    {
      title: "Companies",
      description: "Company management.",
      href: "/admin/companies",
      icon: "▣",
    },
    {
      title: "Drivers",
      description: "Driver management.",
      href: "/admin/drivers",
      icon: "🚛",
    },
  ];

  const recentEnquiries = recentEnquiriesResult.data ?? [];

  return (
    <main className="min-h-screen bg-[#071426] p-6 text-white">
      <div className="mx-auto max-w-7xl">

        <header className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#d4af57]/30 pb-6">
          <div>
            <h1 className="text-3xl font-bold">
              HK <span className="text-[#d4af57]">LOADX</span>
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Enterprise Admin Dashboard
            </p>
          </div>

          <div className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-2">
            <p className="text-sm text-green-400">
              Admin Access Verified
            </p>
          </div>
        </header>

        <section>
          <h2 className="mb-2 text-2xl font-semibold">
            Welcome to Admin Panel
          </h2>
          <p className="text-gray-400">
            Your HK LOADX administration system is ready.
          </p>
        </section>

        {/* Dashboard Statistics */}
        <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
          {stats.map((stat) => (
            stat.title === "Pending Loads" ? (
              <Link
                key={stat.title}
                href="/admin/loads"
                className="block rounded-xl border border-[#d4af57]/30 bg-[#10233b] p-5 shadow-lg transition hover:-translate-y-1 hover:border-[#d4af57] hover:bg-[#163451]"
              >
                <p className="text-sm text-gray-400">{stat.title}</p>
                <p className="mt-3 text-3xl font-bold text-[#d4af57]">{stat.value}</p>
                <p className="mt-2 text-xs text-[#d4af57]">View Pending Loads →</p>
              </Link>
            ) : (
              <div
                key={stat.title}
                className="rounded-xl border border-[#d4af57]/30 bg-[#10233b] p-5 shadow-lg transition hover:-translate-y-1 hover:border-[#d4af57]"
              >
                <p className="text-sm text-gray-400">{stat.title}</p>
                <p className="mt-3 text-3xl font-bold text-[#d4af57]">{stat.value}</p>
              </div>
            )
          ))}
        </section>

        {/* Management Cards */}
        <section className="mt-8 grid gap-5 md:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="rounded-xl border border-[#d4af57]/20 bg-[#10233b] p-6 transition hover:-translate-y-1 hover:border-[#d4af57] hover:bg-[#163451]"
            >
              <div className="mb-4 text-3xl text-[#d4af57]">
                {card.icon}
              </div>
              <h3 className="text-lg font-semibold text-[#d4af57]">
                {card.title}
              </h3>
              <p className="mt-2 text-sm text-gray-400">
                {card.description}
              </p>
              <p className="mt-5 text-sm font-semibold text-[#d4af57]">
                Open Management →
              </p>
            </Link>
          ))}
        </section>

        {/* Recent Enquiries */}
        <section className="mt-10 rounded-xl border border-[#d4af57]/30 bg-[#10233b] p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-[#d4af57]">
                Recent Enquiries
              </h2>
              <p className="mt-1 text-sm text-gray-400">
                Latest enquiries received by HK LOADX.
              </p>
            </div>

            <Link
              href="/admin/enquiries"
              className="rounded-lg border border-[#d4af57]/40 px-4 py-2 text-sm text-[#d4af57] transition hover:bg-[#d4af57] hover:text-[#071426]"
            >
              View All →
            </Link>
          </div>

          {recentEnquiriesResult.error ? (
            <p className="text-sm text-red-400">
              Unable to load recent enquiries.
            </p>
          ) : recentEnquiries.length === 0 ? (
            <p className="py-6 text-center text-gray-400">
              No enquiries received yet.
            </p>
          ) : (
            <div className="space-y-3">
              {recentEnquiries.map((enquiry) => (
                <div
                  key={enquiry.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#071426] p-4"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      Enquiry #{enquiry.id.slice(0, 8)}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Status: {enquiry.status || "Not Updated"}
                    </p>
                  </div>

                  <span className="rounded-full border border-[#d4af57]/30 px-3 py-1 text-xs text-[#d4af57]">
                    {enquiry.status || "New"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
