import { useEffect, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { scoreError } from "@/lib/api/score";
import { monthLabel, yearLabel } from "./calendar";

export const panel =
  "rounded-3xl border border-gray-100 bg-white p-4 shadow-sm dark:border-white/[0.07] dark:bg-white/[0.03]";
export const field =
  "h-9 min-w-0 rounded-2xl border border-gray-100 bg-gray-50 px-3 text-xs font-semibold outline-none focus:border-indigo-400 dark:border-white/10 dark:bg-slate-900";
export const button =
  "inline-flex h-10 items-center justify-center gap-2 rounded-2xl bg-indigo-500/10 px-3 text-xs font-bold text-indigo-600 hover:bg-indigo-500/20 disabled:opacity-50 dark:text-indigo-300";

export const fa = (value: number) =>
  value.toLocaleString("fa-IR", {
    useGrouping: false,
    maximumFractionDigits: 1,
  });

// زمان‌های سرور UTC هستند و به وقت تهران و تقویم شمسی نمایش داده می‌شوند
const dateTime = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Tehran",
});
export const formatDateTime = (iso: string) => {
  const value = new Date(iso);
  return Number.isNaN(value.getTime()) ? "—" : dateTime.format(value);
};

export function SignedAmount({
  action,
  amount,
}: {
  action: "add" | "deduct";
  amount: number;
}) {
  const add = action === "add";
  return (
    <b
      dir="ltr"
      className={`inline-block ${add ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}
    >
      {add ? "+" : "−"}
      {fa(amount)}
    </b>
  );
}

export function PeriodFilter({
  year,
  month,
  change,
  all = false,
}: {
  year: number;
  month: number;
  change: (year: number, month: number) => void;
  all?: boolean;
}) {
  const now = new Date();
  const current = now.getUTCFullYear();
  const last = year === current ? now.getUTCMonth() + 1 : 12;
  return (
    <>
      <select
        className={field}
        aria-label="بازه سالانه شمسی"
        value={year}
        onChange={(e) => {
          const y = Number(e.target.value);
          change(
            y,
            y === current ? Math.min(month, now.getUTCMonth() + 1) : month,
          );
        }}
      >
        {Array.from({ length: current - 1999 }, (_, i) => (
          <option key={i} value={current - i}>
            {yearLabel(current - i)}
          </option>
        ))}
      </select>
      <select
        className={field}
        aria-label="بازه ماهانه شمسی"
        value={month}
        onChange={(e) => change(year, Number(e.target.value))}
      >
        {all && <option value={0}>همه ماه‌ها</option>}
        {Array.from({ length: last }, (_, i) => (
          <option key={i} value={i + 1}>
            {monthLabel(year, i + 1)}
          </option>
        ))}
      </select>
    </>
  );
}

type Request<T> = (signal: AbortSignal) => Promise<T>;
type Result<T> = { data?: T; error?: string };
// Identify responses by the memoized request as well as the refresh number.
export function useScoreData<T>(request: Request<T>, revision: number) {
  const [result, set] = useState<
    Result<T> & { request: Request<T>; revision: number; attempt: number }
  >();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    function finish(value: Result<T>) {
      if (!controller.signal.aborted)
        set({ ...value, request, revision, attempt });
    }
    request(controller.signal).then(
      (data) => finish({ data }),
      (error) => finish({ error: scoreError(error) }),
    );
    return () => controller.abort();
  }, [request, revision, attempt]);
  const ready =
    result?.request === request &&
    result.revision === revision &&
    result.attempt === attempt;
  return {
    data: ready ? result.data : undefined,
    error: ready ? result.error : undefined,
    loading: !ready,
    retry: () => retry((n) => n + 1),
  };
}
export function Status({
  state,
  children,
}: {
  state: { loading: boolean; error?: string; retry: () => void };
  children: ReactNode;
}) {
  if (state.loading)
    return (
      <p
        role="status"
        className="flex items-center justify-center gap-2 py-10 text-gray-500"
      >
        <Loader2 className="animate-spin text-indigo-500" size={18} />
        در حال دریافت اطلاعات…
      </p>
    );
  if (state.error)
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-center gap-3 py-8 text-rose-500"
      >
        {state.error}
        <button className={button} onClick={state.retry}>
          تلاش دوباره
        </button>
      </div>
    );
  return <>{children}</>;
}
