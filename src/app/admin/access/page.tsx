"use client";

import { useState } from "react";
import { Key, Loader2, Search, ShieldCheck } from "lucide-react";
import { accountsApi } from "@/lib/api";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import Pagination from "@/components/ui/Pagination";
import EmployeePermissionsModal from "@/components/access/EmployeePermissionsModal";
import type { ApiEmployee } from "@/types/users";

export default function AccessPage() {
  const list = usePaginatedList<ApiEmployee>(
    (params, signal) => accountsApi.employees.list(params, signal),
    { pageSize: 20 },
  );
  const [target, setTarget] = useState<ApiEmployee | null>(null);
  const items = list.data as ApiEmployee[];

  return (
    <div className="space-y-4 p-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ShieldCheck size={20} className="text-indigo-500" />
          <div>
            <h1 className="text-[15px] font-extrabold text-gray-900 dark:text-white">مدیریت دسترسی کارمندان</h1>
            <p className="text-[11.5px] text-gray-500">یک کارمند را انتخاب کنید و دسترسی‌های او را تنظیم کنید</p>
          </div>
        </div>
        <div className="relative w-full sm:w-64">
          <Search size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={list.search}
            onChange={(e) => list.setSearch(e.target.value)}
            placeholder="جستجوی کارمند..."
            className="h-9 w-full rounded-full border border-gray-100 bg-gray-50 pr-9 pl-3 text-[11px] font-semibold outline-none focus:border-indigo-400 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-white"
          />
        </div>
      </div>

      {list.loading && (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-indigo-500" />
        </div>
      )}

      {!list.loading && items.length === 0 && (
        <p className="py-16 text-center text-[12.5px] text-gray-500">کارمندی پیدا نشد</p>
      )}

      {!list.loading && items.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((emp) => (
            <div key={emp.id} className="flex items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-gray-900 dark:text-white">{emp.full_name || emp.username}</p>
                <p className="truncate text-[11px] text-gray-500">{emp.username}</p>
              </div>
              {emp.type === 1 ? (
                <span className="text-[11px] font-bold text-emerald-600">مدیر (دسترسی کامل)</span>
              ) : (
                <button
                  type="button"
                  onClick={() => setTarget(emp)}
                  className="flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-[12px] font-bold text-white hover:bg-indigo-700"
                >
                  <Key size={14} /> سطح دسترسی
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {list.totalPages > 1 && <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} />}

      {target && (
        <EmployeePermissionsModal
          isOpen
          employeeId={target.id}
          employeeName={target.full_name || target.username}
          onClose={() => setTarget(null)}
        />
      )}
    </div>
  );
}
