"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlarmClock, BadgeCheck, CalendarDays, CheckCircle2, ChevronDown, CircleDot, Clock3, Route, UserRound, UsersRound, XCircle,
} from "lucide-react";
import type { JourneyTask } from "@/types/customerJourney";
import { accentFor, faDate, faDay, faDuration, faTime, fileUrl, nameOf, resultTone } from "./format";
import { Avatar, Chip, FileChip, FOCUS, Meta, NEUTRAL_CHIP } from "./ui";
import Roadmap from "./Roadmap";

type Row = { key: string; name: string; value?: string; overdue?: boolean };

/** شکل step_durations و deadlines در راهنما تعریف نشده؛ فقط ردیف‌های قابل‌تشخیص نمایش داده می‌شوند. */
function durationRows(raw: unknown): Row[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((r: any, i) => {
    if (!r || typeof r !== "object") return [];
    const name = nameOf(r.step_name ?? r.step ?? r.name);
    const sec = r.duration_seconds ?? r.seconds ?? r.duration;
    if (!name || typeof sec !== "number") return [];
    return [{ key: `${r.step_id ?? r.id ?? i}`, name, value: faDuration(sec) }];
  });
}
function deadlineRows(raw: unknown): Row[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((r: any, i) => {
    if (!r || typeof r !== "object" || !r.deadline) return [];
    const name = nameOf(r.step_name ?? r.step ?? r.name);
    if (!name) return [];
    return [{ key: `${r.step_id ?? r.id ?? i}`, name, value: `${faDay(r.deadline)} ${faTime(r.deadline)}`, overdue: Boolean(r.is_overdue) }];
  });
}

function ResultBlock({ task }: { task: JourneyTask }) {
  const r = task.result;
  const tone = resultTone(r?.status);
  if (!r?.is_finished) {
    return (
      <div className="flex items-center gap-2.5 rounded-2xl bg-blue-500/[0.07] px-3 py-2.5 text-blue-700 dark:text-blue-300">
        <CircleDot size={15} className="shrink-0" />
        <p className="text-[11.5px] font-extrabold">
          در حال انجام{task.current_step?.name ? <> در مرحله‌ی <span className="underline decoration-blue-400/40 underline-offset-4">{task.current_step.name}</span></> : null}
        </p>
      </div>
    );
  }
  const Icon = r.status === "sold" ? BadgeCheck : r.status === "cancelled" ? XCircle : CheckCircle2;
  return (
    <div className="flex items-start gap-2.5 rounded-2xl px-3 py-2.5" style={{ background: `${tone.color}12`, color: tone.color }}>
      <Icon size={16} className="mt-0.5 shrink-0" />
      <div className="min-w-0 text-[11.5px] font-extrabold leading-5">
        <p>{r.status_display || tone.label}</p>
        <p className="text-[10.5px] font-bold text-gray-500 dark:text-gray-400">
          {[r.by && `توسط ${r.by}`, r.step_name && `در مرحله‌ی ${r.step_name}`, r.at && faDate(r.at)].filter(Boolean).join(" · ")}
        </p>
      </div>
    </div>
  );
}

function MiniList({ title, icon, rows }: { title: string; icon: React.ReactNode; rows: Row[] }) {
  if (!rows.length) return null;
  return (
    <div className="rounded-2xl bg-gray-50 px-3 py-2.5 dark:bg-white/[0.03]">
      <p className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-extrabold text-gray-400">{icon}{title}</p>
      <ul className="flex flex-col gap-1">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center justify-between gap-3 text-[11px]">
            <span className="truncate font-bold text-gray-600 dark:text-gray-300">{r.name}</span>
            <span className={`shrink-0 font-extrabold ${r.overdue ? "text-red-500" : "text-gray-500 dark:text-gray-400"}`}>{r.value}{r.overdue ? " (گذشته)" : ""}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function TaskPanel({ task, highlighted }: { task: JourneyTask; highlighted?: boolean }) {
  const tone = resultTone(task.result?.status ?? task.status);
  const accent = accentFor(task.department?.id ?? task.id);
  const [roadmapOpen, setRoadmapOpen] = useState(!task.result?.is_finished);
  const durations = durationRows(task.step_durations);
  const deadlines = deadlineRows(task.deadlines);
  const people = task.assigned_employees ?? [];

  return (
    <article
      id={`task-${task.id}`}
      className={`relative overflow-hidden rounded-[1.8rem] border bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.035)] transition-shadow dark:bg-[#111a2d] dark:shadow-none ${highlighted ? "border-indigo-400 ring-4 ring-indigo-500/20" : "border-gray-100 dark:border-white/[0.07]"}`}
    >
      <div className="absolute inset-y-0 right-0 w-1" style={{ background: `linear-gradient(180deg, ${tone.color}, ${tone.color}45)` }} />

      <div className="flex flex-wrap items-center gap-1.5 pr-1">
        <Chip className={tone.chip} icon={<span className="h-1.5 w-1.5 rounded-full" style={{ background: tone.color }} />}>{task.result?.status_display || task.status_display || tone.label}</Chip>
        {task.department?.name && <Chip className={NEUTRAL_CHIP}>{task.department.name}</Chip>}
        {!task.active && <Chip className="bg-gray-500/10 text-gray-500">غیرفعال</Chip>}
      </div>

      <h4 className="mt-2.5 pr-1 text-[14px] font-extrabold leading-6 text-gray-900 dark:text-white">{task.title || "وظیفه‌ی بدون عنوان"}</h4>
      {task.description && <p className="mt-1 whitespace-pre-line pr-1 text-[11.5px] font-medium leading-5 text-gray-500 dark:text-gray-400">{task.description}</p>}

      <div className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl bg-gray-50 px-3.5 py-3 sm:grid-cols-4 dark:bg-white/[0.03]">
        <Meta label="ایجاد توسط"><span className="inline-flex items-center gap-1"><UserRound size={11} className="text-gray-400" />{task.created_by || "—"}</span></Meta>
        <Meta label="تاریخ ایجاد"><span className="inline-flex items-center gap-1"><CalendarDays size={11} className="text-gray-400" />{faDate(task.created_at)}</span></Meta>
        <Meta label="پایان">{task.completed_at ? faDate(task.completed_at) : "هنوز تمام نشده"}</Meta>
        <Meta label="مدت انجام"><span className="inline-flex items-center gap-1"><Clock3 size={11} className="text-gray-400" />{faDuration(task.duration_seconds)}</span></Meta>
      </div>

      <div className="mt-3"><ResultBlock task={task} /></div>

      {people.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="flex items-center gap-1 text-[10px] font-bold text-gray-400"><UsersRound size={12} />مسئولین</span>
          {people.map((p) => (
            <span key={p.id} className="flex items-center gap-1.5 rounded-full bg-gray-50 py-0.5 pl-2.5 pr-0.5 dark:bg-white/[0.05]">
              <Avatar name={p.full_name} id={p.id} size={20} />
              <span className="text-[10.5px] font-bold text-gray-600 dark:text-gray-300">{p.full_name}</span>
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 border-t border-gray-100 pt-3 dark:border-white/[0.06]">
        <button
          type="button"
          onClick={() => setRoadmapOpen((v) => !v)}
          aria-expanded={roadmapOpen}
          className={`flex w-full items-center justify-between gap-2 rounded-xl py-1 text-right ${FOCUS}`}
        >
          <span className="flex items-center gap-2 text-[12px] font-extrabold text-gray-800 dark:text-gray-100">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: `${accent}16`, color: accent }}><Route size={13} /></span>
            مسیر وظیفه
          </span>
          <ChevronDown size={15} className={`text-gray-400 transition-transform ${roadmapOpen ? "rotate-180" : ""}`} />
        </button>

        <AnimatePresence initial={false}>
          {roadmapOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
              <div className="flex flex-col gap-3 pt-3">
                <Roadmap roadmap={task.roadmap} accent={accent} />
                {(durations.length > 0 || deadlines.length > 0) && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <MiniList title="مدت ماندن در هر مرحله" icon={<Clock3 size={11} />} rows={durations} />
                    <MiniList title="مهلت مراحل" icon={<AlarmClock size={11} />} rows={deadlines} />
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {task.attachments?.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-gray-100 pt-3 dark:border-white/[0.06]">
          <span className="text-[10px] font-bold text-gray-400">پیوست‌ها</span>
          {task.attachments.map((f) => <FileChip key={f.id} href={fileUrl(f)} label={f.name} sub={[f.uploaded_by, faDate(f.created_at)].filter(Boolean).join(" · ")} />)}
        </div>
      )}
    </article>
  );
}
