
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";

export const instant = false;

async function logout() {
  "use server";

  const supabase = await createClient();
  await supabase.auth.signOut();

  redirect("/login/company");
}

export default async function CompanyDashboard() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login/company");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, phone, role, preferred_language")
    .eq("id", user.id)
    .single();

  if (profileError || profile?.role !== "company") {
    await supabase.auth.signOut();
    redirect("/login/company");
  }

  const { data: company, error: companyError } = await supabase
    .from("companies")
    .select(`
      id,
      company_name,
      email,
      phone,
      gstin,
      address,
      verification_status,
      account_status,
      created_at
    `)
    .eq("user_id", user.id)
    .maybeSingle();

  if (companyError || !company) {
    return (
      <main className="min-h-screen bg-[#071426] px-4 py-10 text-white">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-500/30 bg-[#10233b] p-6">
          <h1 className="text-xl font-bold">Company Record Not Found</h1>
          <p className="mt-3 text-sm text-gray-300">
            Your company registration record could not be loaded.
            Please contact HK LOADX Admin.
          </p>
          <form action={logout} className="mt-5">
            <button className="rounded-lg bg-[#d4af57] px-5 py-2 font-semibold text-[#071426]">
              Logout
            </button>
          </form>
        </div>
      </main>
    );
  }

  const verificationStatus = company.verification_status || "pending";
  const accountStatus = company.account_status || "inactive";

  if (
    verificationStatus !== "approved" ||
    accountStatus !== "active"
  ) {
    return (
      <main className="min-h-screen bg-[#071426] px-4 py-10 text-white">
        <div className="mx-auto max-w-3xl">
          <header className="flex items-center justify-between border-b border-[#d4af57]/30 pb-5">
            <h1 className="text-2xl font-bold">
              HK <span className="text-[#d4af57]">LOADX</span>
            </h1>
            <form action={logout}>
              <button className="rounded-lg border border-[#d4af57]/50 px-5 py-2 text-sm text-[#d4af57]">
                Logout
              </button>
            </form>
          </header>

          <section className="mt-10 rounded-2xl border border-[#d4af57]/30 bg-[#10233b] p-7">
            <h2 className="text-2xl font-bold">Company Registration Status</h2>

            <p className="mt-5 text-lg font-semibold capitalize text-[#d4af57]">
              {verificationStatus.replaceAll("_", " ")}
            </p>

            {verificationStatus === "pending" ? (
              <p className="mt-3 text-sm text-gray-300">
                Your registration is awaiting Admin approval.
                You will receive access after your company is approved.
              </p>
            ) : verificationStatus === "rejected" ? (
              <p className="mt-3 text-sm text-red-300">
                Your company registration has been rejected.
                Please contact HK LOADX Admin for assistance.
              </p>
            ) : (
              <p className="mt-3 text-sm text-yellow-300">
                Your company account is currently inactive.
                Please contact HK LOADX Admin.
              </p>
            )}

            <p className="mt-5 text-sm text-gray-400">
              Account Status: {accountStatus}
            </p>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#071426] px-4 py-10 text-white">
      <div className="mx-auto max-w-5xl">

        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d4af57]/30 pb-6">
          <div>
            <h1 className="text-2xl font-bold">
              HK <span className="text-[#d4af57]">LOADX</span>
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Company Dashboard
            </p>
          </div>

          <form action={logout}>
            <button className="rounded-lg border border-[#d4af57]/50 px-5 py-2 text-sm text-[#d4af57] hover:bg-[#d4af57] hover:text-[#071426]">
              Logout
            </button>
          </form>
        </header>

        <section className="mt-8 rounded-2xl border border-[#d4af57]/30 bg-[#10233b] p-6">
          <p className="text-sm text-gray-400">Welcome</p>

          <h2 className="mt-2 text-2xl font-bold">
            {company.company_name || "HK LOADX Company"}
          </h2>

          <p className="mt-2 text-sm text-gray-300">
            Contact Person: {profile.full_name || "Not added"}
          </p>

          <p className="mt-1 text-sm text-gray-300">
            {company.email || user.email}
          </p>

          <p className="mt-1 text-sm text-gray-300">
            {company.phone || profile.phone || "Phone not added"}
          </p>
        </section>

        <section className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
            <h3 className="font-semibold text-gray-300">
              Verification Status
            </h3>
            <p className="mt-3 text-xl font-bold capitalize text-green-400">
              {verificationStatus}
            </p>
            <p className="mt-2 text-sm text-gray-400">
              Your company has been approved by HK LOADX Admin.
            </p>
          </div>

          <div className="rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
            <h3 className="font-semibold text-gray-300">
              Account Status
            </h3>
            <p className="mt-3 text-xl font-bold capitalize text-green-400">
              {accountStatus}
            </p>
            <p className="mt-2 text-sm text-gray-400">
              Your company account is active.
            </p>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
          <h3 className="text-xl font-bold">Company Information</h3>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-sm text-gray-400">GSTIN</p>
              <p className="mt-1 font-medium">
                {company.gstin || "Not provided"}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-400">Contact Number</p>
              <p className="mt-1 font-medium">
                {company.phone || "Not provided"}
              </p>
            </div>

            <div className="sm:col-span-2">
              <p className="text-sm text-gray-400">Business Address</p>
              <p className="mt-1 font-medium">
                {company.address || "Not provided"}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-400">Registration Date</p>
              <p className="mt-1 font-medium">
                {company.created_at
                  ? new Date(company.created_at).toLocaleDateString("en-IN")
                  : "Not available"}
              </p>
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
          <h3 className="text-xl font-bold">My Transport Orders</h3>
          <p className="mt-3 text-sm text-gray-400">
            Your transport order management section will be available
            in the next development stage.
          </p>
        </section>

        <p className="mt-8 text-center text-xs text-gray-500">
          Connecting India. Delivering Trust.
        </p>
      </div>
    </main>
  );
}
