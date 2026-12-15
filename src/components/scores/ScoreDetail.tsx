import Link from "next/link";
import { range } from "./calendar";
import { useCallback, useState } from "react";
import {
  ArrowRight,
  Award,
  TrendingUp,
  History,
  SlidersHorizontal,
} from "lucide-react";
import { HISTORY_SIZE, scoreApi, type MonthlyScore } from "@/lib/api/score";
import AdjustScoreModal from "@/components/admin/users/AdjustScoreModal";
import Pagination from "@/components/ui/Pagination";
import {
  button,
  fa,
  panel,
  PeriodFilter,
  Status,
  useScoreData,
} from "./shared";
import Trend from "./Trend";

const date = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Tehran",
});
function Log({
  id,
  year,
  month,
  revision,
}: {
  id: number;
  year: number;
  month: number;
  revision: number;
}) {
  const [page, setPage] = useState(1);
  const load = useCallback(
    (signal: AbortSignal) =>
      scoreApi.history(id, year, month || undefined, page, signal),
    [id, year, month, page],
  );
  const logs = useScoreData(load, revision);
  const rows = logs.data?.results ?? [];
  const pages =
    logs.data?.next || logs.data?.previous
      ? Math.ceil((logs.data?.count ?? 0) / HISTORY_SIZE)
      : 1;
  return (
    <section className={panel}>
      <h2 className="flex items-center gap-2 text-[13px] font-extrabold">
        <History size={17} className="text-indigo-500" />
        ریز تغییرات · {range(year, month)}
      </h2>
      <p className="my-3 text-[11px] text-gray-500 dark:text-gray-400">
        ساعت به وقت تهران است. مبنای محاسبه ماه، زمان جهانی (UTC) است.
      </p>
      <Status state={logs}>
        {!rows.length ? (
          <p className="py-8 text-center text-gray-500">
            تغییری در این بازه ثبت نشده است.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[670px] text-right text-[11.5px]">
              <thead className="bg-gray-50 text-gray-500 dark:bg-white/5 dark:text-gray-400">
                <tr>
                  {[
                    "تاریخ",
                    "نوع تغییر",
                    "مقدار",
                    "دلیل",
                    "تسک",
                    "مرحله",
                    "تسک سفارش",
                  ].map((t) => (
                    <th className="p-3" key={t}>
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                {rows.map((r) => (
                  <tr key={r.id} className="[&>td]:p-3">
                    <td>{date.format(new Date(r.created_at))}</td>
                    <td>
                      {r.action === "add" ? (
                        <b className="text-emerald-500">افزایش</b>
                      ) : (
                        <b className="text-rose-500">کسر</b>
                      )}
                    </td>
                    <td>{fa(r.amount)}</td>
                    <td className="max-w-xs break-words">{r.reason || "—"}</td>
                    {[r.task, r.department_step, r.order_task].map((v, i) => (
                      <td key={i}>{v == null ? "—" : fa(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Status>
      {pages > 1 && (
        <Pagination compact page={page} totalPages={pages} onChange={setPage} />
      )}
    </section>
  );
}
export default function ScoreDetail({
  employee,
  backHref,
  initialMonth,
}: {
  employee: MonthlyScore;
  backHref: string;
  initialMonth: number;
}) {
  const id = employee.employee;
  const [{ year, month }, setPeriod] = useState({
    year: employee.year,
    month: initialMonth,
  });
  const [revision, refresh] = useState(0);
  const [modal, show] = useState(false);
  const current = useScoreData(
    useCallback((s: AbortSignal) => scoreApi.current(id, s), [id]),
    revision,
  );
  const trend = useScoreData(
    useCallback((s: AbortSignal) => scoreApi.trend(id, year, s), [id, year]),
    revision,
  );
  const data = current.data;
  const selected = trend.data?.find((r) => r.month === month);
  function pick(year: number, month: number) {
    setPeriod({ year, month });
    window.history.replaceState(null, "", `?year=${year}&month=${month}`);
  }
  return (
    <>
      <header className="flex flex-wrap items-center gap-2.5">
        <Link className={button} href={backHref} aria-label="بازگشت به گزارش">
          <ArrowRight size={16} />
        </Link>
        <span className="grid size-9 place-items-center rounded-xl bg-indigo-500/10 text-indigo-500">
          <Award size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[14px] font-extrabold">
            {employee.employee_name}
          </h1>
          <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
            امتیاز ماه جاری {data && `· ${range(data.year, data.month)}`}
          </p>
        </div>
        <button
          disabled={!data}
          className="flex h-10 items-center gap-2 rounded-2xl bg-indigo-600 px-4 font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
          onClick={() => show(true)}
        >
          <SlidersHorizontal size={15} />
          تغییر امتیاز ماه جاری
        </button>
      </header>
      {revision > 0 && (
        <p
          role="status"
          className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600 dark:text-emerald-400"
        >
          تغییر امتیاز ماه جاری با موفقیت ثبت شد.
        </p>
      )}
      <Status state={current}>
        {data ? (
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {(
              [
                ["امتیاز فعلی", data.score, "text-indigo-500"],
                ["مجموع افزایش", data.total_added, "text-emerald-500"],
                ["مجموع کسر", data.total_deducted, "text-rose-500"],
              ] as const
            ).map(([title, value, color]) => (
              <div className={`${panel} !px-2 text-center`} key={title}>
                <span className="text-[11px] font-bold text-gray-500 dark:text-gray-400">
                  {title}
                </span>
                <strong
                  className={`mt-2 block break-all text-xl sm:text-2xl ${color}`}
                >
                  {fa(value)}
                </strong>
              </div>
            ))}
          </div>
        ) : (
          <p>اطلاعات ماه جاری موجود نیست.</p>
        )}
      </Status>
      <section className={panel}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="ml-auto flex items-center gap-2 text-[13px] font-extrabold">
            <TrendingUp className="text-indigo-500" size={18} />
            روند امتیاز ماهانه
          </h2>
          <PeriodFilter year={year} month={month} change={pick} all />
        </div>
        <p className="mt-3 text-[11px] text-gray-500 dark:text-gray-400">
          برای دیدن تغییرات، یک ماه را انتخاب کنید. امتیاز پایه هر ماه ۱۰۰ است.
        </p>
        <Status state={trend}>
          <Trend
            rows={trend.data ?? []}
            selected={month}
            pick={(m) => pick(year, m)}
          />
          {selected && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-2xl bg-indigo-500/5 p-3 font-bold">
              <span>{range(year, month)}</span>
              <span className="text-indigo-500">
                امتیاز {fa(selected.score)}
              </span>
              <span className="text-emerald-500">
                افزایش {fa(selected.total_added)}
              </span>
              <span className="text-rose-500">
                کسر {fa(selected.total_deducted)}
              </span>
            </div>
          )}
        </Status>
      </section>
      <Log
        key={`${year}-${month}-${revision}`}
        id={id}
        year={year}
        month={month}
        revision={revision}
      />
      {modal && (
        <AdjustScoreModal
          isOpen
          employeeId={id}
          employeeName={employee.employee_name}
          currentScore={data?.score}
          onClose={() => show(false)}
          onSuccess={() => {
            if (data) pick(data.year, data.month);
            refresh((n) => n + 1);
          }}
        />
      )}
    </>
  );
}
