"use client";

import { useMemo, useState } from "react";
import { m, AnimatePresence } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { FreeMode } from "swiper/modules";
import "swiper/css";
import "swiper/css/free-mode";
import { ArrowLeft, Building2, ChevronLeft, Inbox, UserRound, Zap } from "lucide-react";
import { useIsMobile } from "@/hooks/useIsMobile";
import type { OrderWorkflowListItem, WorkflowStage } from "@/types/orderWorkflow";
import CreatedAtFooter from "@/components/ui/CreatedAtFooter";
import { STAGES } from "./stages";

const fa = (n: number) => n.toLocaleString("fa-IR");
const tones = {
  active: "border-blue-500/20 bg-blue-500/[.08] text-blue-700 dark:text-blue-300",
  completed: "border-emerald-500/20 bg-emerald-500/[.08] text-emerald-700 dark:text-emerald-300",
  cancelled: "border-rose-500/20 bg-rose-500/[.08] text-rose-700 dark:text-rose-300",
};
export function StatusBadge({ row }: { row: OrderWorkflowListItem }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${tones[row.status]}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {row.status_display}
    </span>
  );
}

type Props = {
  rows: OrderWorkflowListItem[];
  loading: boolean;
  board: boolean;
  stage?: WorkflowStage;
  open: (id: number) => void;
};
export const grid = "grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4";
const byKey = new Map(STAGES.map((s, i) => [s.key, { ...s, index: i }]));

export function OrderCard({ row, open }: { row: OrderWorkflowListItem; open: Props["open"] }) {
  const stage = byKey.get(row.stage);
  const accent =
    row.status === "cancelled" ? "#f43f5e" : row.status === "completed" ? "#10b981" : (stage?.color ?? "#6366f1");
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => open(row.id)}
      className="group relative flex w-full min-w-0 flex-col gap-3 overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-4 pb-2 text-right transition-colors hover:border-indigo-400 focus-visible:outline-indigo-500 dark:border-white/[.08] dark:bg-white/[.035] dark:hover:border-indigo-400/60"
    >
      <span
        className="absolute inset-x-0 top-0 h-0.5"
        style={{ background: `linear-gradient(to left, ${accent}, ${accent}12)` }}
      />
      <span className="flex w-full flex-wrap items-center justify-between gap-2">
        <StatusBadge row={row} />
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-500 dark:text-gray-400">
          فرایند <bdi>#{fa(row.id)}</bdi>
          <ArrowLeft size={14} className="ms-1 text-indigo-500 transition-transform group-hover:-translate-x-1" />
        </span>
      </span>
      <span className="flex w-full items-center gap-2.5">
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: accent + "18", color: accent }}
        >
          <UserRound size={17} />
        </span>
        <span className="min-w-0">
          <strong
            className="block truncate text-[13.5px] font-extrabold leading-6 text-gray-900 dark:text-white"
            title={row.customer_name || row.task_title}
          >
            {row.customer_name || row.task_title || "سفارش بدون عنوان"}
          </strong>
          <span className="block truncate text-[11.5px] leading-5 text-gray-500 dark:text-gray-400">
            {row.customer_order ? `سفارش پرتال ${fa(row.customer_order)}` : `تسک ${fa(row.task)}`}
            {row.customer_name && row.task_title && ` · ${row.task_title}`}
          </span>
        </span>
      </span>
      <span className="w-full rounded-xl bg-slate-900/[.035] p-3 dark:bg-white/[.04]">
        <span className="flex items-center justify-between gap-1.5">
          <span className="truncate font-bold" title={row.stage_display}>
            {row.stage_display || stage?.short}
          </span>
          {stage && (
            <span className="shrink-0 text-[11px] text-gray-500 dark:text-gray-400">
              {fa(stage.index + 1)} از {fa(STAGES.length)}
            </span>
          )}
        </span>
        <span aria-hidden className="mt-2.5 flex gap-1">
          {STAGES.map((s, i) => (
            <span
              key={s.key}
              className="h-1 flex-1 rounded-full bg-gray-200 dark:bg-white/10"
              style={{ backgroundColor: row.status === "completed" || i <= (stage?.index ?? -1) ? accent : undefined }}
            />
          ))}
        </span>
      </span>
      <span className="flex w-full flex-wrap items-center gap-2 text-[11px] font-semibold text-gray-500 dark:text-gray-400">
        {row.department && (
          <span className="inline-flex min-w-0 items-center gap-1">
            <Building2 size={13} className="shrink-0" />
            <span className="truncate">{row.department}</span>
          </span>
        )}
        {row.mode && (
          <span className="rounded-full bg-violet-500/10 px-2 py-1 text-violet-700 dark:text-violet-300">
            {row.mode_display || (row.mode === "photo" ? "عکس" : "اقلام")}
          </span>
        )}
        {row.available_actions.length > 0 && (
          <span className="ms-auto inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-1 text-amber-800 dark:text-amber-300">
            <Zap size={12} />
            نیاز به اقدام شما
          </span>
        )}
      </span>
      <span className="mt-auto w-full">
        {Number(row.receivable_amount) > 0 && (
          <span className="flex flex-wrap justify-between gap-1 text-[11.5px]">
            <span>ماندهٔ وصول</span>
            <strong>{fa(Number(row.remaining_amount))} تومان</strong>
          </span>
        )}
        <CreatedAtFooter value={row.created_at} />
      </span>
    </button>
  );
}

type BoardProps = {
  rows: OrderWorkflowListItem[];
  stage?: WorkflowStage;
  open: (id: number) => void;
};

/** مراحل سفارش به‌صورت اسلایدر (همان رفتار صفحهٔ وظایف: Swiper + FreeMode، بدون اسکرول‌بار افقی). */
export function WorkflowStageBoard({ rows, stage, open }: BoardProps) {
  const isMobile = useIsMobile();
  const [mobileStage, setMobileStage] = useState<WorkflowStage>(STAGES[0].key);
  const groups = useMemo(() => {
    const map = new Map<WorkflowStage, OrderWorkflowListItem[]>();
    for (const row of rows) {
      const group = map.get(row.stage) ?? [];
      group.push(row);
      map.set(row.stage, group);
    }
    return map;
  }, [rows]);

  const column = (s: (typeof STAGES)[number], i: number, mode: "full" | "slide") => {
    const orders = groups.get(s.key) ?? [];
    const isLast = i === STAGES.length - 1;
    return (
      <section
        key={s.key}
        className="relative min-w-0 rounded-3xl border border-gray-100 bg-slate-900/[.025] p-2.5 dark:border-white/[.06] dark:bg-white/[.02]"
      >
        {mode === "slide" && !isLast && (
          <div
            className="pointer-events-none absolute top-7 z-20 flex size-5 items-center justify-center rounded-full border bg-white shadow-sm dark:bg-[#111827]"
            style={{ insetInlineEnd: -10, borderColor: `${s.color}35`, color: s.color }}
          >
            <ChevronLeft size={10} />
          </div>
        )}
        <h3 className="mb-3 flex items-center gap-2.5 px-1 pt-1 text-[13px] font-extrabold">
          <span
            className="flex size-8 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: s.color }}
          >
            {fa(i + 1)}
          </span>
          {s.short}
          <span className="ms-auto rounded-xl bg-white px-2.5 py-1 text-[11px] dark:bg-white/5">
            {fa(orders.length)} سفارش
          </span>
        </h3>
        {orders.length ? (
          <div
            className={
              mode === "full" && stage
                ? grid
                : "scrollbar-thin flex max-h-[66dvh] flex-col gap-3 overflow-y-auto overscroll-contain px-0.5 pb-1 [&>button]:shrink-0"
            }
          >
            {orders.map((row) => (
              <OrderCard key={row.id} row={row} open={open} />
            ))}
          </div>
        ) : (
          <div className="flex h-32 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-gray-200 text-[11.5px] text-gray-500 dark:border-white/10 dark:text-gray-400">
            <Inbox size={19} />
            سفارشی در این مرحله نیست
          </div>
        )}
      </section>
    );
  };

  // فیلتر مرحله: فقط همان مرحله و تمام‌عرض (بدون اسکرول افقی)
  if (stage) {
    const i = STAGES.findIndex((s) => s.key === stage);
    return <section className="min-w-0">{i >= 0 && column(STAGES[i], i, "full")}</section>;
  }

  if (isMobile) {
    const i = Math.max(
      0,
      STAGES.findIndex((s) => s.key === mobileStage),
    );
    return (
      <section className="flex min-w-0 flex-col gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {STAGES.map((s, idx) => {
            const active = idx === i;
            return (
              <button
                key={s.key}
                type="button"
                aria-pressed={active}
                onClick={() => setMobileStage(s.key)}
                className="flex shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 text-[11px] font-bold"
                style={{
                  color: active ? s.color : "#9ca3af",
                  background: active ? `${s.color}14` : undefined,
                  borderColor: active ? `${s.color}45` : "rgba(148,163,184,.25)",
                }}
              >
                <span
                  className="flex size-5 items-center justify-center rounded-lg text-[9px] text-white"
                  style={{ background: s.color }}
                >
                  {fa(idx + 1)}
                </span>
                {s.short}
                <span>{fa(groups.get(s.key)?.length ?? 0)}</span>
              </button>
            );
          })}
        </div>
        <AnimatePresence mode="wait">
          <m.div
            key={STAGES[i].key}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {column(STAGES[i], i, "full")}
          </m.div>
        </AnimatePresence>
      </section>
    );
  }

  return (
    <Swiper modules={[FreeMode]} freeMode slidesPerView="auto" spaceBetween={14} className="!w-full !overflow-hidden">
      {STAGES.map((s, i) => (
        <SwiperSlide key={s.key} className="!h-auto !w-[320px] !overflow-visible">
          {column(s, i, "slide")}
        </SwiperSlide>
      ))}
    </Swiper>
  );
}

export default function WorkflowInbox({ rows, loading, board, stage, open }: Props) {
  if (loading)
    return (
      <div role="status" className={grid}>
        <span className="sr-only">در حال دریافت سفارش‌ها</span>
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="space-y-5 rounded-2xl border border-gray-100 p-4 motion-safe:animate-pulse dark:border-white/5"
          >
            <div className="h-5 w-20 rounded-full bg-gray-100 dark:bg-white/10" />
            <div className="h-9 w-2/3 rounded-xl bg-gray-100 dark:bg-white/5" />
            <div className="h-14 rounded-xl bg-gray-100 dark:bg-white/5" />
            <div className="h-4 w-1/2 rounded-full bg-gray-100 dark:bg-white/5" />
          </div>
        ))}
      </div>
    );
  if (!rows.length)
    return (
      <div className="flex h-60 flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-gray-200 dark:border-white/10">
        <Inbox size={28} className="mb-1 text-indigo-400" />
        <strong className="text-[13px]">سفارشی برای نمایش نیست</strong>
        <p className="text-gray-500 dark:text-gray-400">وضعیت، مرحله یا عبارت جست‌وجو را تغییر دهید.</p>
      </div>
    );
  if (!board)
    return (
      <div className={grid}>
        {rows.map((row) => (
          <OrderCard key={row.id} row={row} open={open} />
        ))}
      </div>
    );
  return <WorkflowStageBoard rows={rows} stage={stage} open={open} />;
}
