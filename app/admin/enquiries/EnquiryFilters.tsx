
"use client";

import { useMemo, useState } from "react";
import StatusEditor from "./StatusEditor";
import DeleteButton from "./DeleteButton";

type Enquiry = {
  id: string;
  full_name: string | null;
  mobile: string | null;
  email: string | null;
  enquiry_type: string | null;
  message: string | null;
  status: string | null;
};

type Props = {
  enquiries: Enquiry[];
};

export default function EnquiryFilters({ enquiries }: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredEnquiries = useMemo(() => {
    const term = search.trim().toLowerCase();

    return enquiries.filter((item) => {
      const matchesSearch =
        !term ||
        [
          item.full_name,
          item.mobile,
          item.email,
          item.enquiry_type,
          item.message,
        ].some((value) => value?.toLowerCase().includes(term));

      const matchesStatus =
        statusFilter === "all" ||
        (item.status || "new").toLowerCase() === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [enquiries, search, statusFilter]);

  return (
    <div>
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search name, mobile, email or message..."
          className="w-full rounded-lg border border-[#d4af57]/30 bg-[#10233b] px-4 py-3 text-sm text-white outline-none focus:border-[#d4af57]"
        />

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="w-full rounded-lg border border-[#d4af57]/30 bg-[#10233b] px-4 py-3 text-sm text-white outline-none focus:border-[#d4af57]"
        >
          <option value="all">All Statuses</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      <p className="mb-3 text-sm text-gray-400">
        Showing {filteredEnquiries.length} of {enquiries.length} enquiries
      </p>

      {filteredEnquiries.length === 0 ? (
        <div className="rounded-xl border border-[#d4af57]/20 bg-[#10233b] p-8 text-center text-gray-400">
          No matching enquiries found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#d4af57]/20">
          <table className="w-full min-w-[1150px] text-left text-sm">
            <thead className="bg-[#10233b] text-[#d4af57]">
              <tr>
                <th className="p-4">Customer</th>
                <th className="p-4">Mobile</th>
                <th className="p-4">Email</th>
                <th className="p-4">Enquiry Type</th>
                <th className="p-4">Message</th>
                <th className="p-4">Status Update</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredEnquiries.map((item) => (
                <tr
                  key={item.id}
                  className="border-t border-white/10 hover:bg-white/5"
                >
                  <td className="p-4 font-medium">{item.full_name || "-"}</td>
                  <td className="p-4">{item.mobile || "-"}</td>
                  <td className="p-4">{item.email || "-"}</td>
                  <td className="p-4">{item.enquiry_type || "-"}</td>
                  <td className="max-w-xs p-4">{item.message || "-"}</td>
                  <td className="p-4">
                    <StatusEditor
                      enquiryId={item.id}
                      currentStatus={item.status}
                    />
                  </td>
                  <td className="p-4">
                    <DeleteButton enquiryId={item.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
