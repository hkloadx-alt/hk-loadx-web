
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import OrderForm from "./OrderForm";
import CompanyRateNegotiation from "./CompanyRateNegotiation";
import CompanyPayments from "./CompanyPayments";
import CompanyGuestBookings from "./CompanyGuestBookings";
import CompanyInsurance from "./CompanyInsurance";
import TripLocationViewer from "../components/TripLocationViewer";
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
          <h1 className="text-xl font-bold">Shipper Record Not Found</h1>
          <p className="mt-3 text-sm text-gray-300">
            Your Shipper registration record could not be loaded.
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
    verificationStatus === "rejected" ||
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
            <h2 className="text-2xl font-bold">Shipper Registration Status</h2>

            <p className="mt-5 text-lg font-semibold capitalize text-[#d4af57]">
              {verificationStatus.replaceAll("_", " ")}
            </p>

            {verificationStatus === "pending" ? (
              <p className="mt-3 text-sm text-gray-300">
                Your Shipper account is being reviewed. Please contact HK LOADX support if you need assistance.
              </p>
            ) : verificationStatus === "rejected" ? (
              <p className="mt-3 text-sm text-red-300">
                Your Shipper registration has been rejected.
                Please contact HK LOADX Admin for assistance.
              </p>
            ) : (
              <p className="mt-3 text-sm text-yellow-300">
                Your Shipper account is currently inactive.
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

  const { data: transportOrders, error: ordersError } = await supabase
    .from("loads")
    .select(`
      id,
      pickup_city,
      drop_city,
      material_type,
      truck_type,
      weight,
      pickup_date,
      company_rate,
      final_company_rate,
      company_advance_percent,
      company_offer_rate,
      rate_negotiation_status,
      negotiation_rounds,
      status,
      created_at
    `)
    .eq("company_id", company.id)
    .order("created_at", { ascending: false });

  const activeTripOrders = (transportOrders || []).filter((order) => order.status === "in_transit");
  const activeTripLoadIds = activeTripOrders.map((order) => order.id);
  const { data: companyTripLocationRows } = activeTripLoadIds.length
    ? await supabase
        .from("driver_trip_locations")
        .select("load_id, latitude, longitude, accuracy_m, updated_at, ended_at")
        .in("load_id", activeTripLoadIds)
    : { data: [] };
  const companyTripLocationByLoadId = new Map(
    (companyTripLocationRows || []).map((location) => [location.load_id, location])
  );

  const { data: insuranceRows } = await supabase
    .from("load_insurance_documents")
    .select("load_id, insurer_name, policy_number, verification_status, admin_note")
    .eq("company_id", company.id);

  const insuranceByLoad = new Map((insuranceRows || []).map((item) => [item.load_id, item]));

  const verifiedProofLoadIds = new Set<string>();
  const proofLoadIds = (transportOrders || []).map((order) => order.id);
  if (proofLoadIds.length > 0) {
    const { data: verifiedProofs } = await supabase
      .from("load_delivery_proofs")
      .select("load_id")
      .in("load_id", proofLoadIds)
      .eq("verification_status", "verified");
    for (const proof of verifiedProofs || []) verifiedProofLoadIds.add(proof.load_id);
  }

  const { data: paymentRows } = await supabase
    .from("payments")
    .select("id, load_id, amount, status, payment_stage, payment_method, transaction_reference, receipt_document_path, created_at")
    .eq("company_id", company.id)
    .eq("payment_type", "company_payment")
    .order("created_at", { ascending: false });

  const paymentReceiptPaths = (paymentRows || [])
    .map((payment) => payment.receipt_document_path)
    .filter((path): path is string => Boolean(path));
  const paymentReceiptUrls = new Map<string, string>();
  if (paymentReceiptPaths.length > 0) {
    const { data: signedReceipts } = await supabase.storage
      .from("hkloadx-private-documents")
      .createSignedUrls(paymentReceiptPaths, 3600);
    for (let index = 0; index < paymentReceiptPaths.length; index++) {
      const signedUrl = signedReceipts?.[index]?.signedUrl;
      if (signedUrl) paymentReceiptUrls.set(paymentReceiptPaths[index], signedUrl);
    }
  }
  const companyPayments = (paymentRows || []).map((payment) => ({
    ...payment,
    receiptUrl: payment.receipt_document_path
      ? paymentReceiptUrls.get(payment.receipt_document_path) || null
      : null,
  }));

  const { data: guestBookings, error: guestBookingsError } = await supabase.rpc("get_company_guest_bookings");

  type NegotiationEvent = {
    id: string;
    load_id: string;
    actor_role: string;
    event_type: string;
    offered_rate: number | null;
    message: string | null;
    round_no: number;
    created_at: string;
  };

  const negotiationHistoryByLoad: Record<string, NegotiationEvent[]> = {};
  const orderIds = (transportOrders || []).map((order) => order.id);

  if (orderIds.length > 0) {
    const { data: negotiationEvents } = await supabase
      .from("load_rate_negotiations")
      .select("id, load_id, actor_role, event_type, offered_rate, message, round_no, created_at")
      .in("load_id", orderIds)
      .order("created_at", { ascending: true });

    for (const event of (negotiationEvents || []) as NegotiationEvent[]) {
      if (!negotiationHistoryByLoad[event.load_id]) {
        negotiationHistoryByLoad[event.load_id] = [];
      }
      negotiationHistoryByLoad[event.load_id].push(event);
    }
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
              Shipper Dashboard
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
            {company.company_name || "HK LOADX Shipper"}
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
              Your email is verified and your Shipper account is active.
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
              Your Shipper account is active.
            </p>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
          <h3 className="text-xl font-bold">Shipper Information</h3>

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

        <section className="mt-6 rounded-2xl border border-[#d4af57]/30 bg-[#10233b] p-6">
          <h3 className="text-xl font-bold text-[#d4af57]">New Transport Order</h3>
          <p className="mt-2 text-sm text-gray-300">Submit your new transport requirements to HK LOADX.</p>
          <div className="mt-5">
            <OrderForm />
          </div>
        </section>

        <CompanyInsurance records={(transportOrders || []).map((order) => {
          const insurance = insuranceByLoad.get(order.id);
          return {
            load_id: order.id,
            pickup_city: order.pickup_city,
            drop_city: order.drop_city,
            pickup_date: order.pickup_date,
            verification_status: insurance?.verification_status || "not_submitted",
            admin_note: insurance?.admin_note || null,
            insurer_name: insurance?.insurer_name || "",
            policy_number: insurance?.policy_number || "",
          };
        })} />

        <CompanyPayments loads={(transportOrders || []).map((order) => ({ id: order.id, pickup_city: order.pickup_city, drop_city: order.drop_city, final_company_rate: order.final_company_rate, company_advance_percent: order.company_advance_percent, status: order.status, deliveryProofVerified: verifiedProofLoadIds.has(order.id) }))} payments={companyPayments || []} userId={user.id} />

        <CompanyGuestBookings bookings={guestBookings || []} error={guestBookingsError?.message || null} />

       <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
  <h3 className="text-xl font-bold text-[#d4af57]">
    My Transport Orders
  </h3>

          <div className="mt-6 border-t border-[#d4af57]/20 pt-5">
            <h4 className="text-lg font-semibold text-white">Submitted Requests</h4>

            {ordersError ? (
              <p className="mt-3 text-sm text-red-300">
                Unable to load transport orders. Please refresh or contact HK LOADX support.
              </p>
            ) : transportOrders && transportOrders.length > 0 ? (
              <div className="mt-4 grid gap-3">
                {transportOrders.map((order) => (
                  <div key={order.id} className="rounded-xl border border-white/10 bg-[#071426] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="font-semibold">{order.pickup_city} → {order.drop_city}</p>
                      <span className="rounded-full bg-[#d4af57]/15 px-3 py-1 text-xs font-semibold capitalize text-[#d4af57]">
                        {order.status.replaceAll("_", " ")}
                      </span>
                    </div>
                    {order.status === "in_transit" && (
                      <div className="mt-4">
                        <TripLocationViewer
                          loadId={order.id}
                          route={`${order.pickup_city} → ${order.drop_city}`}
                          initialLocation={companyTripLocationByLoadId.get(order.id) || null}
                        />
                      </div>
                    )}
                    <div className="mt-3 grid gap-2 text-sm text-gray-300 sm:grid-cols-2">
                      <p>Order ID: {order.id.slice(0, 8)}</p>
                      <p>Material: {order.material_type || "Not specified"}</p>
                      <p>Truck Type: {order.truck_type || "Not specified"}</p>
                      <p>Weight: {order.weight || "Not specified"}</p>
                      <p>Pickup Date: {order.pickup_date ? new Date(`${order.pickup_date}T00:00:00`).toLocaleDateString("en-IN") : "Not specified"}</p>
                      <p>Request Date: {new Date(order.created_at).toLocaleDateString("en-IN")}</p>
                      <p>HK LOADX Rate: {order.company_rate != null ? `₹${Number(order.company_rate).toLocaleString("en-IN")}` : "Awaiting Admin rate"}</p>
                    </div>

                    <CompanyRateNegotiation
                      loadId={order.id}
                      quote={order.company_rate}
                      companyOffer={order.company_offer_rate}
                      finalRate={order.final_company_rate}
                      negotiationStatus={order.rate_negotiation_status}
                      rounds={order.negotiation_rounds}
                      history={negotiationHistoryByLoad[order.id] || []}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-400">No transport orders submitted yet.</p>
            )}
          </div>
</section>


        <p className="mt-8 text-center text-xs text-gray-500">
          Connecting India. Delivering Trust.
        </p>
      </div>
    </main>
  );
}
