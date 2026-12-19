"use client";

import { MessageSquareQuote, Star } from "lucide-react";
import type { JourneyScores } from "@/types/customerJourney";
import { EmptyState } from "@/components/ui/States";
import { CARD } from "@/components/ui/ds";
import { faDate, faNum } from "./format";
import { Avatar, Stars } from "./ui";

export default function ScoresTab({ scores }: { scores: JourneyScores }) {
  const items = [...(scores.items ?? [])].reverse(); // جدیدترین اول
  if (!scores.count || items.length === 0) {
    return <EmptyState icon={<Star size={19} />} title="هنوز امتیازی ثبت نشده" hint="امتیازهای همکاران به این مشتری، همراه با دلیلشان اینجا دیده می‌شود." />;
  }

  const dist = [5, 4, 3, 2, 1, 0].map((n) => ({ n, c: items.filter((i) => Math.round(i.score) === n).length }));
  const max = Math.max(1, ...dist.map((d) => d.c));
  const avg = scores.average ?? items.reduce((s, i) => s + i.score, 0) / items.length;

  return (
    <div className="flex flex-col gap-3">
      <div className={`${CARD} grid gap-5 p-5 sm:grid-cols-[auto_1fr] sm:items-center`}>
        <div className="flex flex-col items-center gap-1.5 sm:px-4">
          <p className="text-[40px] font-black leading-none text-gray-900 dark:text-white">{avg.toLocaleString("fa-IR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</p>
          <Stars value={avg} size={15} />
          <p className="text-[10.5px] font-bold text-gray-400">از {faNum(scores.count)} امتیاز</p>
        </div>
        <ul className="flex flex-col gap-1.5" aria-label="توزیع امتیازها">
          {dist.map((d) => (
            <li key={d.n} className="flex items-center gap-2.5 text-[10.5px] font-bold text-gray-500 dark:text-gray-400">
              <span className="w-4 text-center">{faNum(d.n)}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-white/[0.06]">
                <span className="block h-full rounded-full bg-amber-400" style={{ width: `${(d.c / max) * 100}%` }} />
              </span>
              <span className="w-5 text-left">{faNum(d.c)}</span>
            </li>
          ))}
        </ul>
      </div>

      <ul className="flex flex-col gap-2.5">
        {items.map((s) => (
          <li key={s.id} className="rounded-[1.5rem] border border-gray-100 bg-white p-4 dark:border-white/[0.06] dark:bg-[#111827]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar name={s.by?.full_name ?? "؟"} id={s.by?.id} size={32} />
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-extrabold text-gray-800 dark:text-gray-100">{s.by?.full_name ?? "نامشخص"}</p>
                  <p className="text-[10px] font-bold text-gray-400">{faDate(s.created_at)}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Stars value={s.score} />
                <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-black text-amber-600 dark:text-amber-300">{faNum(s.score)}</span>
              </div>
            </div>
            {s.reason ? (
              <p className="mt-3 flex items-start gap-2 rounded-2xl bg-gray-50 px-3 py-2.5 text-[11.5px] font-medium leading-6 text-gray-600 dark:bg-white/[0.03] dark:text-gray-300">
                <MessageSquareQuote size={13} className="mt-1 shrink-0 text-gray-400" />
                <span className="whitespace-pre-line">{s.reason}</span>
              </p>
            ) : (
              <p className="mt-2 text-[10.5px] font-semibold text-gray-400">دلیلی نوشته نشده است.</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
