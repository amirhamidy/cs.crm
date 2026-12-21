"use client";

import type { ComponentType, ReactNode } from "react";
import { motion } from "framer-motion";
import { Check, CheckCircle2, ChevronLeft, FileText, Star } from "lucide-react";
import type { JourneyHistory, JourneyStep } from "./journeyView";
import {
  STATUS, STEP_STATE, fmtDateTime, fmtNum, historyMeta, initial, personText, type StatusKey,
} from "./journeyUtils";

type Icon = ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>;

export const PANEL = "rounded-[1.45rem] border border-gray-200/80 bg-white shadow-[0_6px_22px_rgba(15,23,42,0.025)] dark:border-white/[0.07] dark:bg-white/[0.025] dark:shadow-none";
export const SOFT = "rounded-2xl bg-gray-50 dark:bg-white/[0.035]";
export const MUTED = "text-gray-400 dark:text-gray-500";

/* ───────── hero stat tile (same language as the dashboard StatsCard) ───────── */

const TILE: Record<string, { bg: string; icon: string; text: string }> = {
  blue: { bg: "from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950", icon: "bg-blue-500/15 dark:bg-blue-400/20", text: "text-blue-600 dark:text-blue-400" },
  green: { bg: "from-emerald-50 to-teal-50 dark:from-emerald-950 dark:to-teal-950", icon: "bg-emerald-500/15 dark:bg-emerald-400/20", text: "text-emerald-600 dark:text-emerald-400" },
  purple: { bg: "from-purple-50 to-fuchsia-50 dark:from-purple-950 dark:to-fuchsia-950", icon: "bg-purple-500/15 dark:bg-purple-400/20", text: "text-purple-600 dark:text-purple-400" },
  orange: { bg: "from-orange-50 to-amber-50 dark:from-orange-950 dark:to-amber-950", icon: "bg-orange-500/15 dark:bg-orange-400/20", text: "text-orange-600 dark:text-orange-400" },
  pink: { bg: "from-pink-50 to-rose-50 dark:from-pink-950 dark:to-rose-950", icon: "bg-pink-500/15 dark:bg-pink-400/20", text: "text-pink-600 dark:text-pink-400" },
};

export function StatTile({ title, value, hint, icon: Icon, tone, index = 0, onClick }: {
  title: string; value: ReactNode; hint?: ReactNode; icon: Icon; tone: keyof typeof TILE; index?: number; onClick?: () => void;
}) {
  const t = TILE[tone];
  const cls = `flex h-full w-full min-w-0 items-center gap-3 rounded-2xl border border-black/5 bg-gradient-to-br p-3.5 text-right transition-shadow dark:border-white/5 ${t.bg}`;
  const inner = (
    <>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${t.icon}`}><Icon size={18} className={t.text} /></span>
      <span className="min-w-0">
        <span className="block text-[11px] font-bold text-gray-500 dark:text-gray-400">{title}</span>
        <span className="mt-0.5 block truncate text-[17px] font-extrabold tabular-nums text-gray-900 dark:text-white">{value}</span>
        {hint && <span className="block truncate text-[10.5px] text-gray-400 dark:text-gray-500">{hint}</span>}
      </span>
    </>
  );
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: index * 0.05, ease: "easeOut" }} className="min-w-0">
      {onClick ? <button type="button" onClick={onClick} className={`${cls} hover:shadow-md`}>{inner}</button> : <div className={cls}>{inner}</div>}
    </motion.div>
  );
}

/* ───────── panel with title ───────── */

export function Section({ icon: Icon, title, hint, accent = "#6366f1", action, children, className = "" }: {
  icon?: Icon; title: ReactNode; hint?: ReactNode; accent?: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={`${PANEL} ${className}`}>
      <header className="flex items-center justify-between gap-3 px-4 pb-1 pt-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {Icon && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${accent}16`, border: `1px solid ${accent}28` }}>
              <Icon size={13} style={{ color: accent }} />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="truncate text-[12.5px] font-extrabold text-gray-800 dark:text-gray-100">{title}</h3>
            {hint && <p className={`truncate text-[11px] ${MUTED}`}>{hint}</p>}
          </div>
        </div>
        {action}
      </header>
      <div className="p-4 pt-3">{children}</div>
    </section>
  );
}

export function Empty({ icon: Icon = FileText, text, hint }: { icon?: Icon; text: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 dark:bg-white/[0.04]"><Icon size={20} className="text-gray-300 dark:text-gray-600" /></span>
      <p className="text-[12px] font-bold text-gray-500 dark:text-gray-400">{text}</p>
      {hint && <p className={`max-w-xs text-[11px] leading-5 ${MUTED}`}>{hint}</p>}
    </div>
  );
}

export function Avatar({ name, size = 32, color }: { name?: string; size?: number; color?: string }) {
  return (
    <span
      className="flex shrink-0 select-none items-center justify-center rounded-xl font-extrabold text-white"
      style={{ width: size, height: size, fontSize: size * 0.4, background: color ? `linear-gradient(135deg, ${color}, ${color}cc)` : "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
    >
      {initial(name)}
    </span>
  );
}

export function StatusChip({ status, label }: { status: StatusKey; label?: string }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-extrabold ${s.chip}`}>
      <span className="relative flex h-1.5 w-1.5">
        {status === "in_progress" && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${s.dot} opacity-60`} />}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${s.dot}`} />
      </span>
      {label || s.label}
    </span>
  );
}

export function Chip({ children, color, icon: Icon }: { children: ReactNode; color?: string; icon?: Icon }) {
  return (
    <span
      className="inline-flex max-w-full items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold"
      style={color ? { backgroundColor: `${color}14`, color } : undefined}
    >
      {Icon && <Icon size={10} />}
      <span className={`truncate ${color ? "" : "text-gray-500 dark:text-gray-400"}`}>{children}</span>
    </span>
  );
}

export function Stars({ value, size = 12 }: { value?: number; size?: number }) {
  const v = Math.round(value || 0);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${fmtNum(v)} از ۵`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= v ? "fill-amber-400 text-amber-400" : "text-gray-300 dark:text-gray-600"} />
      ))}
    </span>
  );
}

/* ───────── department-stage style stepper ───────── */

export function StepTrack({ steps, accent = "#6366f1", compact = false }: { steps: JourneyStep[]; accent?: string; compact?: boolean }) {
  if (!steps.length) return <p className={`text-[11px] ${MUTED}`}>مراحل این دپارتمان در دسترس نیست.</p>;
  return (
    <div className="overflow-x-auto pb-1">
      <ol className="flex min-w-max items-stretch gap-2">
        {steps.map((step, i) => {
          const st = step.state === "sold" ? "final" : step.state === "pending" || step.state === "not_reached" ? "upcoming" : step.state;
          const meta = STEP_STATE[st] || STEP_STATE.upcoming;
          const active = st === "current" || st === "final";
          const done = st === "done";
          const color = done ? "#10b981" : active ? (st === "final" ? "#8b5cf6" : accent) : "#9ca3af";
          return (
            <li key={`${step.department}-${step.id}-${i}`} className="flex items-center gap-2">
              <div
                className={`relative flex ${compact ? "min-w-[104px] px-2.5 py-2" : "min-w-[128px] px-3 py-2.5"} flex-col gap-1 rounded-[1.1rem] border bg-white dark:bg-white/[0.025]`}
                style={{ borderColor: active || done ? `${color}40` : undefined, boxShadow: active ? `0 0 0 3px ${color}14` : undefined }}
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10.5px] font-extrabold text-white" style={{ backgroundColor: color, opacity: st === "upcoming" ? 0.45 : 1 }}>
                    {done ? <Check size={12} strokeWidth={3} /> : st === "final" ? <CheckCircle2 size={12} /> : fmtNum(i + 1)}
                  </span>
                  <span className={`truncate text-[11.5px] font-extrabold ${st === "upcoming" ? "text-gray-400 dark:text-gray-500" : "text-gray-800 dark:text-gray-100"}`}>{step.name || "مرحله"}</span>
                </div>
                <span className="text-[10px] font-bold" style={{ color }}>{step.state_display || meta.label}</span>
                {step.deadline?.deadline && <span className={`text-[10px] ${step.deadline.is_overdue ? "text-red-500" : MUTED}`}>مهلت: {fmtDateTime(step.deadline.deadline)}</span>}
              </div>
              {i < steps.length - 1 && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border bg-white dark:bg-[#0f172a]" style={{ borderColor: `${done ? "#10b981" : "#9ca3af"}35`, color: done ? "#10b981" : "#9ca3af" }}>
                  <ChevronLeft size={10} strokeWidth={2.5} />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ───────── vertical history list ───────── */

export function HistoryList({ items }: { items: JourneyHistory[] }) {
  if (!items.length) return <p className={`text-[11px] ${MUTED}`}>هنوز تغییری در مراحل این وظیفه ثبت نشده است.</p>;
  return (
    <ol className="relative space-y-3 pr-5">
      <span className="absolute bottom-1 right-[7px] top-1 w-px bg-gray-200 dark:bg-white/10" />
      {items.map((h, i) => {
        const meta = historyMeta(h);
        return (
          <li key={h.id ?? i} className="relative">
            <span className="absolute -right-5 top-1 flex h-[15px] w-[15px] items-center justify-center rounded-full bg-white dark:bg-[#0f172a]" style={{ boxShadow: `0 0 0 2px ${meta.color}55` }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
            </span>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-[11.5px] font-extrabold text-gray-800 dark:text-gray-100">{meta.label}</span>
              <span className={`text-[10.5px] tabular-nums ${MUTED}`}>{fmtDateTime(h.created_at)}</span>
            </div>
            <div className={`mt-0.5 text-[10.5px] ${MUTED}`}>
              {personText(h.employees)}{h.step_name ? ` · ${h.step_name}` : ""}
            </div>
            {h.note && <p className="mt-1.5 whitespace-pre-wrap break-words rounded-xl bg-gray-50 px-2.5 py-2 text-[11px] leading-6 text-gray-600 dark:bg-white/[0.035] dark:text-gray-300">{h.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}

/* ───────── segmented filter chips ───────── */

export function FilterChips<T extends string>({ value, onChange, options }: {
  value: T; onChange: (v: T) => void; options: { id: T; label: string; count?: number; color?: string }[];
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${active ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300" : "border-gray-200 bg-gray-50 text-gray-500 hover:bg-gray-100 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-gray-400 dark:hover:bg-white/[0.06]"}`}
          >
            {o.color && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: o.color }} />}
            {o.label}
            {o.count !== undefined && <span className="rounded-md bg-black/5 px-1.5 text-[10px] tabular-nums dark:bg-white/10">{fmtNum(o.count)}</span>}
          </button>
        );
      })}
    </div>
  );
}
