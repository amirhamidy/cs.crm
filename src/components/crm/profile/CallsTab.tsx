"use client";

import { useCallback, useEffect, useState } from "react";
import { Phone, RefreshCw } from "lucide-react";
import { callsApi } from "@/lib/api";
import { apiMessage } from "@/lib/apiMessage";
import { fmtDateJalali, fmtDuration, fmtTimeTehran, toPersianDigits } from "@/lib/callsUtils";
import type { CallLog } from "@/types/calls";
import CallTypeBadge from "@/components/calls/CallTypeBadge";
import { ErrorState } from "@/components/ui/Feedback";
import { Card } from "../shared/ui";

export default function CallsTab({ customerId }: { customerId: number }) {
  const [items, setItems] = useState<CallLog[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const pageSize = 20;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await callsApi.list(
        {
          customer: customerId,
          date_from: "1400-01-01",
          page,
          page_size: pageSize,
        },
        true,
      );
      setItems(res.results);
      setCount(res.count);
    } catch (e) {
      setError(apiMessage(e, "دریافت تاریخچه تماس‌ها ناموفق بود"));
    } finally {
      setLoading(false);
    }
  }, [customerId, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(count / pageSize));

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Phone size={16} className="text-brand" />
          <h2 className="text-[14px] font-black text-gray-900 dark:text-white">
            تاریخچه تماس‌ها
          </h2>
          {!loading && (
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-600 dark:bg-white/10 dark:text-gray-300">
              {toPersianDigits(count)} تماس
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-1.5 text-[12px] font-bold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-white/10 dark:text-gray-200 dark:hover:bg-white/5"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          تازه‌سازی
        </button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-12 animate-pulse rounded-xl bg-gray-100 dark:bg-white/5"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="py-10 text-center text-[13px] font-medium text-gray-500 dark:text-gray-400">
          هنوز تماسی برای این مشتری ثبت نشده است.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-right text-[12.5px]">
              <thead>
                <tr className="border-b border-gray-100 text-[11.5px] font-bold text-gray-500 dark:border-white/10 dark:text-gray-400">
                  <th className="py-2.5 pl-3">نوع تماس</th>
                  <th className="py-2.5 px-3">کارمند</th>
                  <th className="py-2.5 px-3">شماره</th>
                  <th className="py-2.5 px-3">تاریخ و ساعت</th>
                  <th className="py-2.5 pr-3">مدت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {items.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                    <td className="py-2.5 pl-3">
                      <CallTypeBadge type={row.call_type} label={row.call_type_label} />
                    </td>
                    <td className="py-2.5 px-3 font-bold text-gray-800 dark:text-gray-100">
                      {row.employee_name}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[12px] text-gray-700 dark:text-gray-300" dir="ltr">
                      {row.phone_number || "مخفی"}
                    </td>
                    <td className="py-2.5 px-3 text-gray-600 dark:text-gray-300">
                      <span>{fmtDateJalali(row.started_at)}</span>
                      <span className="mx-1.5 text-gray-300 dark:text-gray-600">•</span>
                      <span>{fmtTimeTehran(row.started_at)}</span>
                    </td>
                    <td className="py-2.5 pr-3 font-bold text-gray-800 dark:text-gray-200">
                      {fmtDuration(row.duration)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-[12px] dark:border-white/10">
              <span className="text-gray-500 dark:text-gray-400">
                صفحه {toPersianDigits(page)} از {toPersianDigits(totalPages)}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-gray-200 px-3 py-1 font-bold text-gray-700 disabled:opacity-40 dark:border-white/10 dark:text-gray-200"
                >
                  قبلی
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-gray-200 px-3 py-1 font-bold text-gray-700 disabled:opacity-40 dark:border-white/10 dark:text-gray-200"
                >
                  بعدی
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
