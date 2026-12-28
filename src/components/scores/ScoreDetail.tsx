import Link from "next/link";
import { useCallback, useState } from "react";
import {
  ArrowRight,
  Award,
  TrendingUp,
  SlidersHorizontal,
} from "lucide-react";
import { scoreApi } from "@/lib/api/score";
import AdjustScoreModal from "@/components/admin/users/AdjustScoreModal";
import { range } from "./calendar";
import {
  button,
  fa,
  panel,
  PeriodFilter,
  Status,
  useScoreData,
} from "./shared";
import History from "./History";
import ScoreBar from "./ScoreBar";
import Trend from "./Trend";

export default function ScoreDetail({
  id,
  name,
  initialYear,
  initialMonth,
  backHref,
  canAdjust = false,
}: {
  id: number;
  name: string;
  initialYear: number;
  initialMonth: number;
  backHref?: string;
  /** کسر و افزودن دستی فقط برای ادمین و مدیر دپارتمان است */
  canAdjust?: boolean;
}) {
  const [{ year, month }, setPeriod] = useState({
    year: initialYear,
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
  // ماه‌های آینده قابل انتخاب نیستند
  const now = new Date();
  const months = (trend.data ?? []).filter(
    (r) =>
      r.year < now.getUTCFullYear() || r.month <= now.getUTCMonth() + 1,
  );
  const selected = months.find((r) => r.month === month);
  function pick(year: number, month: number) {
    setPeriod({ year, month });
    window.history.replaceState(null, "", `?year=${year}&month=${month}`);
  }
  return (
    <>
      <header className="flex flex-wrap items-center gap-2.5">
        {backHref && (
          <Link
            className={button}
            href={backHref}
            aria-label="بازگشت به گزارش"
          >
            <ArrowRight size={16} />
          </Link>
        )}
        <span className="grid size-9 place-items-center rounded-xl bg-indigo-500/10 text-indigo-500">
          <Award size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[14px] font-extrabold">{name}</h1>
          <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
            امتیاز ماه جاری {data && `(${range(data.year, data.month)})`}
          </p>
        </div>
        {canAdjust && (
          <button
            type="button"
            className="flex h-10 items-center gap-2 rounded-2xl bg-indigo-600 px-4 font-bold text-white hover:bg-indigo-700"
            onClick={() => show(true)}
          >
            <SlidersHorizontal size={15} />
            تغییر امتیاز ماه جاری
          </button>
        )}
      </header>
      <Status state={current}>
        {data && (
          <>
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
            <ScoreBar score={data.score} />
          </>
        )}
      </Status>
      <p className="text-[11px] leading-6 text-gray-500 dark:text-gray-400">
        هر ماه میلادی از ۱۰۰ امتیاز شروع می‌شود. هر ۲۴ ساعت کامل تأخیر در تسک
        ۵ امتیاز کم می‌کند. امتیاز از صفر کمتر نمی‌شود و می‌تواند از ۱۰۰ بیشتر
        شود.
      </p>
      <section className={panel}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="ml-auto flex items-center gap-2 text-[13px] font-extrabold">
            <TrendingUp className="text-indigo-500" size={18} />
            روند امتیاز ماهانه
          </h2>
          <PeriodFilter year={year} month={month} change={pick} all />
        </div>
        <p className="mt-3 text-[11px] text-gray-500 dark:text-gray-400">
          برای دیدن تغییرات، یک ماه را انتخاب کنید.
        </p>
        <Status state={trend}>
          <Trend
            rows={months}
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
      <History id={id} year={year} month={month} revision={revision} />
      {canAdjust && modal && (
        <AdjustScoreModal
          isOpen
          employeeId={id}
          employeeName={name}
          currentScore={data?.score}
          onClose={() => show(false)}
          onChanged={() => {
            if (data) pick(data.year, data.month);
            refresh((n) => n + 1);
          }}
        />
      )}
    </>
  );
}
