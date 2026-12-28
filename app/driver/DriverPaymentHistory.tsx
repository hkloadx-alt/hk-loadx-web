type Payment = {
  id: string;
  amount: number;
  payment_stage: string | null;
  payment_method: string | null;
  transaction_reference: string | null;
  status: string;
  created_at: string;
  route: string;
  receiptUrl: string | null;
};

const money = (value: number) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function DriverPaymentHistory({ payments }: { payments: Payment[] }) {
  return (
    <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
      <h3 className="text-xl font-bold text-[#d4af57]">My Payment History</h3>
      <p className="mt-1 text-sm text-gray-400">Your recorded HK LOADX payouts and payment receipts.</p>
      {payments.length ? (
        <div className="mt-4 space-y-3">
          {payments.map((payment) => (
            <div key={payment.id} className="rounded-xl border border-gray-700 bg-[#071426] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{payment.route}</p>
                  <p className="mt-1 text-xs capitalize text-gray-400">{payment.payment_stage || "Payout"} · {payment.payment_method || "—"}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#d4af57]">{money(payment.amount)}</p>
                  <p className="text-xs capitalize text-emerald-300">{payment.status}</p>
                </div>
              </div>
              <p className="mt-2 text-xs text-gray-400">Reference: {payment.transaction_reference || "—"} · {new Date(payment.created_at).toLocaleDateString("en-IN")}</p>
              {payment.receiptUrl ? <a href={payment.receiptUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-[#d4af57] underline underline-offset-4">View payout receipt</a> : null}
            </div>
          ))}
        </div>
      ) : <p className="mt-4 text-sm text-gray-400">No driver payouts recorded yet.</p>}
    </section>
  );
}
