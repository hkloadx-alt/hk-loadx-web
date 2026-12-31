"use client";

import { useState } from "react";
import { resendExpiredTransporterDriverInvite } from "./actions";

type Invite = {
  id: string;
  full_name: string;
  email: string;
  invite_status: "pending" | "accepted" | "revoked" | "expired";
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
  pending_user_id: string | null;
};

export default function TransporterDriverInviteHistory({
  invites,
  enabled,
}: {
  invites: Invite[];
  enabled: boolean;
}) {
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [newLink, setNewLink] = useState("");

  async function reissue(inviteId: string) {
    setBusyId(inviteId);
    setMessage("");
    setNewLink("");
    try {
      const result = await resendExpiredTransporterDriverInvite(inviteId);
      setMessage(result.message);
      if (result.success && "inviteUrl" in result && result.inviteUrl) setNewLink(result.inviteUrl);
    } catch {
      setMessage("Invitation could not be reissued. Refresh the dashboard and try again.");
    } finally {
      setBusyId("");
    }
  }

  async function copyLink() {
    if (!newLink) return;
    try {
      await navigator.clipboard.writeText(newLink);
      setMessage("New invitation link copied. Share it with the Driver.");
    } catch {
      setMessage("Copy was blocked. Select and copy the new link below.");
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-[#d4af57]/20 bg-[#10233b] p-6">
      <h3 className="text-xl font-bold">Driver Invitation History</h3>
      <p className="mt-2 text-sm text-slate-400">Only your Transporter account's invitations are shown. Links are single-use and valid for 7 days.</p>
      {invites.length ? (
        <div className="mt-4 space-y-3">
          {invites.map(invite => {
            const isExpired = invite.invite_status === "pending" && new Date(invite.expires_at).getTime() <= Date.now();
            const status = invite.pending_user_id ? "email verification started" : isExpired ? "expired" : invite.invite_status;
            return (
              <div key={invite.id} className="rounded-xl border border-slate-700 bg-[#071426] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{invite.full_name}</p>
                    <p className="mt-1 text-xs text-slate-400">{invite.email}</p>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs capitalize ${status === "accepted" ? "border-emerald-700 text-emerald-300" : status === "expired" || status === "revoked" ? "border-red-800 text-red-300" : "border-amber-700 text-amber-200"}`}>
                    {status}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Created: {new Date(invite.created_at).toLocaleString("en-IN")} ·
                  {status === "accepted" && invite.accepted_at
                    ? ` Accepted: ${new Date(invite.accepted_at).toLocaleString("en-IN")}`
                    : ` Expires: ${new Date(invite.expires_at).toLocaleString("en-IN")}`}
                </p>
                {isExpired && !invite.pending_user_id && (
                  <button type="button" disabled={!enabled || busyId === invite.id}
                    onClick={() => reissue(invite.id)}
                    className="mt-3 rounded-lg border border-[#d4af57]/60 px-4 py-2 text-sm font-semibold text-[#d4af57] disabled:cursor-not-allowed disabled:opacity-40">
                    {busyId === invite.id ? "Creating new link..." : "Reissue Invitation"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-400">No Driver invitations created yet.</p>
      )}
      {message && <p aria-live="polite" className="mt-3 text-sm text-[#d4af57]">{message}</p>}
      {newLink && (
        <div className="mt-3 grid gap-2 rounded-xl border border-slate-700 bg-[#071426] p-3">
          <p className="text-xs text-slate-400">New secure registration link · valid for 7 days · single use</p>
          <input readOnly value={newLink} aria-label="New Driver registration link"
            className="w-full rounded-lg border border-slate-700 bg-[#10233b] px-3 py-2 text-xs text-white" />
          <button type="button" onClick={copyLink}
            className="rounded-lg border border-[#d4af57]/60 px-4 py-2 text-sm font-semibold text-[#d4af57]">
            Copy New Invitation Link
          </button>
        </div>
      )}
    </section>
  );
}
