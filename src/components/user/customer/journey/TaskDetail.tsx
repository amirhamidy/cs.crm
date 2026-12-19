"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownToLine, Building2, CalendarClock, ChevronDown, Flag, MessageSquareText, Paperclip, Timer, UserRound, Users } from "lucide-react";
import { resolveMediaUrl } from "@/lib/media";
import type { JourneyComment, JourneyFile, JourneyTask } from "@/types/customerJourney";
import { MUTED, StatusChip, StepTrack } from "./JourneyParts";
import TaskHistoryPanel from "./TaskHistoryPanel";
import {
  deptAccent, deptName, fileKind, fmtDateTime, fmtDuration, fmtNum, fmtRelative, fmtSize, personText, stepProgress, taskStatus, STATUS,
} from "./journeyUtils";

function Fact({ icon: Icon, label, children }: { icon: typeof UserRound; label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl bg-gray-50 px-3 py-2 dark:bg-white/[0.035]">
      <div className={`flex items-center gap-1 text-[10px] font-bold ${MUTED}`}><Icon size={10} />{label}</div>
      <div className="mt-0.5 break-words text-[11.5px] font-extrabold text-gray-800 dark:text-gray-100">{children}</div>
    </div>
  );
}

function SubTitle({ icon: Icon, children, count }: { icon: typeof UserRound; children: React.ReactNode; count?: number }) {
  return (
    <div className="mb-2 flex items-center gap-1.5 text-[11.5px] font-extrabold text-gray-700 dark:text-gray-200">
      <Icon size={12} className="text-gray-400" />
      {children}
      {count !== undefined && <span className="rounded-md bg-gray-100 px-1.5 text-[10px] tabular-nums text-gray-500 dark:bg-white/10">{fmtNum(count)}</span>}
    </div>
  );
}

export default function TaskDetail({ task, comments, files, index, defaultOpen = false, showCase = false }: {
  task: JourneyTask; comments: JourneyComment[]; files: JourneyFile[]; index?: number; defaultOpen?: boolean; showCase?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const accent = deptAccent(task.department);
  const status = taskStatus(task);
  const steps = task.path?.steps || [];
  const progress = task.result?.is_final ? 100 : stepProgress(steps);
  const myComments = comments.filter((c) => c.task_id === task.id);
  const myFiles = files.filter((f) => f.task_id === task.id);
  const finishedAt = task.result?.finished_at || task.completed_at;

  return (
    <article id={`task-${task.id}`} className="scroll-mt-24 overflow-hidden rounded-[1.3rem] border bg-white dark:bg-white/[0.025]" style={{ borderColor: `${accent}25` }}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-start gap-3 px-3.5 py-3 text-right">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold text-white shadow-sm" style={{ backgroundColor: accent }}>
          {index !== undefined ? fmtNum(index + 1) : <Building2 size={12} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[12.5px] font-extrabold text-gray-900 dark:text-white">{task.title || `وظیفه #${task.id}`}</span>
            <StatusChip status={status} label={task.result?.status_display || task.status_display} />
          </span>
          <span className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] ${MUTED}`}>
            <span className="font-bold" style={{ color: accent }}>{deptName(task.department)}</span>
            {task.current_step?.name && <span>مرحله: {task.current_step.name}</span>}
            {showCase && task.case_title && <span>پرونده: {task.case_title}</span>}
            <span>{fmtRelative(task.created_at)}</span>
          </span>
          {steps.length > 0 && (
            <span className="mt-2 flex items-center gap-2">
              <span className="h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
                <span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${progress}%`, backgroundColor: STATUS[status].hex }} />
              </span>
              <span className="text-[10.5px] font-extrabold tabular-nums" style={{ color: STATUS[status].hex }}>{fmtNum(progress)}٪</span>
            </span>
          )}
        </span>
        <span className="mt-0.5 flex shrink-0 items-center gap-2">
          {myComments.length > 0 && <span className={`hidden items-center gap-1 text-[10.5px] sm:flex ${MUTED}`}><MessageSquareText size={11} />{fmtNum(myComments.length)}</span>}
          {(myFiles.length > 0 || (task.attachments_count ?? 0) > 0) && <span className={`hidden items-center gap-1 text-[10.5px] sm:flex ${MUTED}`}><Paperclip size={11} />{fmtNum(myFiles.length || task.attachments_count)}</span>}
          <ChevronDown size={15} className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: "easeOut" }} className="overflow-hidden">
            <div className="space-y-4 border-t px-3.5 pb-4 pt-3.5" style={{ borderColor: `${accent}18` }}>
              {task.description && <p className="whitespace-pre-wrap break-words text-[12px] leading-7 text-gray-600 dark:text-gray-300">{task.description}</p>}

              <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                <Fact icon={UserRound} label="ثبت‌کننده">{task.created_by || "نامشخص"}</Fact>
                <Fact icon={Users} label="مسئولان">{personText(task.assigned_employees)}</Fact>
                <Fact icon={CalendarClock} label="تاریخ ایجاد">{fmtDateTime(task.created_at)}</Fact>
                <Fact icon={Timer} label={finishedAt ? "مدت انجام" : "سپری‌شده تا امروز"}>{fmtDuration(task.created_at, finishedAt) || "—"}</Fact>
              </div>

              <div>
                <SubTitle icon={Flag}>مسیر در دپارتمان «{deptName(task.department)}»</SubTitle>
                <StepTrack steps={steps} accent={accent} compact />
              </div>

              {task.result && (
                <div className="rounded-2xl border p-3" style={{ borderColor: `${STATUS[status].hex}30`, backgroundColor: `${STATUS[status].hex}0d` }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11.5px] font-extrabold" style={{ color: STATUS[status].hex }}>
                      {task.result.is_final ? "نتیجه نهایی وظیفه" : "وضعیت فعلی وظیفه"}
                    </span>
                    <StatusChip status={status} label={task.result.final_action_display || task.result.status_display} />
                  </div>
                  {task.result.note && <p className="mt-2 whitespace-pre-wrap break-words text-[12px] leading-7 text-gray-700 dark:text-gray-200">{task.result.note}</p>}
                  {(task.result.by?.length || task.result.finished_at) && (
                    <div className={`mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] ${MUTED}`}>
                      {!!task.result.by?.length && <span>ثبت‌کننده: {personText(task.result.by)}</span>}
                      {task.result.finished_at && <span>{fmtDateTime(task.result.finished_at)}</span>}
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-2xl border border-gray-100 p-3.5 dark:border-white/[0.06]">
                <TaskHistoryPanel taskId={task.id} />
              </div>

              {myFiles.length > 0 && (
                <div>
                  <SubTitle icon={Paperclip} count={myFiles.length}>فایل‌های این وظیفه</SubTitle>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {myFiles.map((f) => {
                      const k = fileKind(f.extension, f.is_image);
                      return (
                        <div key={f.id} className="flex items-center gap-2.5 rounded-xl border border-gray-100 p-2.5 dark:border-white/[0.06]">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[9.5px] font-extrabold" style={{ backgroundColor: `${k.color}16`, color: k.color }}>{k.label}</span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[11.5px] font-extrabold text-gray-800 dark:text-gray-100">{f.name || `فایل #${f.id}`}</div>
                            <div className={`truncate text-[10px] ${MUTED}`}>{fmtSize(f.size)} · {personText(f.uploaded_by)}</div>
                          </div>
                          {f.download_url && (
                            <a href={resolveMediaUrl(f.download_url)} target="_blank" rel="noopener noreferrer" download title="دریافت فایل" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 transition-colors hover:bg-indigo-500 hover:text-white dark:text-indigo-300">
                              <ArrowDownToLine size={14} />
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}
