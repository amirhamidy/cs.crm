import type { MonthlyScore } from "@/lib/api/score";
import { fa } from "./shared";
import { monthLabel, range } from "./calendar";

export default function Trend({
  rows,
  selected,
  pick,
}: {
  rows: MonthlyScore[];
  selected: number;
  pick: (m: number) => void;
}) {
  if (!rows.length)
    return <p className="py-8 text-center">داده ماهانه در دسترس نیست.</p>;
  const ceiling =
    Math.ceil((Math.max(100, ...rows.map((r) => r.score)) * 1.1) / 20) * 20;
  const y = (value: number) => 100 - (value / ceiling) * 100;
  const x = (i: number) => ((i + 0.5) * 100) / rows.length;
  return (
    <div className="overflow-x-auto" dir="ltr">
      <div
        className="flex gap-2 pb-2 pt-7"
        style={{ minWidth: rows.length * 132 + 55 }}
      >
        <div className="relative h-44 flex-1 mr-1 ml-14">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              style={{ top: `${i * 25}%` }}
              className="absolute w-full border-t border-dashed border-gray-200 dark:border-white/10"
            >
              <span className="absolute right-full -translate-y-1/2 pr-2 text-[10px] text-gray-400">
                {fa((ceiling * (4 - i)) / 4)}
              </span>
            </div>
          ))}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
          >
            <polyline
              fill="none"
              stroke="#6366f1"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
              points={rows.map((r, i) => `${x(i)},${y(r.score)}`).join(" ")}
            />
          </svg>
          {rows.map((r, i) => {
            const label = `${range(r.year, r.month)} | امتیاز: ${fa(r.score)} | کسر: ${fa(r.total_deducted)} | افزایش: ${fa(r.total_added)}`;
            return (
              <button
                key={r.month}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={selected === r.month}
                onClick={() => pick(r.month)}
                style={{
                  left: `${(i * 100) / rows.length}%`,
                  width: `${100 / rows.length}%`,
                }}
                className={`absolute top-0 h-full rounded-xl transition hover:bg-indigo-500/10 ${selected === r.month ? "bg-indigo-500/10 text-indigo-500" : "text-gray-500 dark:text-gray-400"}`}
              >
                <span
                  style={{ top: `${y(r.score)}%` }}
                  className="absolute left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-indigo-500 shadow"
                >
                  <b className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-md bg-white/90 px-1 text-[11px] text-indigo-600 dark:bg-slate-900 dark:text-indigo-300">
                    {fa(r.score)}
                  </b>
                </span>
                <span
                  dir="rtl"
                  className="absolute inset-x-0 top-full pt-3 text-[11px] font-bold"
                >
                  {monthLabel(r.year, r.month)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="h-8" />
    </div>
  );
}
