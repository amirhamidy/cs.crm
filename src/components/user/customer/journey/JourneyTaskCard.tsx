"use client";

import { useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, FileText, History, MessageSquareText, Paperclip, Timer, UserRound, Users } from "lucide-react";
import type { JourneyComment, JourneyFile, JourneyTask } from "@/types/customerJourney";
import { MUTED, StatusChip } from "./JourneyParts";
import JourneyFilesModal from "./JourneyFilesModal";
import JourneyHistoryModal from "./JourneyHistoryModal";
import JourneyNotesModal from "./JourneyNotesModal";
import { activityCounts, useTaskActivity } from "./TaskHistoryPanel";
import { STATUS, accentFor, fmtDateTime, fmtDuration, fmtNum, fmtRelative, stepProgress, taskStatus } from "./journeyUtils";

type Modal = "history" | "notes" | "files";

function InfoRow({ icon: Icon, label, children }: { icon: typeof UserRound; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 text-[10px]">
      <Icon size={11} className="shrink-0 text-gray-400" />
      <span className="shrink-0 font-semibold text-gray-400">{label}:</span>
      <span className="truncate font-bold text-gray-700 dark:text-white/80">{children}</span>
    </div>
  );
}

/**
 * کارت وظیفه‌ی گردش مشتری — همان کالبد UserTaskCard در /user/processes
 * (نوار رنگی، چیپ وضعیت، عنوان، جدول اطلاعات، همکاران، دکمه‌های پایین).
 * هر دکمه یک مودال مستقل باز می‌کند؛ هیچ چیزی داخل کارت باز نمی‌شود.
 */
export default function JourneyTaskCard({ task, accent, comments, files, focused = false }: {
  task: JourneyTask; accent: string; comments: JourneyComment[]; files: JourneyFile[]; focused?: boolean;
}) {
  const [modal, setModal] = useState<Modal | null>(null);
  const [activityOn, setActivityOn] = useState(false);
  const [flash, setFlash] = useState(focused);
  const activity = useTaskActivity(task.id, activityOn);

  useEffect(() => {
    if (!focused) return;
    setFlash(true);
    const id = window.setTimeout(() => setFlash(false), 2600);
    return () => window.clearTimeout(id);
  }, [focused]);

  const status = taskStatus(task);
  const hex = STATUS[status].hex;
  const steps = task.path?.steps || [];
  const progress = task.result?.is_final ? 100 : stepProgress(steps);
  const myComments = comments.filter((c) => c.task_id === task.id);
  const myFiles = files.filter((f) => f.task_id === task.id);
  const finishedAt = task.result?.finished_at || task.completed_at;
  const assignees = (task.assigned_employees || []).filter((p) => p?.full_name);
  const counts = activityCounts(task, activity, myComments, myFiles);
  const title = task.title || `وظیفه #${fmtNum(task.id)}`;

  const show = (next: Modal) => { if (next !== "files") setActivityOn(true); setModal(next); };
  const close = () => setModal(null);

  const buttons: { id: Modal; label: string; icon: typeof History; count: number; color: string }[] = [
    { id: "history", label: "تاریخچه", icon: History, count: counts.actions, color: "#6366f1" },
    { id: "notes", label: "یادداشت", icon: MessageSquareText, count: counts.comments, color: "#f59e0b" },
    { id: "files", label: "فایل", icon: Paperclip, count: counts.files, color: "#3b82f6" },
  ];

  return (
    <>
      <article
        id={`task-${task.id}`}
        className="group relative flex scroll-mt-24 flex-col overflow-hidden rounded-[1.6rem] border bg-white p-3.5 shadow-[0_6px_22px_rgba(15,23,42,.03)] transition-shadow duration-500 dark:bg-[#111a2d]"
        style={{ borderColor: `${accent}28`, boxShadow: flash ? `0 0 0 3px ${accent}55, 0 10px 30px ${accent}30` : undefined }}
      >
        <div className="absolute inset-y-0 right-0 w-1" style={{ background: `linear-gradient(180deg,${accent},${accent}45)` }} />

        <div className="mb-2.5 flex items-center justify-between gap-2">
          <StatusChip status={status} label={task.result?.status_display || task.status_display} />
          {steps.length > 0 && (
            <span className="flex items-center gap-1.5" title="پیشرفت در مراحل دپارتمان">
              <span className="h-1.5 w-14 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10"><span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${progress}%`, backgroundColor: hex }} /></span>
              <span className="text-[9.5px] font-extrabold tabular-nums" style={{ color: hex }}>{fmtNum(progress)}٪</span>
            </span>
          )}
        </div>

        <h3 className="line-clamp-2 text-[13.5px] font-extrabold leading-snug text-gray-900 dark:text-white">{title}</h3>

        <div className="mt-2.5 flex flex-col gap-1.5 rounded-2xl bg-gray-50 px-3 py-2 dark:bg-white/[.035]">
          <InfoRow icon={UserRound} label="ثبت‌کننده">{task.created_by || "نامشخص"}</InfoRow>
          <InfoRow icon={CalendarDays} label="تاریخ ایجاد">{fmtDateTime(task.created_at)}</InfoRow>
          <InfoRow icon={Timer} label={finishedAt ? "مدت انجام" : "سپری‌شده"}>{fmtDuration(task.created_at, finishedAt) || "—"} · {fmtRelative(task.created_at)}</InfoRow>
        </div>

        <div className="mt-2.5 rounded-2xl bg-indigo-500/[.035] p-2.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[9.5px] font-extrabold text-gray-400"><Users size={11} className="text-indigo-400" />همکاران این وظیفه</div>
          {assignees.length ? (
            <div className="flex flex-wrap gap-1.5">
              {assignees.map((p, i) => {
                const c = accentFor(p.id ?? p.full_name);
                return (
                  <div key={p.id ?? i} className="flex items-center gap-1.5 rounded-full border border-black/[.04] bg-white px-2 py-1 dark:border-white/[.06] dark:bg-white/[.05]">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full text-[8px] font-extrabold text-white" style={{ background: `linear-gradient(135deg,${c},${c}cc)` }}>{p.full_name?.trim().charAt(0)}</span>
                    <span className="text-[9.5px] font-bold text-gray-600 dark:text-gray-300">{p.full_name}</span>
                  </div>
                );
              })}
            </div>
          ) : <span className={`text-[10px] ${MUTED}`}>مسئولی ثبت نشده است.</span>}
        </div>

        {task.description?.trim() && (
          <div className="mt-3 flex items-start gap-2 text-[11px]">
            <div className="flex shrink-0 items-center gap-1 font-bold text-gray-500"><FileText size={12} />توضیحات:</div>
            <p className="line-clamp-3 whitespace-pre-wrap break-words leading-5 text-gray-600 dark:text-gray-300">{task.description}</p>
          </div>
        )}

        {task.result && (task.result.note || task.result.is_final) && (
          <div className="mt-2.5 rounded-xl border px-3 py-2" style={{ borderColor: `${hex}30`, backgroundColor: `${hex}0d` }}>
            <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold" style={{ color: hex }}><CheckCircle2 size={12} />{task.result.is_final ? "نتیجه نهایی" : "وضعیت فعلی"}</div>
            {task.result.note && <p className="mt-1 line-clamp-3 whitespace-pre-wrap break-words text-[11px] leading-5 text-gray-700 dark:text-gray-200">{task.result.note}</p>}
          </div>
        )}

        <div className="mt-2.5 border-t border-gray-100 pt-2.5 dark:border-white/[.06]">
          <div className="grid grid-cols-3 gap-1.5">
            {buttons.map((b) => {
              const Icon = b.icon;
              return (
                <button key={b.id} type="button" onClick={() => show(b.id)} aria-haspopup="dialog" className="flex h-8 items-center justify-center gap-1 rounded-xl border text-[10px] font-extrabold transition-all hover:-translate-y-0.5 hover:shadow-sm active:scale-95" style={{ color: b.color, backgroundColor: `${b.color}0f`, borderColor: `${b.color}30` }}>
                  <Icon size={11} />{b.label}
                  <span className="rounded-md px-1 text-[9px] tabular-nums" style={{ backgroundColor: `${b.color}1c` }}>{fmtNum(b.count)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </article>

      <JourneyHistoryModal open={modal === "history"} onClose={close} task={task} accent={accent} activity={activity} />
      <JourneyNotesModal open={modal === "notes"} onClose={close} task={task} accent={accent} activity={activity} />
      <JourneyFilesModal open={modal === "files"} onClose={close} task={task} accent={accent} files={myFiles} />
    </>
  );
}
