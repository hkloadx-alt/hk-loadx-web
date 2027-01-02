"use client";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";

type Load = { id:string; pickup_city:string; drop_city:string; final_company_rate:number|null; company_advance_percent:number; status:string; deliveryProofVerified:boolean };
type Payment = { id:string; load_id:string; amount:number; status:string; payment_stage:string|null; payment_method:string|null; transaction_reference:string|null; created_at:string; receiptUrl:string|null };
const money=(n:number)=>`₹${n.toLocaleString("en-IN",{maximumFractionDigits:2})}`;

export default function CompanyPayments({loads,payments,userId}:{loads:Load[];payments:Payment[];userId:string}) {
 const router=useRouter();
 const [loadId,setLoadId]=useState("");
 const [stage,setStage]=useState<"advance"|"balance"|"full">("advance");
 const [amount,setAmount]=useState("");
 const [method,setMethod]=useState<"bank_transfer"|"upi">("bank_transfer");
 const [reference,setReference]=useState("");
 const [receipt,setReceipt]=useState<File|null>(null);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const fileInputRef=useRef<HTMLInputElement>(null);
 const [receiptPreview,setReceiptPreview]=useState<string|null>(null);
 const receiptPreviewUrl=useRef<string|null>(null);
 const payableLoads = loads.filter(x => x.final_company_rate !== null);
 const load=payableLoads.find(x=>x.id===loadId)||null;
 const rows=payments.filter(x=>x.load_id===loadId);
 const paid=rows.filter(x=>x.status==="paid").reduce((s,x)=>s+Number(x.amount),0);
 const pending=rows.some(x=>x.status==="pending");
 const total=Number(load?.final_company_rate||0);
 const advance=load?Number((total*load.company_advance_percent/100).toFixed(2)):0;
 const advanceRemaining=Math.max(0,Number((advance-paid).toFixed(2)));
 const remaining=Math.max(0,total-paid);

 function clearReceiptPreview() {
  if(receiptPreviewUrl.current) URL.revokeObjectURL(receiptPreviewUrl.current);
  receiptPreviewUrl.current=null;
  setReceiptPreview(null);
 }

 function chooseReceipt(file:File|null) {
  setMessage("");
  if(!file){setReceipt(null);clearReceiptPreview();return;}
  if(file.size>10*1024*1024){setMessage("File 10 MB peksha mothi aahe. Krupaya smaller file select kara.");return;}
  if(!["application/pdf","image/jpeg","image/png"].includes(file.type)){setMessage("Fakt PDF, JPG kiwa PNG receipt upload kara.");return;}
  clearReceiptPreview();
  if(file.type.startsWith("image/")) {
   const url=URL.createObjectURL(file);
   receiptPreviewUrl.current=url;
   setReceiptPreview(url);
  }
  setReceipt(file);
 }

 function removeReceipt() {
  setReceipt(null);
  clearReceiptPreview();
  if(fileInputRef.current) fileInputRef.current.value="";
 }

 async function submit(e:FormEvent<HTMLFormElement>) {
  e.preventDefault();
  if(!load||!receipt){setMessage("Load select kara ani payment receipt attach kara.");return;}
  const value=Number(amount);
  if(!Number.isFinite(value)||value<=0){setMessage("Valid amount enter kara.");return;}
  if(receipt.size>10*1024*1024||!["application/pdf","image/jpeg","image/png"].includes(receipt.type)){setMessage("Receipt PDF/JPG/PNG ani 10 MB paryant asavi.");return;}
  setBusy(true);setMessage("");
  let path:string|null=null;
  const supabase=createClient();
  try {
   const ext=receipt.type==="application/pdf"?"pdf":receipt.type==="image/png"?"png":"jpg";
   path=`${userId}/payments/${crypto.randomUUID()}.${ext}`;
   const up=await supabase.storage.from("hkloadx-private-documents").upload(path,receipt,{contentType:receipt.type,upsert:false});
   if(up.error) throw new Error(up.error.message);
   const {data,error}=await supabase.rpc("company_submit_payment",{
    p_load_id:load.id,p_amount:value,p_payment_method:method,
    p_transaction_reference:reference.trim(),p_receipt_document_path:path,p_payment_stage:stage
   });
   if(error) throw new Error(error.message);
   const result=data as {success?:boolean;message?:string}|null;
   if(!result?.success) throw new Error(result?.message||"Payment submit zhala nahi.");
   setAmount("");setReference("");removeReceipt();
   setMessage(result.message||"Payment Admin verification sathi submit zhala.");
   router.refresh();
  } catch(err) {
   if(path) await supabase.storage.from("hkloadx-private-documents").remove([path]);
   setMessage(err instanceof Error?err.message:"Payment submit failed.");
  } finally {setBusy(false);}
 }

 return <section className="mt-6 rounded-2xl border border-[#d4af57]/25 bg-[#10233b] p-6">
  <h3 className="text-xl font-bold text-[#d4af57]">Payments & Receipts</h3>
  <p className="mt-2 text-sm text-gray-300">Bank transfer / UPI payment submit kara. Receipt Admin verification nantarach payment count hoil.</p>
  <div className="mt-5 rounded-xl border border-white/10 bg-[#071426] p-4">
   <h4 className="font-semibold text-white">Payment History</h4>
   {payments.length ? (
    <div className="mt-3 space-y-3">
     {payments.map(payment=>{
      const relatedLoad=loads.find(x=>x.id===payment.load_id);
      const statusLabel=payment.status==="paid"?"Verified / Paid":payment.status==="pending"?"Pending Admin verification":payment.status==="failed"?"Rejected / Failed":payment.status;
      const statusClass=payment.status==="paid"?"text-emerald-300":payment.status==="pending"?"text-amber-300":"text-red-300";
      return <div key={payment.id} className="rounded-lg border border-white/10 p-3">
       <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">{relatedLoad?relatedLoad.pickup_city+" → "+relatedLoad.drop_city:"Transport order"}</p>
        <span className={"text-xs font-semibold "+statusClass}>{statusLabel}</span>
       </div>
       <div className="mt-2 grid gap-1 text-xs text-gray-400 sm:grid-cols-2">
        <p>Amount: <span className="text-gray-200">{money(Number(payment.amount))}</span></p>
        <p>Stage: <span className="capitalize text-gray-200">{payment.payment_stage||"—"}</span></p>
        <p>Date: <span className="text-gray-200">{new Date(payment.created_at).toLocaleString("en-IN")}</span></p>
        <p>Method: <span className="text-gray-200">{payment.payment_method||"—"}</span></p>
        <p className="sm:col-span-2">UTR / Reference: <span className="text-gray-200">{payment.transaction_reference||"—"}</span></p>
       </div>
       {payment.receiptUrl ? <a href={payment.receiptUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs font-semibold text-[#e8c66f] underline underline-offset-4">View submitted receipt</a> : <p className="mt-2 text-xs text-gray-500">Receipt link unavailable</p>}
      </div>;
     })}
    </div>
   ) : <p className="mt-2 text-sm text-gray-400">No payment transactions yet.</p>}
  </div>
  <div className="mt-4 grid gap-3 sm:grid-cols-2">
   {loads.filter(x=>x.final_company_rate!==null).map(x=>{
    const ps=payments.filter(p=>p.load_id===x.id);
    const received=ps.filter(p=>p.status==="paid").reduce((s,p)=>s+Number(p.amount),0);
    return <div key={x.id} className="rounded-xl border border-white/10 bg-[#071426] p-4">
     <p className="font-semibold">{x.pickup_city} → {x.drop_city}</p>
     <p className="mt-2 text-sm text-gray-300">Final amount: {money(Number(x.final_company_rate))}</p>
     <p className="text-sm text-gray-300">Verified paid: {money(received)}</p>
     <p className="text-sm text-gray-300">Balance: {money(Math.max(0,Number(x.final_company_rate)-received))}</p>
     {ps.some(p=>p.status==="pending")&&<p className="mt-2 text-xs text-amber-300">Payment Admin verification pending</p>}
    </div>;
   })}
  </div>
  <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
   <label className="text-sm text-gray-300 sm:col-span-2">Load
    <select required value={loadId} onChange={e=>{setLoadId(e.target.value);setAmount("");setMessage("");setStage("advance");}} className="mt-2 w-full rounded-lg border border-white/15 bg-[#071426] p-3 text-white">
     <option value="">Finalized rate wala load select kara</option>
     {payableLoads.length === 0 && <option value="" disabled>No finalized-rate loads available yet</option>}
     {payableLoads.map(x=><option key={x.id} value={x.id}>{x.pickup_city} → {x.drop_city} · {money(Number(x.final_company_rate))}</option>)}
    </select>
   </label>
   {!payableLoads.length && <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200 sm:col-span-2">No finalized Shipper-rate loads are available for payment yet. Once HK LOADX Admin confirms your final Shipper quote, the load will appear here and payment submission will become available.</p>}
   {load&&<div className="rounded-lg border border-white/10 bg-[#071426] p-3 text-sm sm:col-span-2">
    <p>Verified paid: <b>{money(paid)}</b> · Remaining: <b>{money(remaining)}</b></p>
    <p>Advance target ({load.company_advance_percent}%): <b>{money(advance)}</b> · Advance remaining: <b>{money(advanceRemaining)}</b></p>
    {advanceRemaining<=0&&<p className="mt-1 text-emerald-300">Advance target received. {load.status==="delivered"&&load.deliveryProofVerified?"Admin-verified POD received. Balance payment is available.":"Balance payment delivery and Admin-verified POD nantar available hoil."}</p>}
    {pending&&<p className="mt-1 text-amber-300">Previous payment Admin verification madhe aahe. Review hoiparyant next payment submit karta yenar nahi.</p>}
   </div>}
   <label className="text-sm text-gray-300">Payment stage
    <select value={stage} onChange={e=>{const next=e.target.value as typeof stage;setStage(next);setAmount(next==="balance"?remaining.toFixed(2):next==="full"?total.toFixed(2):"");}} className="mt-2 w-full rounded-lg border border-white/15 bg-[#071426] p-3 text-white">
     <option value="advance" disabled={advanceRemaining<=0}>Advance (remaining {money(advanceRemaining)})</option><option value="balance" disabled={paid<=0||load?.status!=="delivered"||!load?.deliveryProofVerified}>Balance (after Admin-verified POD)</option><option value="full" disabled={paid>0}>Full payment</option>
    </select>
   </label>
   <label className="text-sm text-gray-300">Amount (INR)
    <input required type="number" min="0.01" max={stage==="advance"?advanceRemaining:stage==="balance"?remaining:total} step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder={stage==="advance"&&load?money(advanceRemaining):stage==="balance"?money(remaining):stage==="full"&&load?money(total):"Payment amount"} className="mt-2 w-full rounded-lg border border-white/15 bg-[#071426] p-3 text-white"/>
   </label>
   <label className="text-sm text-gray-300">Method
    <select value={method} onChange={e=>setMethod(e.target.value as typeof method)} className="mt-2 w-full rounded-lg border border-white/15 bg-[#071426] p-3 text-white"><option value="bank_transfer">Bank transfer</option><option value="upi">UPI</option></select>
   </label>
   <label className="text-sm text-gray-300">UTR / Transaction reference
    <input required minLength={2} value={reference} onChange={e=>setReference(e.target.value)} className="mt-2 w-full rounded-lg border border-white/15 bg-[#071426] p-3 text-white" placeholder="UTR number"/>
   </label>
   <div className="sm:col-span-2">
    <div className="mb-2 flex items-center justify-between gap-3">
     <label htmlFor="company-payment-receipt" className="text-sm font-medium text-gray-200">Payment receipt</label>
     <span className="text-xs text-gray-400">PDF, JPG or PNG · Max 10 MB</span>
    </div>
    {!receipt ? (
     <label htmlFor="company-payment-receipt" className="group flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#d4af57]/40 bg-[#071426]/80 px-5 py-7 text-center transition hover:border-[#d4af57] hover:bg-[#0a1b30]">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#d4af57]/30 bg-[#d4af57]/10 text-2xl text-[#e8c66f]">↑</span>
      <span className="font-semibold text-white">Click to upload receipt</span>
      <span className="mt-1 text-xs text-gray-400">Choose a payment screenshot or PDF receipt from your device</span>
      <input ref={fileInputRef} id="company-payment-receipt" required type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={e=>chooseReceipt(e.target.files?.[0]||null)} className="sr-only"/>
     </label>
    ) : (
     <div className="flex flex-col gap-3 rounded-xl border border-emerald-500/30 bg-[#071426] p-3 sm:flex-row sm:items-center">
      {receiptPreview ? (
       // eslint-disable-next-line @next/next/no-img-element
       <img src={receiptPreview} alt="Selected receipt preview" className="h-24 w-full rounded-lg border border-white/10 object-contain bg-black/20 sm:w-32"/>
      ) : (
       <div className="flex h-24 w-full items-center justify-center rounded-lg border border-red-400/20 bg-red-500/10 text-2xl font-extrabold tracking-wider text-red-300 sm:w-32">PDF</div>
      )}
      <div className="min-w-0 flex-1">
       <p className="break-all text-sm font-semibold text-white">{receipt.name}</p>
       <p className="mt-1 text-xs text-gray-400">{(receipt.size/1024/1024).toFixed(2)} MB · {receipt.type==="application/pdf"?"PDF document":"Image receipt"}</p>
       <p className="mt-2 text-xs font-medium text-emerald-300">✓ File selected and ready to upload</p>
      </div>
      <div className="flex shrink-0 gap-2">
       <label htmlFor="company-payment-receipt" className="cursor-pointer rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-gray-200 hover:bg-white/5">Change</label>
       <button type="button" onClick={removeReceipt} className="rounded-lg border border-red-400/30 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/10">Remove</button>
      </div>
      <input ref={fileInputRef} id="company-payment-receipt" required={!receipt} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={e=>chooseReceipt(e.target.files?.[0]||null)} className="sr-only"/>
     </div>
    )}
   </div>
   {message&&<p className="text-sm text-amber-200 sm:col-span-2">{message}</p>}
   <div className="sm:col-span-2">
    <button disabled={busy||!load||pending||remaining<=0} className="rounded-lg bg-[#d4af57] px-5 py-3 font-bold text-[#071426] disabled:opacity-40">{busy?"Submitting...":"Submit Payment for Verification"}</button>
    {!load && payableLoads.length > 0 && <p className="mt-2 text-xs text-gray-400">Select a finalized-rate load to enable payment submission.</p>}
    {pending && <p className="mt-2 text-xs text-amber-300">A payment for this load is already awaiting Admin verification.</p>}
   </div>
  </form>
 </section>;
}
