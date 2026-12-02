"use client";

import { useCallback, useState } from "react";
import { Loader2, MousePointerClick, Search, ShieldCheck } from "lucide-react";
import { accountsApi } from "@/lib/api";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import Pagination from "@/components/ui/Pagination";
import { CARD, gradientOf, initialOf } from "@/components/ui/ds";
import PermissionsEditor from "@/components/access/PermissionsEditor";
import type { ApiEmployee } from "@/types/users";

export default function AccessPage() {
  const list = usePaginatedList<ApiEmployee>(
    (params, signal) => accountsApi.employees.list(params, signal),
    { pageSize: 20 },
  );
  const [target, setTarget] = useState<ApiEmployee | null>(null);
  const [dirty, setDirty] = useState(false);
  const items = list.data as ApiEmployee[];

  const pick = (emp: ApiEmployee) => {
    if (emp.id === target?.id) return;
    if (dirty && !window.confirm("تغییرات ذخیره‌نشده از بین می‌رود. ادامه می‌دهید؟")) return;
    setDirty(false);
    setTarget(emp);
  };
  const onDirty = useCallback((d: boolean) => setDirty(d), []);

  return (
    <div className="space-y-4 p-4" dir="rtl">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
          <ShieldCheck size={20} />
        </span>
        <div>
          <h1 className="text-[15px] font-extrabold text-gray-900 dark:text-white">دسترسی کارمندان</h1>
          <p className="text-[11.5px] font-semibold text-gray-500">کارمند را از لیست انتخاب کنید و دسترسی‌های او را تنظیم کنید</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_1fr]">
        {/* لیست کارمندان */}
        <aside className={`${CARD} flex max-h-[calc(100vh-170px)] flex-col overflow-hidden`}>
          <div className="border-b border-gray-100 p-3 dark:border-white/[0.06]">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={list.search}
                onChange={(e) => list.setSearch(e.target.value)}
                placeholder="جستجوی کارمند..."
                className="h-9 w-full rounded-full border border-gray-100 bg-gray-50 pr-9 pl-3 text-[12px] font-semibold outline-none focus:border-indigo-400 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-white"
              />
            </div>
          </div>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
            {list.loading && (
              <div className="flex justify-center py-10">
                <Loader2 className="animate-spin text-indigo-500" />
              </div>
            )}
            {!list.loading && items.length === 0 && <p className="py-10 text-center text-[12px] text-gray-400">کارمندی پیدا نشد</p>}
            {!list.loading &&
              items.map((emp) => {
                const name = emp.full_name || emp.username;
                const isAdmin = emp.type === 1;
                const sel = target?.id === emp.id;
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => pick(emp)}
                    className={`flex w-full items-center gap-3 rounded-2xl p-2 text-right transition-colors ${
                      sel ? "bg-indigo-500/10 ring-1 ring-indigo-400/40" : "hover:bg-gray-50 dark:hover:bg-white/[0.04]"
                    }`}
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-[13px] font-extrabold text-white ${gradientOf(emp.id)}`}>
                      {initialOf(name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-bold text-gray-900 dark:text-white">{name}</span>
                      <span className="block truncate text-[10.5px] font-semibold text-gray-400">{emp.username}</span>
                    </span>
                    {isAdmin && <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600">مدیر</span>}
                  </button>
                );
              })}
          </div>
          {list.totalPages > 1 && (
            <div className="border-t border-gray-100 p-2 dark:border-white/[0.06]">
              <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} />
            </div>
          )}
        </aside>

        {/* ویرایشگر */}
        <main className="min-w-0 lg:max-h-[calc(100vh-170px)] flex flex-col">
          {!target ? (
            <div className={`${CARD} flex min-h-[320px] flex-col items-center justify-center gap-2 border-dashed`}>
              <MousePointerClick size={26} className="text-indigo-400" />
              <p className="text-[12.5px] font-extrabold text-gray-800 dark:text-white">یک کارمند انتخاب کنید</p>
              <p className="text-[11px] font-semibold text-gray-400">ماتریس دسترسی او اینجا نمایش داده می‌شود</p>
            </div>
          ) : target.type === 1 ? (
            <div className={`${CARD} flex min-h-[320px] flex-col items-center justify-center gap-2`}>
              <ShieldCheck size={28} className="text-emerald-500" />
              <p className="text-[13px] font-extrabold text-gray-900 dark:text-white">{target.full_name || target.username}</p>
              <p className="text-[11.5px] font-semibold text-gray-500">مدیر است و به همه بخش‌ها دسترسی کامل دارد؛ قابل ویرایش نیست.</p>
            </div>
          ) : (
            <PermissionsEditor
              key={target.id}
              employeeId={target.id}
              employeeName={target.full_name || target.username}
              onDirtyChange={onDirty}
            />
          )}
        </main>
      </div>
    </div>
  );
}
