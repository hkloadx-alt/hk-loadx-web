"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";
import { verifyAndConvertGuestBooking, verifyAndLinkDirectShipperLoad } from "./actions";

export default function GuestBookingVerification({ bookingId, status, initialWeight, initialVehicleType, businessVerificationStatus, initialConvertedLoadId }: { bookingId: string; status: string; initialWeight: number | null; initialVehicleType: string | null; businessVerificationStatus: string; initialConvertedLoadId: string | null }) {
  const router = useRouter();
  const [businessAddress, setBusinessAddress] = useState("");
  const [directGstin, setDirectGstin] = useState("");
  const [directAdvancePercent, setDirectAdvancePercent] = useState("30");
  const [dispatchWeight, setDispatchWeight] = useState(initialWeight?.toString() || "");
  const [dispatchVehicleType, setDispatchVehicleType] = useState(initialVehicleType || "");
  const [gstin, setGstin] = useState("");
  const [insurerName, setInsurerName] = useState("");
  const [policyNumber, setPolicyNumber] = useState("");
  const [invoiceValue, setInvoiceValue] = useState("");
  const [insuredValue, setInsuredValue] = useState("");
  const [policyStartDate, setPolicyStartDate] = useState("");
  const [policyExpiryDate, setPolicyExpiryDate] = useState("");
  const [theftCover, setTheftCover] = useState(false);
  const [advancePercent, setAdvancePercent] = useState("30");
  const [document, setDocument] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [convertedLoadId, setConvertedLoadId] = useState("");

  if (status === "converted" && businessVerificationStatus === "verified") {
    return <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-950/20 p-4 text-sm text-emerald-200">
      Shipper business details are saved and the original Pending Load is linked. The Company account remains pending Admin KYC approval; insurance is reviewed separately.{" "}
      {initialConvertedLoadId ? <span className="block break-all pt-2 text-xs">Load ID: {initialConvertedLoadId}</span> : null}
      <a className="mt-2 inline-block font-bold underline" href="/admin/loads">Open Admin Loads</a>
    </div>;
  }

  if (status === "converted") {
    async function submitDirectVerification(event: React.FormEvent<HTMLFormElement>) {
      event.preventDefault();
      setMessage("");
      if (businessAddress.trim().length < 8) return setMessage("Enter the complete business address.");
      if (directGstin.trim() && !/^[0-9A-Z]{15}$/.test(directGstin.trim().toUpperCase())) return setMessage("GSTIN must contain 15 letters/numbers.");
      setBusy(true);
      try {
        const result = await verifyAndLinkDirectShipperLoad({
          bookingId,
          businessAddress,
          gstin: directGstin,
          companyAdvancePercent: Number(directAdvancePercent),
        });
        if (!result.success) throw new Error(result.message);
        setMessage(result.message);
        router.refresh();
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Shipper verification failed.");
      } finally {
        setBusy(false);
      }
    }

    return <form onSubmit={submitDirectVerification} className="mt-5 rounded-xl border border-emerald-400/20 bg-slate-950/70 p-4">
      <h3 className="text-lg font-bold text-emerald-300">Admin Shipper Details & Load Linking</h3>
      <p className="mt-1 text-xs text-slate-400">This load is already in Pending Loads. Save the verified business details and link that same load to the Shipper account. No duplicate load is created. Company KYC approval and insurance verification remain separate Admin reviews.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold text-slate-400 sm:col-span-2">Complete Business Address
          <textarea required minLength={8} value={businessAddress} onChange={e=>setBusinessAddress(e.target.value)} rows={2} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white" />
        </label>
        <label className="text-xs font-semibold text-slate-400">GSTIN (optional)
          <input value={directGstin} onChange={e=>setDirectGstin(e.target.value.toUpperCase())} maxLength={15} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white" />
        </label>
        <label className="text-xs font-semibold text-slate-400">Company Advance
          <select value={directAdvancePercent} onChange={e=>setDirectAdvancePercent(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white">
            <option value="20">20%</option><option value="30">30% (Default)</option><option value="50">50%</option>
          </select>
        </label>
      </div>
      <button type="submit" disabled={busy} className="mt-4 rounded-lg bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">{busy ? "Saving..." : "Save Details & Link Existing Load"}</button>
      {message && <p role="status" className="mt-3 text-sm text-amber-200">{message}</p>}
      {convertedLoadId && <p className="mt-2 break-all text-xs text-emerald-300">Load ID: {convertedLoadId}</p>}
    </form>;
  }

  if (status !== "accepted" && status !== "verification_pending" && status !== "ready_for_load") {
    return <p className="mt-4 text-xs text-slate-500">Business / insurance verification and conversion unlock after customer accepts the quote.</p>;
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!dispatchWeight || !Number.isFinite(Number(dispatchWeight)) || Number(dispatchWeight) <= 0 || !dispatchVehicleType.trim() || dispatchVehicleType.toLowerCase().includes("not sure")) return setMessage("Enter a valid load weight and confirmed vehicle type before conversion.");
    const hasInsurance = Boolean(insurerName.trim() || policyNumber.trim() || invoiceValue || insuredValue || policyStartDate || policyExpiryDate || document);
    if (hasInsurance && (!document || !insurerName.trim() || !policyNumber.trim() || !invoiceValue || !insuredValue || !policyStartDate || !policyExpiryDate)) {
      return setMessage("Insurance is optional. If you submit it, complete every policy field and upload the document.");
    }
    if (document && (document.size > 10 * 1024 * 1024 || !["application/pdf", "image/jpeg", "image/png"].includes(document.type))) {
      return setMessage("Policy file must be PDF, JPG or PNG and under 10 MB.");
    }
    if (hasInsurance && Number(invoiceValue) !== Number(insuredValue)) {
      return setMessage("Insured value must exactly match the goods invoice value.");
    }
    setBusy(true);
    const supabase = createClient();
    const ext = document?.type === "application/pdf" ? "pdf" : document?.type === "image/png" ? "png" : "jpg";
    const path = document ? `admin/guest-bookings/${bookingId}/insurance-${crypto.randomUUID()}.${ext}` : null;
    try {
      if (document && path) {
        const upload = await supabase.storage.from("hkloadx-private-documents").upload(path, document, {
          contentType: document.type,
          upsert: false,
        });
        if (upload.error) throw new Error(upload.error.message);
      }
      const result = await verifyAndConvertGuestBooking({
        bookingId,
        dispatchWeight: Number(dispatchWeight),
        dispatchVehicleType: dispatchVehicleType.trim(),
        businessAddress,
        gstin,
        insurerName,
        policyNumber,
        invoiceValue: invoiceValue ? Number(invoiceValue) : null,
        insuredValue: insuredValue ? Number(insuredValue) : null,
        policyStartDate,
        policyExpiryDate,
        theftCover,
        policyDocumentPath: path,
        companyAdvancePercent: Number(advancePercent),
      });
      if (!result.success) {
        if (path) await supabase.storage.from("hkloadx-private-documents").remove([path]);
        throw new Error(result.message);
      }
      setConvertedLoadId(result.loadId || "");
      setMessage(result.message);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 rounded-xl border border-emerald-400/20 bg-slate-950/70 p-4">
      <h3 className="text-lg font-bold text-emerald-300">Business Verification</h3>
      <p className="mt-1 text-xs text-slate-400">Verify business details before conversion. Goods-in-Transit insurance is optional; leave all policy fields blank to continue without it.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold text-slate-400">Confirmed Load Weight (tonnes)
          <input required type="number" min="0.01" step="0.01" value={dispatchWeight} onChange={e=>setDispatchWeight(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white" />
        </label>
        <label className="text-xs font-semibold text-slate-400">Confirmed Vehicle Type
          <input required value={dispatchVehicleType} onChange={e=>setDispatchVehicleType(e.target.value)} placeholder="e.g. 32 ft SXL" className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white" />
        </label>
        <label className="text-xs font-semibold text-slate-400 sm:col-span-2">Complete Business Address
          <textarea required minLength={8} value={businessAddress} onChange={e=>setBusinessAddress(e.target.value)} rows={2} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white" />
        </label>
        <label className="text-xs font-semibold text-slate-400">GSTIN (optional)
          <input value={gstin} onChange={e=>setGstin(e.target.value.toUpperCase())} maxLength={15} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white" />
        </label>
        <label className="text-xs font-semibold text-slate-400">Company Advance
          <select value={advancePercent} onChange={e=>setAdvancePercent(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white">
            <option value="20">20%</option><option value="30">30% (Default)</option><option value="50">50%</option>
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-400">Insurer Name (optional)
          <input value={insurerName} onChange={e=>setInsurerName(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white" />
        </label>
        <label className="text-xs font-semibold text-slate-400">Policy Number (optional)
          <input value={policyNumber} onChange={e=>setPolicyNumber(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white" />
        </label>
        <label className="text-xs font-semibold text-slate-400">Goods Invoice Value (₹, optional)
          <input type="number" min="0.01" step="0.01" value={invoiceValue} onChange={e=>setInvoiceValue(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white" />
        </label>
        <label className="text-xs font-semibold text-slate-400">Insured Value (₹, optional — must match invoice)
          <input type="number" min="0.01" step="0.01" value={insuredValue} onChange={e=>setInsuredValue(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white" />
        </label>
        <label className="text-xs font-semibold text-slate-400">Policy Start Date (optional)
          <input type="date" value={policyStartDate} onChange={e=>setPolicyStartDate(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white" />
        </label>
        <label className="text-xs font-semibold text-slate-400">Policy Expiry Date (optional)
          <input type="date" value={policyExpiryDate} onChange={e=>setPolicyExpiryDate(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white" />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-300 sm:col-span-2">
          <input type="checkbox" checked={theftCover} onChange={e=>setTheftCover(e.target.checked)} className="h-4 w-4 accent-amber-400" />
          Policy explicitly includes theft cover
        </label>
        <label className="text-xs font-semibold text-slate-400 sm:col-span-2">Insurance Policy Document (optional · PDF/JPG/PNG · Max 10 MB)
          <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={e=>setDocument(e.target.files?.[0] || null)} className="mt-2 block w-full text-sm text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-400 file:px-4 file:py-2 file:font-bold file:text-slate-950" />
        </label>
      </div>
      <button type="submit" disabled={busy} className="mt-4 rounded-lg bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">{busy ? "Verifying & converting..." : "Verify Details & Convert to Load"}</button>
      {message && <p role="status" className="mt-3 text-sm text-amber-200">{message}</p>}
      {convertedLoadId && <p className="mt-2 break-all text-xs text-emerald-300">Load ID: {convertedLoadId}</p>}
      <p className="mt-3 text-xs text-slate-500">Theft cover is recorded only if the policy explicitly states it. Driver payout remains Admin-only.</p>
    </form>
  );
}
