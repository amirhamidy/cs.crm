"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import {
  toJalali,
  toGregorian,
  jalaliMonthLength,
  jalaliWeekday,
  JALALI_MONTHS,
  JALALI_WEEKDAYS,
  toPersianDigits,
  pad2,
  todayJalali,
} from "@/lib/jalali";

/**
 * فیلد تاریخ و ساعت شمسی.
 * value / onChange با فرمت datetime-local ("YYYY-MM-DDTHH:mm" میلادی) کار می‌کند
 * تا منطق تبدیل ISO در صفحات دیگر بدون تغییر بماند.
 */
interface Props {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  hasError?: boolean;
}

function parseLocal(value: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value || "");
  if (!m) return null;
  const [gy, gm, gd] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const [jy, jm, jd] = toJalali(gy, gm, gd);
  return { jy, jm, jd, hour: Number(m[4]), minute: Number(m[5]) };
}

function buildLocal(jy: number, jm: number, jd: number, hour: number, minute: number) {
  const [gy, gm, gd] = toGregorian(jy, jm, jd);
  return `${gy}-${pad2(gm)}-${pad2(gd)}T${pad2(hour)}:${pad2(minute)}`;
}

const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

export default function JalaliDateTimeField({ id, value, onChange, className = "", hasError }: Props) {
  const parsed = useMemo(() => parseLocal(value), [value]);
  const [open, setOpen] = useState(false);
  const [viewY, setViewY] = useState(() => parsed?.jy ?? todayJalali()[0]);
  const [viewM, setViewM] = useState(() => parsed?.jm ?? todayJalali()[1]);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const label = parsed
    ? `${toPersianDigits(parsed.jd)} ${JALALI_MONTHS[parsed.jm - 1]} ${toPersianDigits(parsed.jy)} ساعت ${toPersianDigits(pad2(parsed.hour))}:${toPersianDigits(pad2(parsed.minute))}`
    : "انتخاب تاریخ و ساعت";

  const hour = parsed?.hour ?? 9;
  const minute = parsed?.minute ?? 0;

  const shiftMonth = (delta: number) => {
    let m = viewM + delta;
    let y = viewY;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    setViewM(m);
    setViewY(y);
  };

  const pickDay = (jd: number) => {
    onChange(buildLocal(viewY, viewM, jd, hour, minute));
  };

  const setTime = (h: number, m: number) => {
    if (parsed) onChange(buildLocal(parsed.jy, parsed.jm, parsed.jd, h, m));
    else {
      const [ty, tm, td] = todayJalali();
      onChange(buildLocal(ty, tm, td, h, m));
    }
  };

  const days = jalaliMonthLength(viewY, viewM);
  const offset = jalaliWeekday(viewY, viewM, 1);
  const cells: (number | null)[] = [
    ...Array(offset).fill(null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
  const [ty, tm, td] = todayJalali();

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <button
        type="button"
        id={id}
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center justify-between gap-2 rounded-2xl border bg-[#fafafa] px-3.5 py-3 text-[12.5px] text-gray-800 outline-none transition-colors focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:bg-white/[0.04] dark:text-gray-100 ${
          hasError ? "border-red-400" : "border-black/10 dark:border-white/10"
        }`}
      >
        <span className={parsed ? "" : "text-gray-400"}>{label}</span>
        <CalendarDays size={15} className="shrink-0 text-gray-400" />
      </button>

      {open && (
        <div className="absolute start-0 top-full z-50 mt-2 w-72 rounded-2xl border border-black/10 bg-white p-3 shadow-xl dark:border-white/10 dark:bg-[#1c1c1e]">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => shiftMonth(-1)} className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10" aria-label="ماه قبل">
              <ChevronRight size={16} />
            </button>
            <span className="text-[12.5px] font-bold text-gray-800 dark:text-gray-100">
              {JALALI_MONTHS[viewM - 1]} {toPersianDigits(viewY)}
            </span>
            <button type="button" onClick={() => shiftMonth(1)} className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10" aria-label="ماه بعد">
              <ChevronLeft size={16} />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-gray-400">
            {JALALI_WEEKDAYS.map((w) => (
              <span key={w}>{w.slice(0, 2)}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, i) => {
              if (d === null) return <span key={`e${i}`} />;
              const selected = !!parsed && parsed.jy === viewY && parsed.jm === viewM && parsed.jd === d;
              const isToday = ty === viewY && tm === viewM && td === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => pickDay(d)}
                  className={`h-8 rounded-lg text-[12px] transition ${
                    selected
                      ? "bg-indigo-500 font-bold text-white"
                      : isToday
                        ? "border border-indigo-400 text-indigo-600 dark:text-indigo-300"
                        : "text-gray-700 hover:bg-black/5 dark:text-gray-200 dark:hover:bg-white/10"
                  }`}
                >
                  {toPersianDigits(d)}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center gap-2 border-t border-black/5 pt-3 dark:border-white/10" dir="ltr">
            <Clock size={14} className="text-gray-400" />
            <select
              aria-label="ساعت"
              value={hour}
              onChange={(e) => setTime(Number(e.target.value), minute)}
              className="flex-1 rounded-lg border border-black/10 bg-transparent px-2 py-1.5 text-[12px] dark:border-white/10"
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>{pad2(h)}</option>
              ))}
            </select>
            <span className="text-gray-400">:</span>
            <select
              aria-label="دقیقه"
              value={minute}
              onChange={(e) => setTime(hour, Number(e.target.value))}
              className="flex-1 rounded-lg border border-black/10 bg-transparent px-2 py-1.5 text-[12px] dark:border-white/10"
            >
              {MINUTES.map((m) => (
                <option key={m} value={m}>{pad2(m)}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg bg-indigo-500 px-3 py-1.5 text-[12px] font-bold text-white"
            >
              تأیید
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
