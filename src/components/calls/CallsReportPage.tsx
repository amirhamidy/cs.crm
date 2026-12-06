"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  RefreshCw,
  Search,
  UserPlus,
  Users,
  Clock,
  Hash,
  X,
} from "lucide-react";
import { callsApi } from "@/lib/api";
import { apiMessage } from "@/lib/apiMessage";
import {
  fmtDateJalali,
  fmtDuration,
  fmtTimeTehran,
  todayTehran,
  toPersianDigits,
} from "@/lib/callsUtils";
import type {
  CallFilterParams,
  CallLog,
  CallSummary,
  CallType,
} from "@/types/calls";
import CallTypeBadge from "./CallTypeBadge";
import { ErrorState } from "@/components/ui/Feedback";

const CALL_TYPE_OPTIONS: { value: CallType; label: string }[] = [
  { value: "outgoing", label: "خروجی" },
  { value: "incoming", label: "ورودی" },
  { value: "missed", label: "بی‌پاسخ" },
  { value: "rejected", label: "ردشده" },
  { value: "other", label: "سایر" },
];

export default function CallsReportPage({
  team = false,
  basePath,
}: {
  team?: boolean;
  basePath: "/admin" | "/user";
}) {
  const [dateMode, setDateMode] = useState<"single" | "range">("single");
  const [date, setDate] = useState<string>(() => todayTehran());
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [selectedTypes, setSelectedTypes] = useState<CallType[]>([]);
  const [matched, setMatched] = useState<"" | "0" | "1">("");
  const [search, setSearch] = useState<string>("");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [page, setPage] = useState<number>(1);
  const pageSize = 20;

  const [summary, setSummary] = useState<CallSummary | null>(null);
  const [calls, setCalls] = useState<CallLog[]>([]);
  const [count, setCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [exporting, setExporting] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const filterParams = useMemo<CallFilterParams>(() => {
    const p: CallFilterParams = {
      page,
      page_size: pageSize,
    };
    if (dateMode === "single" && date.trim()) {
      p.date = date.trim();
    } else if (dateMode === "range") {
      if (dateFrom.trim()) p.date_from = dateFrom.trim();
      if (dateTo.trim()) p.date_to = dateTo.trim();
    }
    if (selectedTypes.length > 0) {
      p.call_type = selectedTypes.join(",");
    }
    if (matched) {
      p.matched = matched;
    }
    if (search.trim()) {
      p.search = search.trim();
    }
    if (team && selectedUserId !== null) {
      p.user = selectedUserId;
    }
    return p;
  }, [
    dateMode,
    date,
    dateFrom,
    dateTo,
    selectedTypes,
    matched,
    search,
    team,
    selectedUserId,
    page,
  ]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryRes, listRes] = await Promise.all([
        callsApi.summary(filterParams, team),
        callsApi.list(filterParams, team),
      ]);
      setSummary(summaryRes);
      setCalls(listRes.results);
      setCount(listRes.count);
    } catch (e) {
      setError(apiMessage(e, "خطا در دریافت گزارش تماس‌ها"));
    } finally {
      setLoading(false);
    }
  }, [filterParams, team]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleToggleType = (t: CallType) => {
    setPage(1);
    setSelectedTypes((prev) =>
      prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t],
    );
  };

  const handleExport = async () => {
    setExporting(true);
    setError("");
    try {
      await callsApi.downloadExcel(filterParams, team);
    } catch (e) {
      setError(apiMessage(e, "خطا در دانلود فایل اکسل"));
    } finally {
      setExporting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  const totals = summary?.totals;

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6" dir="rtl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-black text-gray-900 dark:text-white">
            {team ? "تماس‌های تیم" : "تماس‌های من"}
          </h1>
          <p className="mt-0.5 text-[12.5px] text-gray-500 dark:text-gray-400">
            {team
              ? "گزارش و آمار تماس‌های همه کارمندان"
              : "گزارش و آمار تماس‌های ثبت‌شده شما"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-[12.5px] font-bold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-white/10 dark:bg-[#141720] dark:text-gray-200 dark:hover:bg-white/5"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            تازه‌سازی
          </button>

          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            <Download size={14} />
            {exporting ? "در حال دانلود..." : "دانلود Excel"}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#141720]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Date Mode & Input */}
          <div className="flex flex-col gap-1.5 md:col-span-4">
            <div className="flex items-center gap-2 text-[11.5px] font-bold text-gray-600 dark:text-gray-300">
              <span>تاریخ</span>
              <button
                type="button"
                onClick={() => {
                  setDateMode("single");
                  setPage(1);
                }}
                className={`rounded-md px-2 py-0.5 text-[11px] ${
                  dateMode === "single"
                    ? "bg-brand/15 text-brand"
                    : "text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5"
                }`}
              >
                تک‌روز
              </button>
              <button
                type="button"
                onClick={() => {
                  setDateMode("range");
                  setPage(1);
                }}
                className={`rounded-md px-2 py-0.5 text-[11px] ${
                  dateMode === "range"
                    ? "bg-brand/15 text-brand"
                    : "text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5"
                }`}
              >
                بازه
              </button>
            </div>

            {dateMode === "single" ? (
              <input
                type="text"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setPage(1);
                }}
                placeholder="مثلاً 1405-08-30 یا 2026-11-21"
                dir="ltr"
                className="h-9 rounded-xl border border-gray-200 bg-gray-50 px-3 text-[12.5px] text-gray-800 outline-none focus:border-brand dark:border-white/10 dark:bg-white/5 dark:text-gray-100"
              />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPage(1);
                  }}
                  placeholder="از: 1405-08-01"
                  dir="ltr"
                  className="h-9 rounded-xl border border-gray-200 bg-gray-50 px-2.5 text-[12px] text-gray-800 outline-none focus:border-brand dark:border-white/10 dark:bg-white/5 dark:text-gray-100"
                />
                <input
                  type="text"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPage(1);
                  }}
                  placeholder="تا: 1405-08-30"
                  dir="ltr"
                  className="h-9 rounded-xl border border-gray-200 bg-gray-50 px-2.5 text-[12px] text-gray-800 outline-none focus:border-brand dark:border-white/10 dark:bg-white/5 dark:text-gray-100"
                />
              </div>
            )}
          </div>

          {/* Search */}
          <div className="flex flex-col gap-1.5 md:col-span-4">
            <label className="text-[11.5px] font-bold text-gray-600 dark:text-gray-300">
              جستجو
            </label>
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="شماره، نام مخاطب، مشتری یا شرکت..."
                className="h-9 w-full rounded-xl border border-gray-200 bg-gray-50 pr-9 pl-3 text-[12.5px] text-gray-800 outline-none focus:border-brand dark:border-white/10 dark:bg-white/5 dark:text-gray-100"
              />
            </div>
          </div>

          {/* Matched Filter */}
          <div className="flex flex-col gap-1.5 md:col-span-4">
            <label className="text-[11.5px] font-bold text-gray-600 dark:text-gray-300">
              وضعیت مشتری
            </label>
            <select
              value={matched}
              onChange={(e) => {
                setMatched(e.target.value as "" | "0" | "1");
                setPage(1);
              }}
              className="h-9 rounded-xl border border-gray-200 bg-gray-50 px-3 text-[12.5px] font-medium text-gray-800 outline-none focus:border-brand dark:border-white/10 dark:bg-white/5 dark:text-gray-100"
            >
              <option value="">همه شماره‌ها</option>
              <option value="1">فقط مشتریان شناخته‌شده</option>
              <option value="0">فقط شماره‌های ناشناس</option>
            </select>
          </div>
        </div>

        {/* Call Type Chips */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
          <span className="text-[11.5px] font-bold text-gray-500 dark:text-gray-400">
            نوع تماس:
          </span>
          {CALL_TYPE_OPTIONS.map((opt) => {
            const active = selectedTypes.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleToggleType(opt.value)}
                className={`rounded-full px-3 py-1 text-[11.5px] font-bold transition-colors ${
                  active
                    ? "bg-brand text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-white/5 dark:text-gray-300 dark:hover:bg-white/10"
                }`}
              >
                {opt.label}
              </button>
            );
          })}

          {team && selectedUserId !== null && (
            <button
              type="button"
              onClick={() => {
                setSelectedUserId(null);
                setPage(1);
              }}
              className="mr-auto inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-[11.5px] font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              فیلتر کارمند فعال
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      {totals && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard
            icon={Phone}
            label="کل تماس‌ها"
            value={toPersianDigits(totals.total)}
            color="text-gray-900 dark:text-white"
          />
          <StatCard
            icon={PhoneOutgoing}
            label="خروجی"
            value={toPersianDigits(totals.outgoing)}
            color="text-sky-600 dark:text-sky-400"
          />
          <StatCard
            icon={PhoneIncoming}
            label="ورودی"
            value={toPersianDigits(totals.incoming)}
            color="text-emerald-600 dark:text-emerald-400"
          />
          <StatCard
            icon={PhoneMissed}
            label="بی‌پاسخ"
            value={toPersianDigits(totals.missed)}
            color="text-amber-600 dark:text-amber-400"
          />
          <StatCard
            icon={Clock}
            label="مجموع مکالمه"
            value={fmtDuration(totals.talk_seconds)}
            color="text-indigo-600 dark:text-indigo-400"
          />
          <StatCard
            icon={Hash}
            label="شماره‌های یکتا"
            value={toPersianDigits(totals.unique_numbers)}
            color="text-violet-600 dark:text-violet-400"
          />
        </div>
      )}

      {/* Team Employee Summary Table */}
      {team && summary && summary.employees.length > 0 && (
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#141720]">
          <div className="mb-3 flex items-center gap-2">
            <Users size={16} className="text-brand" />
            <h2 className="text-[14px] font-black text-gray-900 dark:text-white">
              خلاصه عملکرد کارمندان
            </h2>
            <span className="text-[11px] text-gray-500 dark:text-gray-400">
              (برای فیلتر تماس‌های هر کارمند روی ردیف کلیک کنید)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-right text-[12.5px]">
              <thead>
                <tr className="border-b border-gray-100 text-[11.5px] font-bold text-gray-500 dark:border-white/10 dark:text-gray-400">
                  <th className="py-2 pl-3">کارمند</th>
                  <th className="py-2 px-3">کل</th>
                  <th className="py-2 px-3">خروجی</th>
                  <th className="py-2 px-3">ورودی</th>
                  <th className="py-2 px-3">بی‌پاسخ</th>
                  <th className="py-2 px-3">ردشده</th>
                  <th className="py-2 px-3">مجموع مکالمه</th>
                  <th className="py-2 pr-3">شماره‌های یکتا</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {summary.employees.map((emp) => {
                  const isSelected = selectedUserId === emp.user_id;
                  return (
                    <tr
                      key={emp.user_id}
                      onClick={() => {
                        setSelectedUserId(isSelected ? null : emp.user_id);
                        setPage(1);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-brand/10 dark:bg-brand/15"
                          : "hover:bg-gray-50 dark:hover:bg-white/[0.03]"
                      }`}
                    >
                      <td className="py-2.5 pl-3 font-bold text-gray-900 dark:text-white">
                        {emp.name}
                      </td>
                      <td className="py-2.5 px-3 font-bold">
                        {toPersianDigits(emp.total)}
                      </td>
                      <td className="py-2.5 px-3 text-sky-600 dark:text-sky-400">
                        {toPersianDigits(emp.outgoing)}
                      </td>
                      <td className="py-2.5 px-3 text-emerald-600 dark:text-emerald-400">
                        {toPersianDigits(emp.incoming)}
                      </td>
                      <td className="py-2.5 px-3 text-amber-600 dark:text-amber-400">
                        {toPersianDigits(emp.missed)}
                      </td>
                      <td className="py-2.5 px-3 text-rose-600 dark:text-rose-400">
                        {toPersianDigits(emp.rejected)}
                      </td>
                      <td className="py-2.5 px-3 font-bold">
                        {fmtDuration(emp.talk_seconds)}
                      </td>
                      <td className="py-2.5 pr-3">
                        {toPersianDigits(emp.unique_numbers)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Error or Calls Table */}
      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#141720]">
          {loading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-xl bg-gray-100 dark:bg-white/5"
                />
              ))}
            </div>
          ) : calls.length === 0 ? (
            <div className="py-12 text-center text-[13px] font-medium text-gray-500 dark:text-gray-400">
              تماسی با این فیلترها یافت نشد.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-right text-[12.5px]">
                  <thead>
                    <tr className="border-b border-gray-100 text-[11.5px] font-bold text-gray-500 dark:border-white/10 dark:text-gray-400">
                      <th className="py-2.5 pl-3">نوع تماس</th>
                      {team && <th className="py-2.5 px-3">کارمند</th>}
                      <th className="py-2.5 px-3">شماره</th>
                      <th className="py-2.5 px-3">نام در گوشی</th>
                      <th className="py-2.5 px-3">مشتری CRM</th>
                      <th className="py-2.5 px-3">تاریخ و ساعت</th>
                      <th className="py-2.5 pr-3">مدت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                    {calls.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02]"
                      >
                        <td className="py-2.5 pl-3">
                          <CallTypeBadge
                            type={row.call_type}
                            label={row.call_type_label}
                          />
                        </td>
                        {team && (
                          <td className="py-2.5 px-3 font-bold text-gray-800 dark:text-gray-100">
                            {row.employee_name}
                          </td>
                        )}
                        <td
                          className="py-2.5 px-3 font-mono text-[12px] text-gray-700 dark:text-gray-300"
                          dir="ltr"
                        >
                          {row.phone_number || "مخفی"}
                        </td>
                        <td className="py-2.5 px-3 text-gray-700 dark:text-gray-300">
                          {row.contact_name || "—"}
                        </td>
                        <td className="py-2.5 px-3">
                          {row.customer ? (
                            <Link
                              href={`${basePath}/customer/${row.customer}`}
                              className="inline-flex flex-col text-brand hover:underline"
                            >
                              <span className="font-bold">
                                {row.customer_name}
                              </span>
                              {row.customer_company && (
                                <span className="text-[11px] text-gray-500 dark:text-gray-400">
                                  {row.customer_company}
                                </span>
                              )}
                            </Link>
                          ) : row.phone_number ? (
                            <Link
                              href={`${basePath}/customer?phone=${encodeURIComponent(row.phone_number)}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-dashed border-gray-300 px-2.5 py-1 text-[11px] font-bold text-gray-600 transition-colors hover:border-brand hover:text-brand dark:border-white/15 dark:text-gray-300"
                            >
                              <UserPlus size={12} />
                              ساخت مشتری
                            </Link>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-gray-600 dark:text-gray-300">
                          <span>{fmtDateJalali(row.started_at)}</span>
                          <span className="mx-1.5 text-gray-300 dark:text-gray-600">
                            •
                          </span>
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
                    صفحه {toPersianDigits(page)} از {toPersianDigits(totalPages)}{" "}
                    ({toPersianDigits(count)} تماس)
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
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: typeof Phone;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200/80 bg-white p-3.5 shadow-sm dark:border-white/10 dark:bg-[#141720]">
      <div className="flex items-center justify-between text-[11.5px] font-bold text-gray-500 dark:text-gray-400">
        <span>{label}</span>
        <Icon size={14} className={color} />
      </div>
      <div className={`mt-2 text-[20px] font-black ${color}`}>{value}</div>
    </div>
  );
}
