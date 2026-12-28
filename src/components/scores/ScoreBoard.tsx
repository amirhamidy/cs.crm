"use client";
import { Suspense, useCallback, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Award, ChevronLeft, RefreshCw, Search, UserRound } from "lucide-react";
import { scoreApi, type MonthlyScore } from "@/lib/api/score";
import Pagination from "@/components/ui/Pagination";
import { range, readPeriod } from "./calendar";
import {
  button,
  fa,
  field,
  panel,
  PeriodFilter,
  Status,
  useScoreData,
} from "./shared";
import ScoreBar from "./ScoreBar";

function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) & 15))
    .replace(/[\s\u200c\u064b-\u065f]/g, "");
}
const size = 12;
export default function ScoreBoard() {
  return (
    <Suspense fallback={<p>در حال بارگذاری گزارش…</p>}>
      <Report />
    </Suspense>
  );
}
function Report() {
  const path = usePathname().replace(/\/$/, "");
  const params = useSearchParams();
  const { year, month } = readPeriod(params);
  const [query, search] = useState("");
  const [filter, select] = useState<number>();
  const [options, setOptions] = useState<MonthlyScore[]>([]);
  const [page, paginate] = useState(1);
  const load = useCallback(
    (signal: AbortSignal) => scoreApi.report(year, month, filter, signal),
    [year, month, filter],
  );
  const report = useScoreData(load, 0);
  const key = normalize(query);
  const rows = (report.data ?? []).filter(
    (row) =>
      normalize(row.employee_name).includes(key) ||
      String(row.employee).includes(key),
  );
  const pages = Math.ceil(rows.length / size);
  const current = Math.min(page, pages || 1);
  const wrap =
    "flex min-w-0 flex-col gap-5 p-3 text-xs text-gray-900 sm:p-4 md:p-6 dark:text-white";

  return (
    <div dir="rtl" className={wrap}>
      <header className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-indigo-500/10 text-indigo-500">
          <Award size={20} />
        </span>
        <div className="flex-1">
          <h1 className="text-[15px] font-extrabold">امتیاز کارکنان</h1>
          <p className="mt-1 text-[11.5px] text-gray-500 dark:text-gray-400">
            {range(year, month)} ·{" "}
            {report.data ? `${fa(rows.length)} کارمند فعال` : "گزارش ماهانه"}
          </p>
        </div>
        <button
          aria-label="به‌روزرسانی"
          disabled={report.loading}
          className={button}
          onClick={report.retry}
        >
          <RefreshCw
            size={15}
            className={report.loading ? "animate-spin" : ""}
          />
        </button>
      </header>
      <section className={`${panel} flex flex-wrap items-center gap-2`}>
        <label className="relative min-w-0 basis-full sm:flex-1">
          <Search className="absolute right-3 top-3 text-gray-400" size={14} />
          <input
            aria-label="جستجوی کارمند"
            className={`${field} w-full rounded-full pr-9`}
            type="search"
            placeholder="جستجو با نام یا شناسه کارمند…"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              select(undefined);
              paginate(1);
            }}
          />
        </label>
        <select
          aria-label="فیلتر کارمند"
          className={`${field} max-w-full basis-full sm:basis-44`}
          value={filter ?? ""}
          onChange={(e) => {
            if (!filter) setOptions(report.data ?? []);
            select(Number(e.target.value) || undefined);
            search("");
            paginate(1);
          }}
        >
          <option value="">همه کارکنان</option>
          {(filter ? options : rows).map((r) => (
            <option key={r.employee} value={r.employee}>
              {r.employee_name} · {fa(r.employee)}
            </option>
          ))}
        </select>
        <PeriodFilter
          year={year}
          month={month}
          change={(year, month) => {
            window.history.replaceState(
              null,
              "",
              `?year=${year}&month=${month}`,
            );
            paginate(1);
          }}
        />
        <p className="basis-full pt-1 text-[11px] text-gray-500 dark:text-gray-400">
          بازه محاسبه امتیاز: {range(year, month)}
        </p>
      </section>
      <Status state={report}>
        {rows.length ? (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {rows.slice((current - 1) * size, current * size).map((row) => (
                <Link
                  className={`${panel} group min-w-0 text-right transition hover:border-indigo-400 hover:shadow-md`}
                  key={row.employee}
                  href={`${path}/${row.employee}?year=${year}&month=${month}`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-indigo-500/10 text-indigo-500">
                      <UserRound size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate text-[13px] font-extrabold">
                        {row.employee_name}
                      </strong>
                      <span className="mt-1 block text-[11px] text-gray-400">
                        شناسه {fa(row.employee)}
                      </span>
                    </span>
                    <strong className="text-xl font-black text-indigo-500">
                      {fa(row.score)}
                    </strong>{" "}
                    امتیاز
                  </span>
                  <span className="mt-4 block">
                    <ScoreBar score={row.score} />
                  </span>
                  <span className="my-4 grid grid-cols-2 gap-2 font-bold">
                    <span className="flex justify-between rounded-xl bg-emerald-500/10 p-2.5 text-emerald-600 dark:text-emerald-400">
                      افزایش <b>{fa(row.total_added)}</b>
                    </span>
                    <span className="flex justify-between rounded-xl bg-rose-500/10 p-2.5 text-rose-600 dark:text-rose-400">
                      کسر <b>{fa(row.total_deducted)}</b>
                    </span>
                  </span>
                  <span className="flex items-center justify-between text-[11.5px] font-bold text-gray-500 group-hover:text-indigo-500 dark:text-gray-400">
                    نمودار و جزئیات امتیاز
                    <ChevronLeft size={15} />
                  </span>
                </Link>
              ))}
            </div>
            {pages > 1 && (
              <Pagination
                compact
                page={current}
                totalPages={pages}
                onChange={paginate}
              />
            )}
          </>
        ) : (
          <p className="py-12 text-center text-gray-500">کارمندی پیدا نشد.</p>
        )}
      </Status>
    </div>
  );
}
