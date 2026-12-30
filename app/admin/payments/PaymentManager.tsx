"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { recordOutgoingPayout, reviewCompanyPayment } from "./actions";

type Payment = {
  id: string;
  load_id: string;
  company_id: string | null;
  driver_id: string | null;
  transporter_payee_id: string | null;
  payment_type: string;
  amount: number;
  payment_method: string | null;
  transaction_reference: string | null;
  receipt_document_path: string | null;
  receiptUrl: string | null;
  status: string;
  payment_direction: string | null;
  payment_stage: string | null;
  admin_note: string | null;
  created_at: string;
  companyName: string;
  recipient: string;
  route: string;
};

type PayoutLoad = {
  id: string;
  company_id: string | null;
  pickup_city: string;
  drop_city: string;
  status: string;
  final_company_rate: number | null;
  final_transporter_rate: number | null;
  company_advance_percent: number | null;
  payee_type: string | null;
  assigned_to: string | null;
  transporter_payee_id: string | null;
  companyName: string;
  payeeName: string;
  deliveryProofVerified: boolean;
};

const money = (value: number | string | null | undefined) =>
  `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function PaymentManager({
  payments,
  loads,
}: {
  payments: Payment[];
  loads: PayoutLoad[];
}) {
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loadId, setLoadId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"bank_transfer" | "upi">("bank_transfer");
  const [reference, setReference] = useState("");
  const [stage, setStage] = useState<"advance" | "balance" | "full">("advance");
  const [payoutNote, setPayoutNote] = useState("");
  const [message, setMessage] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);

  const incoming = useMemo(
    () => payments.filter((payment) => payment.payment_type === "company_payment" && payment.payment_direction === "incoming"),
    [payments]
  );
  const outgoing = useMemo(
    () => payments.filter((payment) => payment.payment_direction === "outgoing"),
    [payments]
  );
  const pendingIncoming = useMemo(
    () => incoming.filter((payment) => payment.status === "pending"),
    [incoming]
  );
  const payoutLoadBlockReason = (load: PayoutLoad) => {
    const missing: string[] = [];
    if (!load.final_company_rate || load.final_company_rate <= 0) missing.push("final company rate");
    if (!load.final_transporter_rate || load.final_transporter_rate <= 0) missing.push("transporter rate");
    if (!load.payee_type) missing.push("payee type");
    else if (load.payee_type === "transporter" && !load.transporter_payee_id) missing.push("transporter payee");
    else if (load.payee_type !== "transporter" && !load.assigned_to) missing.push("assigned driver");
    return missing.length ? `Missing: ${missing.join(", ")}` : "";
  };
  const selectedLoad = useMemo(
    () => loads.find((load) => load.id === loadId) || null,
    [loads, loadId]
  );
  // These totals depend only on the server-provided payment list. Memoize them
  // so typing notes or editing payout fields does not rescan all payment rows.
  const { paidCompanyByLoad, paidOutgoingByLoad } = useMemo(() => {
    const paidCompanyByLoad = new Map<string, number>();
    const paidOutgoingByLoad = new Map<string, number>();
    for (const payment of payments) {
      if (payment.status !== "paid") continue;
      if (payment.payment_type === "company_payment" && payment.payment_direction === "incoming") {
        paidCompanyByLoad.set(payment.load_id, (paidCompanyByLoad.get(payment.load_id) || 0) + Number(payment.amount));
      }
      if (payment.payment_direction === "outgoing") {
        paidOutgoingByLoad.set(payment.load_id, (paidOutgoingByLoad.get(payment.load_id) || 0) + Number(payment.amount));
      }
    }
    return { paidCompanyByLoad, paidOutgoingByLoad };
  }, [payments]);
  const selectedCompanyPaid = selectedLoad ? paidCompanyByLoad.get(selectedLoad.id) || 0 : 0;
  const selectedOutgoing = selectedLoad ? paidOutgoingByLoad.get(selectedLoad.id) || 0 : 0;
  const companyAdvanceRequired = selectedLoad?.final_company_rate && selectedLoad.company_advance_percent
    ? selectedLoad.final_company_rate * selectedLoad.company_advance_percent / 100
    : 0;
  const transporterRemaining = selectedLoad?.final_transporter_rate
    ? Math.max(0, selectedLoad.final_transporter_rate - selectedOutgoing)
    : 0;
  const deliveryVerified = selectedLoad?.status === "delivered" && selectedLoad.deliveryProofVerified;
  const advanceLimit = selectedLoad?.final_transporter_rate && selectedLoad.company_advance_percent
    ? selectedLoad.final_transporter_rate * selectedLoad.company_advance_percent / 100
    : 0;
  const advanceAllowed = Boolean(selectedLoad && selectedCompanyPaid >= companyAdvanceRequired && selectedOutgoing === 0 && advanceLimit > 0);
  const balanceAllowed = Boolean(selectedLoad && selectedOutgoing > 0 && deliveryVerified && transporterRemaining > 0);
  const fullAllowed = Boolean(selectedLoad && selectedOutgoing === 0 && deliveryVerified);
  const stageAllowed = stage === "advance" ? advanceAllowed : stage === "balance" ? balanceAllowed : fullAllowed;
  const payoutAmountLimit = stage === "advance" ? advanceLimit : stage === "balance" ? transporterRemaining : (selectedLoad?.final_transporter_rate || 0);
  const stageBlockReason = !selectedLoad ? "Select a load first." : stage === "advance" && selectedCompanyPaid < companyAdvanceRequired ? "Verify the full company advance before paying transporter advance." : stage === "advance" && selectedOutgoing > 0 ? "An advance payout is already recorded. Use Balance after verified delivery." : stage === "balance" && selectedOutgoing <= 0 ? "Record the transporter advance before balance settlement." : (stage === "balance" || stage === "full") && !deliveryVerified ? "Balance / Full payout is available only after delivery and Admin-verified POD." : stage === "balance" && transporterRemaining <= 0 ? "No transporter balance remains." : "";

  async function review(payment: Payment, action: "verify" | "reject") {
    setBusyId(payment.id);
    setMessage("");
    try {
      const result = await reviewCompanyPayment(payment.id, action, notes[payment.id] || "");
      setMessage(result.message);
      if (result.success) router.refresh();
    } catch {
      setMessage("Payment review failed. Please retry.");
    } finally {
      setBusyId(null);
    }
  }

  async function submitPayout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!loadId) {
      setMessage("Select a load first.");
      return;
    }
    if (!stageAllowed) {
      setMessage(stageBlockReason || "This payout stage is not available yet.");
      return;
    }
    const enteredAmount = Number(amount);
    if (!Number.isFinite(enteredAmount) || enteredAmount <= 0 || enteredAmount > payoutAmountLimit || ((stage === "balance" || stage === "full") && enteredAmount !== payoutAmountLimit)) {
      setMessage(stage === "advance" ? "Advance amount must be positive and not exceed " + money(payoutAmountLimit) + "." : (stage === "balance" ? "Balance" : "Full") + " payout amount must be exactly " + money(payoutAmountLimit) + ".");
      return;
    }
    setBusyId("payout");
    setMessage("");
    try {
      const result = await recordOutgoingPayout({
        loadId,
        amount: Number(amount),
        paymentMethod: method,
        transactionReference: reference,
        paymentStage: stage,
        adminNote: payoutNote,
        driverUserId: selectedLoad?.payee_type === "driver" ? selectedLoad.assigned_to : null,
        receiptFile: selectedLoad?.payee_type === "driver" ? receiptFile : null,
      });
      setMessage(result.message);
      if (result.success) {
        setAmount("");
        setReference("");
        setPayoutNote("");
        setReceiptFile(null);
        router.refresh();
      }
    } catch {
      setMessage("Payout could not be recorded. Please retry.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      {message && (
        <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3 text-sm text-yellow-200">
          {message}
        </div>
      )}

      <section className="rounded-xl border border-slate-700 bg-slate-900 p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-yellow-400">Company Payments Awaiting Verification</h2>
            <p className="mt-1 text-sm text-slate-400">Only verified incoming payments count toward payout eligibility.</p>
          </div>
          <span className="rounded-full border border-yellow-500/30 px-3 py-1 text-sm text-yellow-300">{pendingIncoming.length} pending</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-800 text-yellow-300">
              <tr>
                <th className="p-3">Company / Route</th>
                <th className="p-3">Amount / Stage</th>
                <th className="p-3">Method / UTR</th>
                <th className="p-3">Receipt path</th>
                <th className="p-3">Admin review</th>
              </tr>
            </thead>
            <tbody>
              {pendingIncoming.length ? pendingIncoming.map((payment) => (
                <tr key={payment.id} className="border-t border-slate-700 align-top">
                  <td className="p-3">
                    <p className="font-semibold">{payment.companyName}</p>
                    <p className="mt-1 text-xs text-slate-400">{payment.route}</p>
                    <p className="mt-1 text-[11px] text-slate-500">Load {payment.load_id.slice(0, 8)}</p>
                  </td>
                  <td className="p-3">
                    <p className="font-semibold text-white">{money(payment.amount)}</p>
                    <p className="text-xs capitalize text-slate-400">{payment.payment_stage || "—"}</p>
                  </td>
                  <td className="p-3">
                    <p>{payment.payment_method || "—"}</p>
                    <p className="text-xs text-slate-400">{payment.transaction_reference || "—"}</p>
                  </td>
                  <td className="p-3 text-xs">{payment.receiptUrl ? <a href={payment.receiptUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-yellow-300 underline underline-offset-4">View receipt</a> : payment.receipt_document_path ? <span className="text-amber-300">Receipt unavailable</span> : <span className="text-slate-500">Not attached</span>}</td>
                  <td className="w-64 p-3">
                    <textarea
                      value={notes[payment.id] || ""}
                      onChange={(event) => setNotes((current) => ({ ...current, [payment.id]: event.target.value }))}
                      placeholder="Required reason if rejecting"
                      rows={2}
                      className="mb-2 w-full rounded border border-slate-700 bg-slate-950 p-2 text-xs text-white"
                    />
                    <div className="flex gap-2">
                      <button disabled={busyId === payment.id} onClick={() => review(payment, "verify")} className="rounded bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Verify</button>
                      <button disabled={busyId === payment.id || (notes[payment.id] || "").trim().length < 2} onClick={() => review(payment, "reject")} className="rounded border border-red-500/50 px-3 py-2 text-xs font-semibold text-red-300 disabled:opacity-40">Reject</button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={5} className="p-8 text-center text-slate-400">No company payments awaiting verification.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-slate-700 bg-slate-900 p-4 sm:p-6">
        <h2 className="text-xl font-semibold text-yellow-400">Record Driver / Transporter Payout</h2>
        <p className="mb-5 mt-1 text-sm text-slate-400">Payout is validated by the database: company advance first, and verified delivery proof before balance settlement.</p>
        <form onSubmit={submitPayout} className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm text-slate-300 sm:col-span-2">
            Load / Recipient
            <select required value={loadId} onChange={(event) => { setLoadId(event.target.value); setAmount(""); }} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white">
              <option value="">Select load</option>
              {loads.map((load) => {
                const blockReason = payoutLoadBlockReason(load);
                return (
                  <option key={load.id} value={load.id} disabled={Boolean(blockReason)}>
                    {load.pickup_city} → {load.drop_city} · {load.companyName} · {load.payeeName} · {money(load.final_transporter_rate)}{blockReason ? ` · ${blockReason}` : ""}
                  </option>
                );
              })}
            </select>
          </label>
          {!loads.length && <p className="text-sm text-amber-300 sm:col-span-2">No loads were returned. Check Admin Loads access and load records.</p>}
          {loads.length > 0 && !loads.some((load) => !payoutLoadBlockReason(load)) && (
            <p className="text-sm text-amber-300 sm:col-span-2">No load is ready for payout. Loads remain visible above; complete the missing rate, payee, or driver assignment shown in each option first.</p>
          )}

          {selectedLoad && (
            <div className="rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm sm:col-span-2">
              <div className="grid gap-2 sm:grid-cols-3">
                <p><span className="text-slate-500">Company received:</span> <strong>{money(selectedCompanyPaid)}</strong></p>
                <p><span className="text-slate-500">Company advance needed:</span> <strong>{money(companyAdvanceRequired)}</strong></p>
                <p><span className="text-slate-500">Payout remaining:</span> <strong>{money(transporterRemaining)}</strong></p>
              </div>
              <p className="mt-2 text-xs text-slate-400">Payee: {selectedLoad.payeeName} · {selectedLoad.payee_type} · Advance setting: {selectedLoad.company_advance_percent ?? "—"}%</p>
              {selectedCompanyPaid < companyAdvanceRequired && <p className="mt-2 text-xs text-amber-300">Company advance is not yet fully verified. Advance payout will be blocked.</p>}
            </div>
          )}

          <label className="text-sm text-slate-300">
            Payout stage
            <select value={stage} onChange={(event) => { setStage(event.target.value as typeof stage); setAmount(""); }} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white">
              <option value="advance" disabled={!advanceAllowed}>Advance</option>
              <option value="balance" disabled={!balanceAllowed}>Balance (after verified delivery + POD)</option>
              <option value="full" disabled={!fullAllowed}>Full (after verified delivery + POD)</option>
            </select>
          </label>
          <label className="text-sm text-slate-300">
            Amount (INR)
            <input required type="number" min="0.01" max={payoutAmountLimit || undefined} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder={payoutAmountLimit ? "Maximum " + money(payoutAmountLimit) : "Select load and stage"} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white" />
          </label>
          <div className="text-xs text-slate-400 sm:col-span-2">{selectedLoad ? (stageAllowed ? (stage === "advance" ? "Advance limit: " + money(payoutAmountLimit) + ". Company advance is verified." : "Exact " + stage + " amount required: " + money(payoutAmountLimit) + ".") : stageBlockReason) : ""}</div>
          <label className="text-sm text-slate-300">
            Payment method
            <select value={method} onChange={(event) => setMethod(event.target.value as typeof method)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white">
              <option value="bank_transfer">Bank transfer</option>
              <option value="upi">UPI</option>
            </select>
          </label>
          <label className="text-sm text-slate-300">
            UTR / Transaction reference
            <input required minLength={2} value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Enter transaction reference" className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white" />
          </label>
          {selectedLoad?.payee_type === "driver" && (
            <label className="text-sm text-slate-300 sm:col-span-2">
              Payout receipt (optional, PDF/JPG/PNG/WEBP, max 5 MB)
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" onChange={(event) => setReceiptFile(event.target.files?.[0] || null)} className="mt-2 block w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-white file:mr-3 file:rounded file:border-0 file:bg-yellow-500 file:px-3 file:py-2 file:font-semibold file:text-slate-950" />
            </label>
          )}
          <label className="text-sm text-slate-300 sm:col-span-2">
            Admin note (optional)
            <textarea value={payoutNote} onChange={(event) => setPayoutNote(event.target.value)} rows={2} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white" />
          </label>
          <div className="sm:col-span-2">
            <button disabled={busyId === "payout" || !selectedLoad || !stageAllowed} className="rounded-lg bg-yellow-500 px-5 py-3 font-bold text-slate-950 disabled:opacity-40">
              {busyId === "payout" ? "Recording..." : "Record Payout"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-slate-700 bg-slate-900 p-4 sm:p-6">
        <h2 className="mb-4 text-xl font-semibold text-yellow-400">Payment Ledger</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-800 text-yellow-300">
              <tr><th className="p-3">Direction</th><th className="p-3">Company / Recipient</th><th className="p-3">Route</th><th className="p-3">Amount</th><th className="p-3">Stage / Method</th><th className="p-3">Reference / Status</th><th className="p-3">Receipt</th><th className="p-3">Date</th></tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id} className="border-t border-slate-700">
                  <td className="p-3 capitalize">{payment.payment_direction || "—"}</td>
                  <td className="p-3">{payment.payment_direction === "incoming" ? payment.companyName : payment.recipient}</td>
                  <td className="p-3">{payment.route}</td>
                  <td className="p-3 font-semibold">{money(payment.amount)}</td>
                  <td className="p-3"><p className="capitalize">{payment.payment_stage || "—"}</p><p className="text-xs text-slate-400">{payment.payment_method || "—"}</p></td>
                  <td className="p-3"><p>{payment.transaction_reference || "—"}</p><p className="text-xs capitalize text-slate-400">{payment.status}</p></td>
                  <td className="p-3 text-xs">{payment.receiptUrl ? <a href={payment.receiptUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-yellow-300 underline underline-offset-4">View receipt</a> : payment.receipt_document_path ? <span className="text-amber-300">Unavailable</span> : <span className="text-slate-500">—</span>}</td>
                  <td className="p-3 whitespace-nowrap">{new Date(payment.created_at).toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
              {!payments.length && <tr><td colSpan={8} className="p-8 text-center text-slate-400">No payment records yet.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">Showing latest {payments.length} records.</p>
      </section>
    </div>
  );
}
