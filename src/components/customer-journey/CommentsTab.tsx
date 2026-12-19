"use client";

import { useMemo, useState } from "react";
import { ArrowUpLeft, MessageCircle } from "lucide-react";
import type { JourneyComment, JourneyCommentType } from "@/types/customerJourney";
import { EmptyState } from "@/components/ui/States";
import { COMMENT_TONE, faDate, faNum } from "./format";
import { Avatar, FOCUS, Stars } from "./ui";
import type { JumpTarget } from "./CustomerJourneyPage";

const FILTERS: { key: "all" | JourneyCommentType; label: string }[] = [
  { key: "all", label: "همه" },
  { key: "score_reason", label: "دلیل امتیاز" },
  { key: "step_note", label: "یادداشت مرحله" },
  { key: "order_note", label: "یادداشت سفارش" },
];

export function commentTarget(c: JourneyComment): JumpTarget | null {
  if (c.type === "step_note" && c.task_id) return { kind: "task", id: c.task_id, caseId: c.case_id };
  if (c.type === "order_note" && c.order_task_id) return { kind: "order", id: c.order_task_id, caseId: c.case_id };
  return null;
}

export default function CommentsTab({ comments, onJump }: { comments: JourneyComment[]; onJump: (t: JumpTarget) => void }) {
  const [filter, setFilter] = useState<"all" | JourneyCommentType>("all");
  const counts = useMemo(() => {
    const m: Record<string, number> = { all: comments.length };
    comments.forEach((c) => { m[c.type] = (m[c.type] ?? 0) + 1; });
    return m;
  }, [comments]);
  const shown = filter === "all" ? comments : comments.filter((c) => c.type === filter);

  if (comments.length === 0) {
    return <EmptyState icon={<MessageCircle size={19} />} title="هنوز نظری ثبت نشده" hint="یادداشت‌های مراحل، سفارش‌ها و دلیل امتیازها اینجا جمع می‌شود." />;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="فیلتر نظرات">
        {FILTERS.filter((f) => f.key === "all" || counts[f.key]).map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            aria-pressed={filter === f.key}
            className={`flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-extrabold transition-colors ${FOCUS} ${filter === f.key ? "bg-indigo-600 text-white" : "bg-gray-50 text-gray-500 hover:bg-gray-100 dark:bg-white/[0.05] dark:text-gray-300 dark:hover:bg-white/[0.09]"}`}
          >
            {f.label}
            <span className={`rounded-full px-1.5 text-[10px] ${filter === f.key ? "bg-white/20" : "bg-gray-200/60 dark:bg-white/10"}`}>{faNum(counts[f.key] ?? 0)}</span>
          </button>
        ))}
      </div>

      <ul className="flex flex-col gap-2.5">
        {shown.map((c, i) => {
          const tone = COMMENT_TONE[c.type];
          const target = commentTarget(c);
          const who = c.by?.length ? c.by.join("، ") : "نامشخص";
          return (
            <li key={`${c.type}-${c.at}-${i}`} className="rounded-[1.5rem] border border-gray-100 bg-white p-4 dark:border-white/[0.06] dark:bg-[#111827]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={c.by?.[0] ?? "؟"} id={i + 1} size={32} />
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-extrabold text-gray-800 dark:text-gray-100">{who}</p>
                    <p className="text-[10px] font-bold text-gray-400">{faDate(c.at)}</p>
                  </div>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${tone.chip}`}>{c.type_display || tone.label}</span>
              </div>

              <p className="mt-3 whitespace-pre-line text-[12px] font-medium leading-6 text-gray-700 dark:text-gray-200">{c.text}</p>

              {(typeof c.score === "number" || c.step_name || target) && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2.5 dark:border-white/[0.06]">
                  <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-bold text-gray-400">
                    {typeof c.score === "number" && <span className="inline-flex items-center gap-1.5"><Stars value={c.score} size={12} />{faNum(c.score)} از ۵</span>}
                    {c.step_name && <span>مرحله‌ی {c.step_name}</span>}
                  </div>
                  {target && (
                    <button type="button" onClick={() => onJump(target)} className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-extrabold text-indigo-600 hover:bg-indigo-500/10 dark:text-indigo-300 ${FOCUS}`}>
                      {target.kind === "task" ? "رفتن به وظیفه" : "رفتن به سفارش"}
                      <ArrowUpLeft size={12} />
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
