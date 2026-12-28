type Payment = {
  id: string;
  load_id: string;
  amount: number;
  status: string;
  payment_stage: string | null;
  payment_method: string | null;
  transaction_reference: string | null;
  paid_at: string | null;
  created_at: string;
};

type Load = { id: string; pickup_city: string; drop_city: string };

const money = (value: number) => `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function DriverPaymentHistory({ payments, loads }: { payments: Payment[]; loads: Load[] }) {
  const loadById = new Map(loads.map((load) => [load.id, load]));

  return (
    <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
      <h3 className="text-xl font-bold text-[#d4af57]">My Payment History</h3>
      <p className="mt-1 text-sm text-gray-400">Payouts recorded by HK LOADX for your assignments.</p>
      {payments.length === 0 ? (
        <p className="mt-4 text-sm text-gray-400">No driver payouts recorded yet.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {payments.map((payment) => {
            const load = loadById.get(payment.load_id);
            return (
              <div key={payment.id} className="rounded-xl border border-white/10 bg-[#071426] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{load ? `${load.pickup_city} → ${load.drop_city}` : `Load ${payment.load_id.slice(0, 8)}`}</p>
                  <span className={payment.status === "paid" ? "text-xs font-semibold text-emerald-300" : "text-xs font-semibold text-amber-300"}>
                    {payment.status === "paid" ? "Paid" : payment.status.replaceAll("_", " ")}
                  </span>
                </div>
                <div className="mt-3 grid gap-2 text-sm text-gray-300 sm:grid-cols-2">
                  <p>Amount: <span className="font-semibold text-[#d4af57]">{money(payment.amount)}</span></p>
                  <p>Stage: <span className="capitalize">{payment.payment_stage || "—"}</span></p>
                  <p>Payment date: {new Date(payment.paid_at || payment.created_at).toLocaleString("en-IN")}</p>
                  <p>Method: {payment.payment_method === "upi" ? "UPI" : payment.payment_method === "bank_transfer" ? "Bank transfer" : "—"}</p>
                  <p className="sm:col-span-2">Transaction reference: {payment.transaction_reference || "—"}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
