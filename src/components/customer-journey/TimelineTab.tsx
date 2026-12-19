"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft, ArrowUpLeft, ArrowUpDown, ChevronLeft, Flag, FolderKanban, History, ListChecks, Receipt, Star, Undo2, UserPlus,
} from "lucide-react";
import type { JourneyEvent, JourneyEventType } from "@/types/customerJourney";
import { EmptyState } from "@/components/ui/States";
import { EVENT_COLOR, dayKey, faLongDay, faTime } from "./format";
import { FOCUS } from "./ui";
import type { JumpTarget } from "./CustomerJourneyPage";

const ICON: Record<JourneyEventType, React.ReactNode> = {
  customer_created: <UserPlus size={13} />,
  customer_score: <Star size={13} />,
  case_created: <FolderKanban size={13} />,
  task_created: <ListChecks size={13} />,
  step_advanced: <ChevronLeft size={14} strokeWidth={2.8} />,
  step_reverted: <Undo2 size={13} strokeWidth={2.6} />,
  step_transferred: <ArrowLeft size={13} strokeWidth={2.6} />,
  task_finished: <Flag size={13} />,
  order_task_created: <Receipt size={13} />,
};

function target(e: JourneyEvent): JumpTarget | null {
  if (e.task_id) return { kind: "task", id: e.task_id, caseId: e.case_id };
  if (e.order_task_id) return { kind: "order", id: e.order_task_id, caseId: e.case_id };
  if (e.case_id) return { kind: "case", id: e.case_id, caseId: e.case_id };
  return null;
}

export default function TimelineTab({ events, onJump }: { events: JourneyEvent[]; onJump: (t: JumpTarget) => void }) {
  const [newestFirst, setNewestFirst] = useState(false);

  const groups = useMemo(() => {
    const sorted = [...events].sort((a, b) => (newestFirst ? +new Date(b.at) - +new Date(a.at) : +new Date(a.at) - +new Date(b.at)));
    const out: { key: string; label: string; items: JourneyEvent[] }[] = [];
    sorted.forEach((e) => {
      const key = dayKey(e.at);
      const last = out[out.length - 1];
      if (last && last.key === key) last.items.push(e);
      else out.push({ key, label: faLongDay(e.at), items: [e] });
    });
    return out;
  }, [events, newestFirst]);

  if (events.length === 0) {
    return <EmptyState icon={<History size={19} />} title="هنوز رویدادی ثبت نشده" hint="ساخت پرونده، پیشرفت مراحل و امتیازها به ترتیب زمان اینجا نمایش داده می‌شود." />;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setNewestFirst((v) => !v)}
          className={`flex h-8 items-center gap-1.5 rounded-full bg-gray-50 px-3.5 text-[11px] font-extrabold text-gray-500 transition-colors hover:bg-gray-100 dark:bg-white/[0.05] dark:text-gray-300 dark:hover:bg-white/[0.09] ${FOCUS}`}
        >
          <ArrowUpDown size={12} />
          {newestFirst ? "جدیدترین اول" : "قدیمی‌ترین اول"}
        </button>
      </div>

      {groups.map((g) => (
        <section key={g.key} className="rounded-[1.5rem] border border-gray-100 bg-white p-4 dark:border-white/[0.06] dark:bg-[#111827]">
          <h4 className="mb-3 text-[11.5px] font-extrabold text-gray-500 dark:text-gray-400">{g.label}</h4>
          <ol className="relative flex flex-col gap-4 pr-9 before:absolute before:bottom-2 before:right-[13px] before:top-2 before:w-0.5 before:rounded-full before:bg-gray-100 dark:before:bg-white/[0.07]">
            {g.items.map((e, i) => {
              const color = EVENT_COLOR[e.type] ?? "#94a3b8";
              const t = target(e);
              return (
                <li key={`${e.at}-${e.type}-${i}`} className="relative">
                  <span className="absolute -right-9 top-0 flex h-7 w-7 items-center justify-center rounded-full text-white ring-4 ring-white dark:ring-[#111827]" style={{ background: color }}>
                    {ICON[e.type] ?? <History size={13} />}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                      <p className="text-[12px] font-extrabold leading-6 text-gray-800 dark:text-gray-100">{e.title}</p>
                      <span className="text-[10.5px] font-bold text-gray-400">{faTime(e.at)}</span>
                    </div>
                    {e.detail && <p className="text-[11px] font-medium leading-5 text-gray-500 dark:text-gray-400">{e.detail}</p>}
                    {e.note && <p className="mt-1.5 whitespace-pre-line rounded-xl bg-gray-50 px-3 py-2 text-[11px] font-medium leading-5 text-gray-600 dark:bg-white/[0.03] dark:text-gray-300">{e.note}</p>}
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10.5px] font-bold text-gray-400">{e.by?.length ? e.by.join("، ") : ""}</span>
                      {t && (
                        <button type="button" onClick={() => onJump(t)} className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10.5px] font-extrabold text-indigo-600 hover:bg-indigo-500/10 dark:text-indigo-300 ${FOCUS}`}>
                          {t.kind === "task" ? "مشاهده وظیفه" : t.kind === "order" ? "مشاهده سفارش" : "مشاهده پرونده"}
                          <ArrowUpLeft size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
