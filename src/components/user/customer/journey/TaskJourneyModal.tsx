"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { useTheme } from "next-themes";
import {
  Building2, CalendarDays, CheckCircle2, Flag, History, LayoutDashboard, MessageSquareText, Paperclip, RefreshCw, Timer, UserRound, Users, Workflow, X,
} from "lucide-react";
import { Backdrop } from "@/components/ui/Backdrop";
import { ModalLayer } from "@/components/ui/ModalLayer";
import { Portal, useIsMobile, useModalBehavior } from "@/components/ui/Portal";
import { Spinner } from "@/components/ui/Spinner";
import { LogItem } from "@/components/user/tasks/TaskLogsModal";
import { panelMotion } from "@/lib/motion";
import type { JourneyComment, JourneyFile, JourneyTask } from "@/types/customerJourney";
import { Chip, MUTED, StatusChip, StepTrack } from "./JourneyParts";
import { CommentItem, activityCounts, type TaskActivity } from "./TaskHistoryPanel";
import { TaskActionsTab, TaskCommentsTab, TaskFilesTab } from "./TaskModalTabs";
import {
  STATUS, accentFor, deptName, fmtDateTime, fmtDuration, fmtNum, fmtRelative, personText, stepProgress, taskStatus,
} from "./journeyUtils";

export type ModalTab = "overview" | "actions" | "comments" | "files";

/* ───────── small pieces ───────── */

function Ring({ value, color, size = 48 }: { value: number; color: string; size?: number }) {
  const stroke = 4.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={`پیشرفت ${fmtNum(value)} درصد`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-gray-200 dark:stroke-white/10" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" stroke={color} strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} className="transition-[stroke-dashoffset] duration-700 ease-out" />
      </svg>
      <span className="absolute text-[10.5px] font-extrabold tabular-nums" style={{ color }}>{fmtNum(value)}٪</span>
    </span>
  );
}

function Block({ icon: Icon, title, accent = "#6366f1", children, action }: { icon: typeof Flag; title: string; accent?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-[12px] font-extrabold text-gray-800 dark:text-gray-100">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg" style={{ backgroundColor: `${accent}16` }}><Icon size={12} style={{ color: accent }} /></span>
          {title}
        </h4>
        {action}
      </div>
      {children}
    </section>
  );
}

function Field({ icon: Icon, label, children, color }: { icon: typeof UserRound; label: string; children: ReactNode; color?: string }) {
  return (
    <div className="min-w-0 rounded-2xl bg-gray-50 px-3 py-2.5 dark:bg-white/[0.035]">
      <div className={`flex items-center gap-1 text-[10px] font-bold ${MUTED}`}><Icon size={10} />{label}</div>
      <div className="mt-0.5 break-words text-[12px] font-extrabold text-gray-800 dark:text-gray-100" style={color ? { color } : undefined}>{children || "—"}</div>
    </div>
  );
}

function Tile({ icon: Icon, label, value, color, onClick }: { icon: typeof UserRound; label: string; value: ReactNode; color: string; onClick?: () => void }) {
  const inner = (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${color}16` }}><Icon size={16} style={{ color }} /></span>
      <span className="min-w-0 text-right">
        <span className="block text-[10.5px] font-bold text-gray-500 dark:text-gray-400">{label}</span>
        <span className="block truncate text-[15px] font-extrabold tabular-nums text-gray-900 dark:text-white">{value}</span>
      </span>
    </>
  );
  const cls = "flex min-w-0 items-center gap-2.5 rounded-2xl border border-black/5 bg-white p-3 dark:border-white/5 dark:bg-white/[0.03]";
  return onClick
    ? <button type="button" onClick={onClick} className={`${cls} transition-all hover:-translate-y-0.5 hover:shadow-md`}>{inner}</button>
    : <div className={cls}>{inner}</div>;
}

/* ───────── overview ───────── */

function Overview({ task, accent, activity, comments, files, isDark, onTab }: {
  task: JourneyTask; accent: string; activity: TaskActivity; comments: JourneyComment[]; files: JourneyFile[]; isDark: boolean; onTab: (t: ModalTab) => void;
}) {
  const status = taskStatus(task);
  const color = STATUS[status].hex;
  const steps = task.path?.steps || [];
  const finishedAt = task.result?.finished_at || task.completed_at;
  const counts = activityCounts(task, activity, comments, files);
  const people = (task.assigned_employees || []).filter((p) => p?.full_name);
  const lastLog = activity.logs[0];
  const lastComment = activity.comments[0];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Tile icon={Timer} label={finishedAt ? "مدت انجام" : "سپری‌شده"} value={fmtDuration(task.created_at, finishedAt) || "—"} color="#0ea5e9" />
        <Tile icon={History} label="اقدام‌ها" value={fmtNum(counts.actions)} color="#6366f1" onClick={() => onTab("actions")} />
        <Tile icon={MessageSquareText} label="یادداشت‌ها" value={fmtNum(counts.comments)} color="#f59e0b" onClick={() => onTab("comments")} />
        <Tile icon={Paperclip} label="فایل‌ها" value={fmtNum(counts.files)} color="#3b82f6" onClick={() => onTab("files")} />
      </div>

      {task.description?.trim() && (
        <p className="whitespace-pre-wrap break-words rounded-2xl border-r-4 bg-gray-50 px-4 py-3 text-[12.5px] leading-7 text-gray-700 dark:bg-white/[0.035] dark:text-gray-200" style={{ borderColor: accent }}>{task.description}</p>
      )}

      <Block icon={Flag} accent={accent} title={`مسیر در دپارتمان «${deptName(task.department)}»`}>
        <div className="rounded-2xl border border-gray-100 p-3 dark:border-white/[0.06]"><StepTrack steps={steps} accent={accent} /></div>
      </Block>

      {task.result && (
        <div className="rounded-2xl border p-3.5" style={{ borderColor: `${color}30`, backgroundColor: `${color}0d` }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[12px] font-extrabold" style={{ color }}><CheckCircle2 size={14} />{task.result.is_final ? "نتیجه نهایی وظیفه" : "وضعیت فعلی وظیفه"}</span>
            <StatusChip status={status} label={task.result.final_action_display || task.result.status_display} />
          </div>
          {task.result.note && <p className="mt-2 whitespace-pre-wrap break-words text-[12.5px] leading-7 text-gray-700 dark:text-gray-200">{task.result.note}</p>}
          {(task.result.by?.length || task.result.finished_at) && (
            <div className={`mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] ${MUTED}`}>
              {!!task.result.by?.length && <span>ثبت‌کننده: {personText(task.result.by)}</span>}
              {task.result.finished_at && <span>{fmtDateTime(task.result.finished_at)}</span>}
            </div>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Block icon={UserRound} accent="#14b8a6" title="اطلاعات وظیفه">
          <div className="grid grid-cols-2 gap-2">
            <Field icon={Building2} label="دپارتمان" color={accent}>{deptName(task.department)}</Field>
            <Field icon={Flag} label="مرحله فعلی">{task.current_step?.name}</Field>
            <Field icon={UserRound} label="ثبت‌کننده">{task.created_by || "نامشخص"}</Field>
            <Field icon={CalendarDays} label="تاریخ ایجاد">{fmtDateTime(task.created_at)}</Field>
            {task.case_title && <div className="col-span-2"><Field icon={Building2} label="پرونده">{task.case_title}</Field></div>}
          </div>
        </Block>

        <Block icon={Users} accent="#6366f1" title="همکاران این وظیفه">
          {people.length ? (
            <ul className="grid gap-2">
              {people.map((p, i) => {
                const c = accentFor(p.id ?? p.full_name);
                return (
                  <li key={p.id ?? i} className="flex items-center gap-2.5 rounded-2xl bg-indigo-500/[.04] px-3 py-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-extrabold text-white" style={{ background: `linear-gradient(135deg,${c},${c}cc)` }}>{p.full_name?.trim().charAt(0)}</span>
                    <span className="text-[12px] font-extrabold text-gray-800 dark:text-gray-100">{p.full_name}</span>
                  </li>
                );
              })}
            </ul>
          ) : <p className={`rounded-2xl bg-gray-50 px-3 py-4 text-center text-[11.5px] dark:bg-white/[0.035] ${MUTED}`}>مسئولی برای این وظیفه ثبت نشده است.</p>}
        </Block>
      </div>

      {(lastLog || lastComment) && (
        <div className="grid gap-6 lg:grid-cols-2">
          {lastLog && (
            <Block icon={History} accent="#6366f1" title="آخرین اقدام" action={<button type="button" onClick={() => onTab("actions")} className="text-[11px] font-extrabold text-indigo-600 hover:underline dark:text-indigo-300">همه اقدام‌ها</button>}>
              <LogItem log={lastLog} isLast isDark={isDark} />
            </Block>
          )}
          {lastComment && (
            <Block icon={MessageSquareText} accent="#f59e0b" title="آخرین یادداشت" action={<button type="button" onClick={() => onTab("comments")} className="text-[11px] font-extrabold text-amber-600 hover:underline dark:text-amber-400">همه یادداشت‌ها</button>}>
              <CommentItem comment={lastComment} isLast isDark={isDark} />
            </Block>
          )}
        </div>
      )}
    </div>
  );
}

/* ───────── modal ───────── */

export default function TaskJourneyModal({ open, onClose, task, accent, index, tab, onTab, activity, comments, files }: {
  open: boolean; onClose: () => void; task: JourneyTask; accent: string; index?: number;
  tab: ModalTab; onTab: (t: ModalTab) => void; activity: TaskActivity; comments: JourneyComment[]; files: JourneyFile[];
}) {
  const isMobile = useIsMobile();
  const reduced = !!useReducedMotion();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const ref = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const pillId = useId();

  useModalBehavior({ open, onClose, containerRef: ref });
  useEffect(() => { bodyRef.current?.scrollTo({ top: 0 }); }, [tab]);

  const title = task.title || `وظیفه #${task.id}`;
  const status = taskStatus(task);
  const steps = task.path?.steps || [];
  const progress = task.result?.is_final ? 100 : stepProgress(steps);
  const counts = activityCounts(task, activity, comments, files);
  const busy = activity.loading;

  const tabs: { id: ModalTab; label: string; icon: typeof History; count?: number; color: string }[] = [
    { id: "overview", label: "نمای کلی", icon: LayoutDashboard, color: accent },
    { id: "actions", label: "اقدام‌ها", icon: History, count: counts.actions, color: "#6366f1" },
    { id: "comments", label: "یادداشت‌ها", icon: MessageSquareText, count: counts.comments, color: "#f59e0b" },
    { id: "files", label: "فایل‌ها", icon: Paperclip, count: counts.files, color: "#3b82f6" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <Portal>
          <ModalLayer dir="rtl" className="fixed inset-0 z-[100] flex items-end justify-center md:items-center md:p-4">
            <Backdrop onClick={onClose} />
            <m.div
              ref={ref}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              {...panelMotion(isMobile, reduced)}
              className="relative flex h-[92dvh] w-full max-w-[980px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none dark:bg-[#111827] md:h-[min(88dvh,840px)] md:rounded-3xl md:border md:border-gray-100 md:dark:border-white/10"
            >
              {/* ── header ── */}
              <header className="relative shrink-0 border-b" style={{ borderColor: `${accent}22`, background: `linear-gradient(135deg, ${accent}24 0%, ${accent}0a 55%, transparent 100%)` }}>
                <div aria-hidden="true" className="mx-auto mt-2 h-1 w-10 rounded-full bg-gray-300 md:hidden dark:bg-white/20" />
                <div className="flex items-start gap-3.5 px-4 pb-3.5 pt-3.5 sm:px-6 sm:pt-5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg" style={{ background: `linear-gradient(135deg,${accent},${accent}bb)`, boxShadow: `0 8px 20px ${accent}44` }}>
                    <Workflow size={21} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className={`text-[10.5px] font-bold ${MUTED}`}>
                      {index !== undefined ? `وظیفه شماره ${fmtNum(index + 1)}` : "وظیفه"}
                      {task.created_at ? ` · ایجاد ${fmtRelative(task.created_at)}` : ""}
                    </div>
                    <h2 id={titleId} className="mt-0.5 break-words text-[15.5px] font-extrabold leading-snug text-gray-900 dark:text-white">{title}</h2>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <StatusChip status={status} label={task.result?.status_display || task.status_display} />
                      <Chip color={accent} icon={Building2}>{deptName(task.department)}</Chip>
                      {task.current_step?.name && <Chip icon={Flag}>{`مرحله: ${task.current_step.name}`}</Chip>}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {steps.length > 0 && <div className="hidden sm:block"><Ring value={progress} color={STATUS[status].hex} /></div>}
                    <button type="button" onClick={activity.refresh} disabled={busy} title="بروزرسانی" aria-label="بروزرسانی" className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/[0.04] text-gray-400 transition-colors hover:text-gray-600 disabled:opacity-40 dark:bg-white/5 dark:hover:text-gray-300">
                      {busy ? <Spinner size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                    </button>
                    <button type="button" onClick={onClose} aria-label="بستن" className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/[0.04] text-gray-400 transition-colors hover:text-gray-600 dark:bg-white/5 dark:hover:text-gray-300">
                      <X size={16} />
                    </button>
                  </div>
                </div>

                {/* ── tabs ── */}
                <div role="tablist" aria-label="بخش‌های وظیفه" className="flex gap-1 overflow-x-auto px-3 pb-2.5 sm:px-5">
                  {tabs.map((t) => {
                    const active = tab === t.id;
                    const Icon = t.icon;
                    return (
                      <button key={t.id} type="button" role="tab" aria-selected={active} onClick={() => onTab(t.id)}
                        className="relative flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12px] font-extrabold transition-colors"
                        style={{ color: active ? t.color : "#9ca3af" }}>
                        {active && <m.span layoutId={pillId} className="absolute inset-0 rounded-xl" style={{ backgroundColor: `${t.color}16`, boxShadow: `inset 0 0 0 1px ${t.color}38` }} transition={{ type: "spring", stiffness: 520, damping: 40 }} />}
                        <span className="relative z-10 flex items-center gap-1.5">
                          <Icon size={13} />{t.label}
                          {t.count !== undefined && <span className="rounded-md px-1.5 text-[10px] tabular-nums" style={{ backgroundColor: active ? `${t.color}22` : "rgba(148,163,184,.16)" }}>{fmtNum(t.count)}</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </header>

              {/* ── body ── */}
              <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
                <m.div key={tab} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
                  {tab === "overview" && <Overview task={task} accent={accent} activity={activity} comments={comments} files={files} isDark={isDark} onTab={onTab} />}
                  {tab === "actions" && <TaskActionsTab activity={activity} isDark={isDark} />}
                  {tab === "comments" && <TaskCommentsTab activity={activity} isDark={isDark} />}
                  {tab === "files" && <TaskFilesTab files={files} />}
                </m.div>
              </div>
            </m.div>
          </ModalLayer>
        </Portal>
      )}
    </AnimatePresence>
  );
}
