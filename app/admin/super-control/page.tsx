export const instant = false;

import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import { recordSuperControlEvent } from "./actions";

type SearchParams = Promise<{ saved?: string; error?: string }>;

const actionLabels: Record<string, string> = {
  order_review_opened: "Order review opened",
  operational_exception_reviewed: "Operational exception reviewed",
  manual_workflow_action_requested: "Manual workflow action requested",
  workflow_status_overridden: "Workflow status overridden",
};

export default async function SuperControlPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const supabase = await createClient();
  const [{ data: { user }, error: authError }, { data: isAdmin, error: adminError }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("is_hkloadx_admin"),
  ]);

  if (authError || !user || adminError || isAdmin !== true) redirect("/login");

  const params = await searchParams;
  const [loadsResult, auditResult] = await Promise.all([
    supabase.from("loads")
      .select("id, pickup_city, drop_city, status, company_id, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("super_control_audit_logs")
      .select("id, load_id, admin_user_id, action_key, reason, load_snapshot, load_snapshot_after, target_status, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const loads = loadsResult.data || [];
  const logs = auditResult.data || [];
  const loadById = new Map(loads.map((load) => [load.id, load]));

  return (
    <main className="min-h-screen bg-[#071426] p-5 text-white sm:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-400">Restricted · Admin only</p>
            <h1 className="mt-2 text-3xl font-bold text-amber-300">Super Control</h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-300">
              Emergency workflow oversight and immutable audit history. This foundation records Admin reviews; it does not bypass or mark KYC, insurance, delivery proof, legal checks, or payments as complete.
            </p>
          </div>
          <Link href="/admin/loads" className="rounded-lg border border-amber-400/40 px-4 py-2 text-sm text-amber-200 hover:bg-amber-400/10">Back to Orders</Link>
        </div>

        {params.saved === "1" && <p className="mb-5 rounded-lg border border-emerald-500/40 bg-emerald-950/40 p-3 text-sm text-emerald-200">Audit event saved successfully.</p>}
        {params.error && <p className="mb-5 rounded-lg border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-200">{params.error === "invalid" ? "Please select an order and enter a reason of at least 5 characters." : "Audit event could not be saved. Confirm that the audit migration is available in this environment."}</p>}
        {loadsResult.error && <p className="mb-5 rounded-lg border border-red-500/40 p-3 text-sm text-red-200">Unable to load orders: {loadsResult.error.message}</p>}
        {auditResult.error && <p className="mb-5 rounded-lg border border-amber-500/40 p-3 text-sm text-amber-200">Audit table is not available in this database yet. Apply the feature-branch migration in a staging environment before enabling audit actions.</p>}

        <section className="mb-10 rounded-2xl border border-amber-400/25 bg-[#10233b] p-5 sm:p-6">
          <h2 className="text-xl font-semibold text-amber-200">Record an Admin control review</h2>
          <p className="mt-1 text-sm text-slate-400">Each entry captures the current server-side order snapshot, authenticated Admin ID, timestamp, action and reason.</p>
          <form action={recordSuperControlEvent} className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="grid gap-2 text-sm text-slate-200">
              Order
              <select name="load_id" required defaultValue="" className="min-h-11 rounded-lg border border-slate-600 bg-[#071426] px-3 text-white">
                <option value="" disabled>Select an order</option>
                {loads.map((load) => <option key={load.id} value={load.id}>#{load.id.slice(0, 8)} · {load.pickup_city} → {load.drop_city} · {load.status}</option>)}
              </select>
            </label>
            <label className="grid gap-2 text-sm text-slate-200">
              Audit action
              <select name="action_key" required defaultValue="operational_exception_reviewed" className="min-h-11 rounded-lg border border-slate-600 bg-[#071426] px-3 text-white">
                <option value="order_review_opened">Order review opened</option>
                <option value="operational_exception_reviewed">Operational exception reviewed</option>
                <option value="manual_workflow_action_requested">Manual workflow action requested</option>
                <option value="workflow_status_overridden">Emergency workflow status override</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm text-slate-200">
              Emergency target status
              <select name="new_status" defaultValue="assigned" className="min-h-11 rounded-lg border border-slate-600 bg-[#071426] px-3 text-white">
                <option value="assigned">Assigned</option>
                <option value="accepted">Accepted (Driver acceptance required)</option>
                <option value="picked_up">Picked up (pickup + GPS consent required)</option>
                <option value="in_transit">In transit (trip start + GPS consent required)</option>
                <option value="delivered">Delivered (verified POD required)</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm text-slate-200 md:col-span-2">
              Mandatory reason / incident reference
              <textarea name="reason" required minLength={5} maxLength={2000} rows={3} className="rounded-lg border border-slate-600 bg-[#071426] p-3 text-white" placeholder="Explain the operational issue and why Admin intervention is being considered." />
            </label>
            <div className="md:col-span-2">
              <button type="submit" className="rounded-lg bg-amber-400 px-5 py-3 font-semibold text-[#071426] hover:bg-amber-300">Save immutable audit entry</button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-700 bg-[#10233b] p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-white">Recent audit history</h2>
              <p className="mt-1 text-sm text-slate-400">Latest 100 entries. Audit rows cannot be edited or deleted by authenticated client roles.</p>
            </div>
            <span className="rounded-full border border-slate-600 px-3 py-1 text-xs text-slate-300">{logs.length} records</span>
          </div>
          {logs.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">No Super Control audit entries yet.</p> : (
            <div className="space-y-3">
              {logs.map((log) => {
                const load = loadById.get(log.load_id);
                return (
                  <article key={log.id} className="rounded-xl border border-slate-700 bg-[#071426] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-amber-200">{actionLabels[log.action_key] || log.action_key}</p>
                      <time className="text-xs text-slate-400">{new Date(log.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>
                    </div>
                    <p className="mt-2 text-sm text-slate-200">Order #{log.load_id.slice(0, 8)}{load ? ` · ${load.pickup_city} → ${load.drop_city}` : ""}</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-300">{log.reason}</p>
                    <p className="mt-2 break-all text-xs text-slate-500">Admin ID: {log.admin_user_id} · Audit ID: {log.id}</p>
                    <details className="mt-3">
                      <summary className="cursor-pointer text-xs text-amber-300">View captured order snapshot</summary>
                      <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-black/30 p-3 text-xs text-slate-300">{JSON.stringify(log.load_snapshot, null, 2)}</pre>
                      {log.load_snapshot_after && <><p className="mt-2 text-xs font-semibold text-emerald-300">After override</p><pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-black/30 p-3 text-xs text-slate-300">{JSON.stringify(log.load_snapshot_after, null, 2)}</pre></>}
                    </details>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
