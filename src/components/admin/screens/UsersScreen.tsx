"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useState } from "react";
import { cn } from "@/lib/utils";
import type { AdminUser } from "@/types/admin";
import { SubscriptionPill, UserStatusPill, VerificationPill } from "../common";
import { useT } from "../i18n";
import { RequirePermission } from "../session";
import { Avatar, EmptyState, Input, PageHeader } from "../ui";

const FILTERS = {
  all: () => true,
  pending: (u: AdminUser) => u.verification.status === "pending",
  reporters: (u: AdminUser) => u.role === "reporter",
  staff: (u: AdminUser) => u.role !== "reporter",
  suspended: (u: AdminUser) => u.status === "suspended",
} as const;

type FilterKey = keyof typeof FILTERS;

export function UsersScreen() {
  const params = useSearchParams();
  const initial = params.get("filter");
  const [filter, setFilter] = useState<FilterKey>(initial && initial in FILTERS ? (initial as FilterKey) : "all");
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim().toLowerCase());
  const { t, fmtDate } = useT();
  const U = t.users;

  return (
    <RequirePermission permission="users.view">
      {({ state }) => {
        const rows = state.users.filter(
          (u) =>
            FILTERS[filter](u) &&
            (!q || u.name.toLowerCase().includes(q) || u.email.includes(q) || (u.district ?? "").includes(q) || (u.cardNo ?? "").toLowerCase().includes(q)),
        );
        return (
          <>
            <PageHeader title={U.title} description={U.intro} />

            <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:px-0" role="tablist" aria-label={U.filterLabel}>
                {(Object.keys(FILTERS) as FilterKey[]).map((key) => {
                  const n = state.users.filter(FILTERS[key]).length;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={filter === key}
                      onClick={() => setFilter(key)}
                      className={cn(
                        "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold",
                        filter === key ? "border-navy-800 bg-navy-800 text-white" : "border-silver-300 bg-white text-navy-800",
                      )}
                    >
                      {U.filters[key]} <span className="opacity-70">{n}</span>
                    </button>
                  );
                })}
              </div>
              <div className="relative lg:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-silver-400" aria-hidden="true" />
                <Input type="search" aria-label={U.searchLabel} placeholder={U.searchPlaceholder} value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
              </div>
            </div>

            {rows.length === 0 ? (
              <EmptyState title={U.empty} />
            ) : (
              <div className="overflow-x-auto rounded-lg border border-silver-200 bg-white shadow-xs">
                <table className="w-full min-w-[52rem] text-left text-sm">
                  <thead className="border-b border-silver-200 bg-silver-50 text-silver-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">{U.cols.name}</th>
                      <th className="px-4 py-3 font-semibold">{U.cols.role}</th>
                      <th className="px-4 py-3 font-semibold">{U.cols.area}</th>
                      <th className="px-4 py-3 font-semibold">{U.cols.verification}</th>
                      <th className="px-4 py-3 font-semibold">{U.cols.account}</th>
                      <th className="px-4 py-3 font-semibold">{U.cols.card}</th>
                      <th className="px-4 py-3 font-semibold">{U.cols.joined}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-silver-100">
                    {rows.map((u) => (
                      <tr key={u.id} className="hover:bg-silver-50">
                        <td className="px-4 py-3">
                          <Link href={`/admin/users/${u.id}`} className="group flex items-center gap-3">
                            <Avatar name={u.name} className="size-8 text-xs" />
                            <span className="min-w-0">
                              <span className="block font-semibold text-navy-950 group-hover:text-flame-700">{u.name}</span>
                              <span className="block truncate text-xs text-silver-600" lang="en">
                                {u.email}
                              </span>
                            </span>
                          </Link>
                        </td>
                        <td className="px-4 py-3">{t.role[u.role]}</td>
                        <td className="px-4 py-3 text-silver-700">{u.district ?? u.city ?? "—"}</td>
                        <td className="px-4 py-3">
                          <VerificationPill status={u.verification.status} />
                        </td>
                        <td className="px-4 py-3">
                          <UserStatusPill status={u.status} />
                        </td>
                        <td className="px-4 py-3">
                          <SubscriptionPill user={u} />
                        </td>
                        <td className="px-4 py-3 text-silver-600">{fmtDate(u.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        );
      }}
    </RequirePermission>
  );
}
