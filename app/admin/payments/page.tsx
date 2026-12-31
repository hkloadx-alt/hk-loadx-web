import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import PaymentManager from "./PaymentManager";

export const instant = false;

export default async function AdminPaymentsPage() {
  const supabase = await createClient();
  // Authentication and the independent Admin-role check can run together.
  const [authResult, adminResult] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);

  const { data: { user }, error: authError } = authResult;
  const { data: isAdmin, error: adminError } = adminResult;

  if (authError || !user || adminError || isAdmin !== true) redirect("/login");

  const [
    paymentsResult,
    loadsResult,
    companiesResult,
    driversResult,
    payeesResult,
  ] = await Promise.all([
    supabase.from("payments").select("*").order("created_at", { ascending: false }).limit(300),
    supabase.from("loads").select("id, company_id, pickup_city, drop_city, status, final_company_rate, final_transporter_rate, company_advance_percent, payee_type, assigned_to, transporter_payee_id, assigned_transporter_vehicle_id, assigned_transporter_id").order("created_at", { ascending: false }).limit(300),
    supabase.from("companies").select("id, company_name"),
    supabase.from("drivers").select(`
      id,
      user_id,
      profiles:profiles!drivers_user_id_fkey (full_name)
    `),
    supabase.from("transporter_payees").select("id, transporter_name, is_active"),
  ]);

  const payments = paymentsResult.data || [];
  const loads = loadsResult.data || [];
  const companies = companiesResult.data || [];
  const drivers = driversResult.data || [];
  const payees = payeesResult.data || [];
  const loadIds = loads.map((load) => load.id);
  const verifiedProofResult = loadIds.length
    ? await supabase.from("load_delivery_proofs").select("load_id").in("load_id", loadIds).eq("verification_status", "verified")
    : { data: [], error: null };
  const verifiedProofLoadIds = new Set((verifiedProofResult.data || []).map((proof) => proof.load_id));

  const companyById = new Map(companies.map((company) => [company.id, company.company_name]));
  const driverById = new Map(drivers.map((driver) => {
    const profile = Array.isArray(driver.profiles) ? driver.profiles[0] : driver.profiles;
    return [driver.id, profile?.full_name || "Assigned driver"];
  }));
  const driverIdByUserId = new Map(drivers.map((driver) => [driver.user_id, driver.id]));
  const payeeById = new Map(payees.map((payee) => [payee.id, payee.transporter_name]));
  const loadById = new Map(loads.map((load) => [load.id, load]));

  // Sign all visible pending company receipts in one Storage request.
  const receiptPaths = Array.from(
    new Set(
      payments
        .filter(
          (payment) =>
            payment.status === "pending" &&
            payment.payment_type === "company_payment" &&
            payment.payment_direction === "incoming" &&
            Boolean(payment.receipt_document_path)
        )
        .map((payment) => payment.receipt_document_path as string)
    )
  );
  const receiptUrlsResult = receiptPaths.length
    ? await supabase.storage
        .from("hkloadx-private-documents")
        .createSignedUrls(receiptPaths, 300)
    : { data: [], error: null };
  const receiptUrlByPath = new Map(
    (receiptUrlsResult.data || [])
      .filter((item) => item.signedUrl)
      .map((item) => [item.path, item.signedUrl])
  );

  const paymentRows = payments.map((payment) => {
    const load = loadById.get(payment.load_id);
    const recipient = payment.payment_type === "driver_settlement"
      ? driverById.get(payment.driver_id) || "Driver"
      : payment.payment_type === "transporter_settlement"
        ? payeeById.get(payment.transporter_payee_id) || "Transporter"
        : companyById.get(payment.company_id) || "Company";
    return {
      ...payment,
      receiptUrl: payment.receipt_document_path
        ? receiptUrlByPath.get(payment.receipt_document_path) || null
        : null,
      companyName: companyById.get(payment.company_id) || "Company",
      recipient,
      route: load ? `${load.pickup_city} → ${load.drop_city}` : "Load details unavailable",
    };
  });

  const payoutLoads = loads.map((load) => ({
    ...load,
    deliveryProofVerified: verifiedProofLoadIds.has(load.id),
    companyName: companyById.get(load.company_id) || "Company",
    payeeName: load.payee_type === "transporter"
      ? payeeById.get(load.transporter_payee_id) || "Transporter payee not selected"
      : driverById.get(driverIdByUserId.get(load.assigned_to || "") || "") || "Assigned driver",
  }));

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-white sm:p-6">
      <div className="mx-auto max-w-7xl">
        <h1 className="text-3xl font-bold text-yellow-400">Payments & Payouts</h1>
        <p className="mb-8 mt-2 text-slate-400">
          Verify company payments and record driver / transporter payouts.
        </p>
        {(paymentsResult.error || loadsResult.error) && (
          <div className="mb-5 rounded-lg border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-300">
            Unable to load financial records. {paymentsResult.error?.message || loadsResult.error?.message}
          </div>
        )}
        <PaymentManager payments={paymentRows} loads={payoutLoads} />
      </div>
    </main>
  );
}
