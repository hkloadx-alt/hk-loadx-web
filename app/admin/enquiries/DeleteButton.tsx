
"use client";

import { useState, useTransition } from "react";
import { deleteEnquiry } from "./actions/delete";

type Props = {
  enquiryId: string;
};

export default function DeleteButton({ enquiryId }: Props) {
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this enquiry?"
    );

    if (!confirmed) return;

    setMessage("");

    startTransition(async () => {
      const result = await deleteEnquiry(enquiryId);

      if (result.success) {
        setMessage("Deleted ✓");
        window.location.reload();
      } else {
        setMessage(result.message);
      }
    });
  }

  return (
    <div className="min-w-24">
      <button
        type="button"
        onClick={handleDelete}
        disabled={isPending}
        className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300 hover:bg-red-500/20 disabled:opacity-50"
      >
        {isPending ? "Deleting..." : "Delete"}
      </button>

      {message && (
        <p className="mt-1 text-xs text-red-400">
          {message}
        </p>
      )}
    </div>
  );
}
