"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlarmClock, ArrowLeft, BadgeCheck, Building2, Check, ChevronDown, ChevronLeft, Minus, Undo2, X,
} from "lucide-react";
import type {
  JourneyRoadmapDepartment, JourneyRoadmapStep, JourneyStepAction, JourneyStepState,
} from "@/types/customerJourney";
import { faDate, faDay, faTime, fileUrl, personNames, STEP_STATE_LABEL } from "./format";
import { FileChip, FOCUS, SCROLL_HIDE } from "./ui";

/** هر وضعیت مرحله یک گره‌ی مشخص دارد؛ رنگ + شکل، تا فقط به رنگ وابسته نباشد. */
const NODE: Record<JourneyStepState, { box: string; text: string; icon: React.ReactNode; fade?: boolean }> = {
  done: { box: "border-emerald-500 bg-emerald-500 text-white", text: "text-emerald-600 dark:text-emerald-400", icon: <Check size={14} strokeWidth={3} /> },
  current: { box: "border-blue-600 bg-blue-600 text-white ring-4 ring-blue-500/20", text: "text-blue-600 dark:text-blue-400", icon: <span className="h-2 w-2 rounded-full bg-white" /> },
  pending: { box: "border-gray-300 bg-gray-100 text-gray-400 dark:border-white/15 dark:bg-white/[0.06] dark:text-gray-500", text: "text-gray-500 dark:text-gray-400", icon: <span className="h-1.5 w-1.5 rounded-full bg-current" /> },
  not_reached: { box: "border-gray-200 bg-gray-50 text-gray-300 dark:border-white/10 dark:bg-white/[0.03] dark:text-gray-600", text: "text-gray-400 dark:text-gray-600", icon: <span className="h-1.5 w-1.5 rounded-full bg-current" />, fade: true },
  skipped: { box: "border-dashed border-gray-400 bg-transparent text-gray-400 dark:border-gray-500", text: "text-gray-500 dark:text-gray-400", icon: <Minus size={13} strokeWidth={2.5} /> },
  reverted: { box: "border-orange-500 bg-orange-500/15 text-orange-500", text: "text-orange-600 dark:text-orange-400", icon: <Undo2 size={13} strokeWidth={2.5} /> },
  transferred: { box: "border-violet-500 bg-violet-500/15 text-violet-500", text: "text-violet-600 dark:text-violet-400", icon: <ArrowLeft size={14} strokeWidth={2.5} /> },
  cancelled: { box: "border-red-500 bg-red-500 text-white", text: "text-red-600 dark:text-red-400", icon: <X size={14} strokeWidth={3} /> },
  sold: { box: "border-violet-600 bg-violet-600 text-white", text: "text-violet-600 dark:text-violet-400", icon: <BadgeCheck size={15} strokeWidth={2.4} /> },
};

const ACTION_META: Record<string, { color: string; icon: React.ReactNode }> = {
  advanced: { color: "#10b981", icon: <ChevronLeft size={12} strokeWidth={3} /> },
  reverted: { color: "#f97316", icon: <Undo2 size={12} strokeWidth={2.6} /> },
  transferred: { color: "#8b5cf6", icon: <ArrowLeft size={12} strokeWidth={2.6} /> },
};

function StepNode({ step, isLast, nextDone }: { step: JourneyRoadmapStep; isLast: boolean; nextDone: boolean }) {
  const meta = NODE[step.state] ?? NODE.pending;
  const wasReverted = (step.state === "pending" || step.state === "current") && step.actions?.some((a) => a.action === "reverted");
  const dl = step.deadline;
  const lineDone = step.state === "done" || step.state === "reverted" || step.state === "transferred";

  return (
    <li className={`relative flex min-w-[104px] flex-1 flex-col items-center gap-1.5 px-1 ${meta.fade ? "opacity-60" : ""}`} aria-current={step.state === "current" ? "step" : undefined}>
      {!isLast && (
        <span
          aria-hidden
          className={`absolute top-[15px] h-0.5 ${lineDone && nextDone ? "bg-emerald-500/70" : lineDone ? "bg-gradient-to-l from-gray-200 to-emerald-500/70 dark:from-white/10" : "border-t-2 border-dashed border-gray-200 bg-transparent dark:border-white/10"}`}
          style={{ insetInlineStart: "50%", width: "100%" }}
        />
      )}

      <span className={`relative z-10 flex h-[30px] w-[30px] items-center justify-center rounded-full border-2 ${meta.box}`}>
        {step.state === "current" && <span className="absolute inset-0 animate-ping rounded-full bg-blue-500/30 motion-reduce:hidden" />}
        <span className="relative flex items-center justify-center">{meta.icon}</span>
        {wasReverted && (
          <span title="قبلاً از این مرحله برگشت خورده" className="absolute -left-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-orange-500 text-white dark:border-[#111827]">
            <Undo2 size={8} strokeWidth={3} />
          </span>
        )}
      </span>

      <p className="line-clamp-2 text-center text-[11px] font-extrabold leading-4 text-gray-800 dark:text-gray-100">{step.name}</p>
      <p className={`text-center text-[10px] font-bold ${meta.text}`}>{step.state_display || STEP_STATE_LABEL[step.state]}</p>

      {dl?.deadline && (
        <span
          title={`مهلت: ${faDate(dl.deadline)}${dl.started_at ? ` — شروع: ${faDate(dl.started_at)}` : ""}`}
          className={`mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${dl.is_overdue ? "bg-red-500/10 text-red-600 dark:text-red-400" : "bg-gray-100 text-gray-500 dark:bg-white/[0.06] dark:text-gray-400"}`}
        >
          <AlarmClock size={9} />
          {dl.is_overdue ? "مهلت گذشته" : `${faDay(dl.deadline)} ${faTime(dl.deadline)}`}
        </span>
      )}
    </li>
  );
}

function ActionLog({ actions }: { actions: JourneyStepAction[] }) {
  const [open, setOpen] = useState(false);
  const sorted = useMemo(() => [...actions].sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at)), [actions]);
  if (!sorted.length) return null;

  return (
    <div className="mt-3 border-t border-dashed border-gray-200 pt-3 dark:border-white/[0.07]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`flex items-center gap-1.5 rounded-lg text-[11px] font-extrabold text-gray-500 transition-colors hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-300 ${FOCUS}`}
      >
        <ChevronDown size={13} className={`transition-transform ${open ? "rotate-180" : ""}`} />
        سابقه‌ی اقدام‌ها ({sorted.length.toLocaleString("fa-IR")})
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.ol
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-2 overflow-hidden pt-2.5"
          >
            {sorted.map((a) => {
              const m = ACTION_META[a.action] ?? ACTION_META.advanced;
              const who = personNames(a.employees);
              return (
                <li key={a.id} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white" style={{ background: m.color }}>{m.icon}</span>
                  <div className="min-w-0 flex-1 rounded-xl bg-gray-50 px-3 py-2 dark:bg-white/[0.03]">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                      <p className="text-[11px] font-extrabold text-gray-800 dark:text-gray-100">
                        {a.action_display} <span className="font-bold text-gray-400">در</span> {a.step_name}
                      </p>
                      <span className="text-[10px] font-bold text-gray-400">{faDate(a.created_at)}</span>
                    </div>
                    {who.length > 0 && <p className="mt-0.5 text-[10.5px] font-bold text-gray-500 dark:text-gray-400">{who.join("، ")}</p>}
                    {a.note && <p className="mt-1 whitespace-pre-line text-[11px] font-medium leading-5 text-gray-600 dark:text-gray-300">{a.note}</p>}
                    {a.attachments?.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {a.attachments.map((f) => <FileChip key={f.id} href={fileUrl(f)} label={f.name} sub={f.uploaded_by ?? undefined} />)}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </motion.ol>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Roadmap({ roadmap, accent }: { roadmap: JourneyRoadmapDepartment[]; accent: string }) {
  if (!roadmap?.length) {
    return <p className="rounded-2xl border border-dashed border-gray-200 px-3 py-4 text-center text-[11px] font-semibold text-gray-400 dark:border-white/[0.07]">برای این وظیفه مسیری ثبت نشده است.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      {roadmap.map((dep, di) => {
        const steps = [...dep.steps].sort((a, b) => a.order - b.order);
        const actions = steps.flatMap((s) => s.actions ?? []);
        return (
          <div key={`${dep.department_id}-${di}`}>
            {di > 0 && (
              <div className="my-1 flex items-center justify-center gap-2 text-[10px] font-extrabold text-violet-600 dark:text-violet-400">
                <span className="h-px flex-1 bg-violet-500/20" />
                <ArrowLeft size={11} className="rotate-[-90deg]" />
                منتقل شد به دپارتمان بعدی
                <span className="h-px flex-1 bg-violet-500/20" />
              </div>
            )}

            <div className={`rounded-[1.4rem] border p-3 ${dep.is_current ? "bg-white dark:bg-white/[0.025]" : "bg-gray-50/70 dark:bg-white/[0.015]"}`} style={{ borderColor: dep.is_current ? `${accent}30` : undefined }}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg" style={{ background: `${accent}16`, color: accent }}><Building2 size={12} /></span>
                  <h5 className="truncate text-[12px] font-extrabold text-gray-800 dark:text-gray-100">{dep.department_name}</h5>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${dep.is_current ? "bg-blue-500/10 text-blue-600 dark:text-blue-400" : "bg-gray-100 text-gray-500 dark:bg-white/[0.06] dark:text-gray-400"}`}>
                  {dep.is_current ? "دپارتمان فعلی" : "دپارتمان قبلی"}
                </span>
              </div>

              <div className={`overflow-x-auto pb-1 ${SCROLL_HIDE}`}>
                <ol className="flex min-w-max items-start">
                  {steps.map((s, i) => (
                    <StepNode key={s.step_id} step={s} isLast={i === steps.length - 1} nextDone={["done", "reverted", "transferred", "current", "sold"].includes(steps[i + 1]?.state)} />
                  ))}
                </ol>
              </div>

              <ActionLog actions={actions} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
