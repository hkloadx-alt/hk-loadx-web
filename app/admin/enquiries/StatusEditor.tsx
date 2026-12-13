
"use client";

import { useState, useTransition } from "react";
import { updateEnquiryStatus } from "./actions/status";

type EnquiryStatus =
  | "new"
  | "contacted"
  | "in_progress"
  | "completed";

type Props = {
  enquiryId: string;
  currentStatus: string | null;
};

const statuses: { value: EnquiryStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

export default function StatusEditor({
  enquiryId,
  currentStatus,
}: Props) {
  const initialStatus: EnquiryStatus =
    statuses.some((item) => item.value === currentStatus)
      ? (currentStatus as EnquiryStatus)
      : "new";

  const [status, setStatus] =
    useState<EnquiryStatus>(initialStatus);

  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleChange(value: EnquiryStatus) {
    const previousStatus = status;

    setStatus(value);
    setMessage("");

    startTransition(async () => {
      const result = await updateEnquiryStatus(enquiryId, value);

      if (result.success) {
        setMessage("Saved ✓");
      } else {
        setStatus(previousStatus);
        setMessage(result.message);
      }
    });
  }

  return (
    <div className="min-w-40">
      <select
        value={status}
        disabled={isPending}
        onChange={(event) =>
          handleChange(event.target.value as EnquiryStatus)
        }
        className="w-full rounded-lg border border-[#d4af57]/40 bg-[#071426] px-3 py-2 text-sm text-white outline-none focus:border-[#d4af57] disabled:opacity-50"
      >
        {statuses.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>

      <p
        className={`mt-1 text-xs ${
          message === "Saved ✓" ? "text-green-400" : "text-red-400"
        }`}
      >
        {isPending ? "Saving..." : message}
      </p>
    </div>
  );
}
