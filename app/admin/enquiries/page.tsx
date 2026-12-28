import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/server";
import EnquiryFilters from "./EnquiryFilters";

export const instant = false;

export default async function EnquiriesPage() {
  const supabase = await createClient();

  // Run the independent authentication and role checks concurrently.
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

  const {
    data: enquiries,
    error: enquiryError,
  } = await supabase
    .from("enquiries")
    .select(
      "id, enquiry_type, full_name, mobile, email, message, status, created_at"
    )
    .order("created_at", { ascending: false });

  return (
    <main className="min-h-screen bg-[#071426] p-6 text-white">
      <div className="mx-auto max-w-7xl">

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#d4af57]/30 pb-5">
          <div>
            <h1 className="text-3xl font-bold">
              HK <span className="text-[#d4af57]">LOADX</span>
            </h1>
            <p className="mt-2 text-gray-400">
              Enquiry Management
            </p>
          </div>

          <Link
            href="/admin"
            className="rounded-lg border border-[#d4af57]/40 px-4 py-2 text-sm text-[#d4af57] hover:bg-[#d4af57]/10"
          >
            Back to Dashboard
          </Link>
        </header>

        <section className="mb-6">
          <h2 className="text-2xl font-semibold">
            Customer Enquiries
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            View and manage customer enquiries.
          </p>
        </section>

        {enquiryError ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-300">
            Enquiries load failed: {enquiryError.message}
          </div>
        ) : (
          <>
            <div className="mb-5 rounded-xl border border-[#d4af57]/20 bg-[#10233b] p-5">
              <p className="text-sm text-gray-400">
                Total Enquiries
              </p>
              <p className="mt-2 text-3xl font-bold text-[#d4af57]">
                {enquiries?.length ?? 0}
              </p>
            </div>

            <EnquiryFilters enquiries={enquiries ?? []} />
          </>
        )}

      </div>
    </main>
  );
}
