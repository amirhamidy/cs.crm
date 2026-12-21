"use client";

import { createContext, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, History, MessageSquareText, Paperclip, Repeat2 } from "lucide-react";
import type { JourneyComment, JourneyHistory } from "./journeyView";
import { fmtDateTime, historyMeta, personText } from "./journeyUtils";
import { fileUrl } from "./format";

// Refresh the same permission-scoped journey instead of calling separate task APIs.
export const JourneyRefresh = createContext<{ refresh?: () => void; refreshing: boolean }>({ refreshing: false });

function ActivityRow({ icon: Icon, label, color, at, children }: {
  icon: typeof History; label: string; color: string; at: string; children: ReactNode;
}) {
  return (
    <div className="relative flex gap-3 pb-5 last:pb-0 [&:last-child>span]:hidden">
      <span className="absolute bottom-0 right-[15px] top-8 w-px bg-black/[0.08] dark:bg-white/[0.08]" />
      <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: `${color}1f`, color, border: `1px solid ${color}33` }}>
        <Icon size={14} />
      </div>
      <div className="min-w-0 flex-1 rounded-2xl border border-black/5 bg-black/[0.02] p-3.5 dark:border-white/5 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full px-2.5 py-1 text-[10.5px] font-bold" style={{ background: `${color}1f`, color }}>{label}</span>
          <time dateTime={at} className="text-[10.5px] font-semibold text-gray-600 dark:text-gray-300">{fmtDateTime(at)}</time>
        </div>
        {children}
      </div>
    </div>
  );
}

export function LogItem({ log }: { log: JourneyHistory }) {
  const meta = historyMeta(log);
  const icon = log.action === "advanced" ? ArrowLeft : log.action === "reverted" ? ArrowRight : log.action === "transferred" ? Repeat2 : CheckCircle2;
  return (
    <ActivityRow {...meta} icon={icon} at={log.created_at}>
      {log.step_name && <div className="mt-2.5 text-[10.5px] font-bold text-gray-500 dark:text-gray-400">مرحله: <span className="rounded-lg bg-black/[0.04] px-2 py-0.5 dark:bg-white/5">{log.step_name}</span></div>}
      {!!log.employees?.length && <p className="mt-2.5 text-[10.5px] font-bold text-gray-600 dark:text-gray-300">توسط: {personText(log.employees)}</p>}
      {log.note && <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-black/[0.03] px-3 py-2.5 dark:bg-white/[0.04]">
        <MessageSquareText size={13} className="mt-0.5 shrink-0" style={{ color: meta.color }} />
        <p className="whitespace-pre-wrap break-words text-[11.5px] font-semibold leading-6 text-gray-700 dark:text-gray-200">{log.note}</p>
      </div>}
      {!!log.attachments?.length && <div className="mt-2.5 flex flex-wrap gap-1.5">
        {log.attachments.map(a => a.url && <a key={a.id} href={/^https?:\/\//i.test(a.url) ? a.url : fileUrl(a)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-lg bg-black/[0.04] px-2.5 py-1.5 text-[10.5px] font-bold text-indigo-500 dark:bg-white/5 dark:text-indigo-300">
          <Paperclip size={11} /><span className="max-w-[140px] truncate">{a.name || "پیوست"}</span>
        </a>)}
      </div>}
    </ActivityRow>
  );
}

export function CommentItem({ comment }: { comment: JourneyComment }) {
  return (
    <ActivityRow icon={MessageSquareText} label={`یادداشت ${comment.by}`} color="#f59e0b" at={comment.created_at}>
      {(comment.department_name || comment.step_name) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold text-gray-500 dark:text-gray-400">
          <span>ثبت‌شده در:</span>
          {comment.department_name && <span className="rounded-lg bg-black/[0.04] px-2 py-0.5 dark:bg-white/5">{comment.department_name}</span>}
          {comment.step_name && <span className="rounded-lg bg-black/[0.04] px-2 py-0.5 dark:bg-white/5">مرحله {comment.step_name}</span>}
        </div>
      )}
      <p className="mt-2 whitespace-pre-wrap break-words text-[11.5px] font-semibold leading-6 text-gray-700 dark:text-gray-200">{comment.text}</p>
    </ActivityRow>
  );
}
