"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";

type Load = { id:string; pickup_city:string; drop_city:string; final_company_rate:number|null; company_advance_percent:number };
type Payment = { load_id:string; amount:number; status:string; payment_stage:string|null };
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
 const load=loads.find(x=>x.id===loadId)||null;
 const rows=payments.filter(x=>x.load_id===loadId);
 const paid=rows.filter(x=>x.status==="paid").reduce((s,x)=>s+Number(x.amount),0);
 const pending=rows.some(x=>x.status==="pending");
 const total=Number(load?.final_company_rate||0);
 const advance=load?Number((total*load.company_advance_percent/100).toFixed(2)):0;
 const remaining=Math.max(0,total-paid);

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
   setAmount("");setReference("");setReceipt(null);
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
     {loads.filter(x=>x.final_company_rate!==null).map(x=><option key={x.id} value={x.id}>{x.pickup_city} → {x.drop_city} · {money(Number(x.final_company_rate))}</option>)}
    </select>
   </label>
   {load&&<div className="rounded-lg border border-white/10 bg-[#071426] p-3 text-sm sm:col-span-2">
    <p>Verified paid: <b>{money(paid)}</b> · Remaining: <b>{money(remaining)}</b></p>
    <p>Advance limit ({load.company_advance_percent}%): <b>{money(advance)}</b></p>
    {pending&&<p className="mt-1 text-amber-300">Previous payment Admin verification madhe aahe. Review hoiparyant next payment submit karta yenar nahi.</p>}
   </div>}
   <label className="text-sm text-gray-300">Payment stage
    <select value={stage} onChange={e=>{const next=e.target.value as typeof stage;setStage(next);setAmount(next==="balance"?remaining.toFixed(2):next==="full"?total.toFixed(2):"");}} className="mt-2 w-full rounded-lg border border-white/15 bg-[#071426] p-3 text-white">
     <option value="advance" disabled={paid>0}>Advance</option><option value="balance" disabled={paid<=0}>Balance</option><option value="full" disabled={paid>0}>Full payment</option>
    </select>
   </label>
   <label className="text-sm text-gray-300">Amount (INR)
    <input required type="number" min="0.01" max={stage==="advance"?advance:stage==="balance"?remaining:total} step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder={stage==="balance"?money(remaining):stage==="full"&&load?money(total):"Payment amount"} className="mt-2 w-full rounded-lg border border-white/15 bg-[#071426] p-3 text-white"/>
   </label>
   <label className="text-sm text-gray-300">Method
    <select value={method} onChange={e=>setMethod(e.target.value as typeof method)} className="mt-2 w-full rounded-lg border border-white/15 bg-[#071426] p-3 text-white"><option value="bank_transfer">Bank transfer</option><option value="upi">UPI</option></select>
   </label>
   <label className="text-sm text-gray-300">UTR / Transaction reference
    <input required minLength={2} value={reference} onChange={e=>setReference(e.target.value)} className="mt-2 w-full rounded-lg border border-white/15 bg-[#071426] p-3 text-white" placeholder="UTR number"/>
   </label>
   <label className="text-sm text-gray-300 sm:col-span-2">Receipt (PDF/JPG/PNG, max 10 MB)
    <input required type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={e=>setReceipt(e.target.files?.[0]||null)} className="mt-2 block w-full text-sm text-gray-300"/>
   </label>
   {message&&<p className="text-sm text-amber-200 sm:col-span-2">{message}</p>}
   <div className="sm:col-span-2"><button disabled={busy||!load||pending||remaining<=0} className="rounded-lg bg-[#d4af57] px-5 py-3 font-bold text-[#071426] disabled:opacity-40">{busy?"Submitting...":"Submit Payment for Verification"}</button></div>
  </form>
 </section>;
}
