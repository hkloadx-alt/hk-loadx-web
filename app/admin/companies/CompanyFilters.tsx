
"use client";

import { useMemo, useState } from "react";
import CompanyStatusEditor from "./CompanyStatusEditor";
import CompanyAccountStatusEditor from "./CompanyAccountStatusEditor";

type Company = {
  id: string;
  company_name: string | null;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  address: string | null;
  verification_status: string | null;
  account_status: string | null;
  created_at: string | null;
};

export default function CompanyFilters({
  companies,
}: {
  companies: Company[];
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [accountStatus, setAccountStatus] = useState("all");
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);

  const filteredCompanies = useMemo(() => {
    return companies.filter((company) => {
      const term = search.toLowerCase();

      const matchesSearch = [
        company.company_name,
        company.email,
        company.phone,
        company.gstin,
      ].some((value) => value?.toLowerCase().includes(term));

      const matchesStatus =
        status === "all" ||
        (company.verification_status || "pending").toLowerCase() === status;

      const matchesAccountStatus =
        accountStatus === "all" ||
        (company.account_status || "active").toLowerCase() === accountStatus;

      return matchesSearch && matchesStatus && matchesAccountStatus;
    });
  }, [companies, search, status, accountStatus]);

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          placeholder="Search Shipper name, email, phone or GSTIN..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-yellow-400"
        />

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-yellow-400"
        >
          <option value="all">All Verification Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>

        <select
          value={accountStatus}
          onChange={(event) => setAccountStatus(event.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-yellow-400"
        >
          <option value="all">All Account Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <p className="mb-3 text-sm text-slate-400">
        Showing {filteredCompanies.length} of {companies.length} Shippers
      </p>

      <div className="overflow-x-auto rounded-xl border border-slate-700">
        <table className="w-full text-left">
          <thead className="bg-slate-800 text-yellow-400">
            <tr>
              <th className="p-4">Shipper Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Phone</th>
              <th className="p-4">GSTIN</th>
              <th className="p-4">Address</th>
              <th className="p-4">Verification</th>
              <th className="p-4">Account Status</th>
              <th className="p-4">Registered</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredCompanies.length > 0 ? (
              filteredCompanies.map((company) => (
                <tr
                  key={company.id}
                  className="border-t border-slate-700 hover:bg-slate-900"
                >
                  <td className="p-4 font-medium">
                    {company.company_name || "Not provided"}
                  </td>
                  <td className="p-4">{company.email || "N/A"}</td>
                  <td className="p-4">{company.phone || "N/A"}</td>
                  <td className="p-4">{company.gstin || "N/A"}</td>
                  <td className="p-4">{company.address || "N/A"}</td>

                  <td className="p-4">
                    <span className="rounded-full bg-slate-800 px-3 py-1 text-sm">
                      {company.verification_status || "pending"}
                    </span>
                  </td>

                  <td className="p-4">
                    <CompanyAccountStatusEditor
                      companyId={company.id}
                      currentStatus={company.account_status}
                    />
                  </td>

                  <td className="p-4">
                    {company.created_at
                      ? new Date(company.created_at).toLocaleDateString("en-IN")
                      : "N/A"}
                  </td>

                  <td className="p-4">
                    <div className="flex min-w-48 flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCompany(company)}
                        className="rounded-md border border-yellow-500 px-3 py-2 text-xs font-semibold text-yellow-400 hover:bg-yellow-500 hover:text-slate-950"
                      >
                        View Details
                      </button>

                      <CompanyStatusEditor
                        companyId={company.id}
                        currentStatus={company.verification_status}
                      />
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={9} className="p-8 text-center text-slate-400">
                  {companies.length === 0
                    ? "No Shippers registered yet."
                    : "No matching companies found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedCompany && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setSelectedCompany(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-yellow-400">
                Shipper Details
              </h2>

              <button
                type="button"
                onClick={() => setSelectedCompany(null)}
                className="rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              {[
                { label: "Shipper Name", value: selectedCompany.company_name },
                { label: "Email", value: selectedCompany.email },
                { label: "Phone", value: selectedCompany.phone },
                { label: "GSTIN", value: selectedCompany.gstin },
                { label: "Address", value: selectedCompany.address },
                {
                  label: "Verification Status",
                  value: selectedCompany.verification_status,
                },
                {
                  label: "Account Status",
                  value: selectedCompany.account_status || "active",
                },
                {
                  label: "Registration Date",
                  value: selectedCompany.created_at
                    ? new Date(selectedCompany.created_at).toLocaleString("en-IN")
                    : null,
                },
                { label: "Shipper ID", value: selectedCompany.id },
              ].map((item) => (
                <div
                  key={item.label}
                  className="border-b border-slate-700 pb-3"
                >
                  <p className="text-xs text-slate-400">{item.label}</p>
                  <p className="mt-1 break-words text-sm font-medium text-white">
                    {item.value || "Not provided"}
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSelectedCompany(null)}
              className="mt-6 w-full rounded-lg bg-yellow-500 px-4 py-3 font-bold text-slate-950 hover:bg-yellow-400"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
