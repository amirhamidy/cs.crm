"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, FolderKanban, ListChecks, Receipt, ShieldAlert } from "lucide-react";
import type { JourneyCase } from "@/types/customerJourney";
import { EmptyState } from "@/components/ui/States";
import { accentFor, faDate, faNum, resourceTitles } from "./format";
import { Chip, FOCUS, NEUTRAL_CHIP } from "./ui";
import TaskPanel from "./TaskPanel";
import OrderTaskCard from "./OrderTaskCard";

export interface FocusTarget { kind: "case" | "task" | "order"; id: number; nonce: number }

export default function CasesTab({
  cases, hiddenCount, openIds, onToggle, focus,
}: {
  cases: JourneyCase[];
  hiddenCount: number;
  openIds: Set<number>;
  onToggle: (id: number) => void;
  focus: FocusTarget | null;
}) {
  const [flash, setFlash] = useState<{ kind: string; id: number } | null>(null);

  useEffect(() => {
    if (!focus) return;
    setFlash({ kind: focus.kind, id: focus.id });
    const prefix = focus.kind === "task" ? "task-" : focus.kind === "order" ? "order-" : "case-";
    const raf = requestAnimationFrame(() => {
      setTimeout(() => {
        document.getElementById(`${prefix}${focus.id}`)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
      }, 260);
    });
    const t = setTimeout(() => setFlash(null), 2600);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, [focus]);

  return (
    <div className="flex flex-col gap-3">
      {hiddenCount > 0 && (
        <div role="status" className="flex items-start gap-2.5 rounded-2xl border border-amber-500/25 bg-amber-500/[0.08] px-4 py-3 text-amber-700 dark:text-amber-300">
          <ShieldAlert size={16} className="mt-0.5 shrink-0" />
          <p className="text-[11.5px] font-bold leading-6">
            {faNum(hiddenCount)} پرونده‌ی این مشتری به دلیل محدودیت دسترسی نمایش داده نشده است.
          </p>
        </div>
      )}

      {cases.length === 0 ? (
        <EmptyState
          icon={<FolderKanban size={19} />}
          title="هنوز پرونده‌ای برای این مشتری ثبت نشده"
          hint={hiddenCount > 0 ? "پرونده‌های موجود برای شما قابل مشاهده نیستند." : "با ساخت پرونده، مسیر وظایف و سفارش‌ها اینجا نمایش داده می‌شود."}
        />
      ) : (
        cases.map((c) => {
          const open = openIds.has(c.id);
          const accent = accentFor(c.id);
          const resources = resourceTitles(c.resources);
          const flashed = flash?.kind === "case" && flash.id === c.id;
          return (
            <section
              key={c.id}
              id={`case-${c.id}`}
              className={`overflow-hidden rounded-[1.5rem] border bg-white shadow-sm transition-shadow dark:bg-[#111827] ${flashed ? "ring-4 ring-indigo-500/20" : ""}`}
              style={{ borderColor: `${accent}30` }}
            >
              <button
                type="button"
                onClick={() => onToggle(c.id)}
                aria-expanded={open}
                aria-controls={`case-body-${c.id}`}
                className={`flex w-full items-center gap-3 px-4 py-3.5 text-right ${FOCUS}`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style={{ background: `${accent}16`, border: `1px solid ${accent}28`, color: accent }}>
                  <FolderKanban size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-[13.5px] font-extrabold text-gray-900 dark:text-white">{c.title}</span>
                    <Chip className={c.active ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" : "bg-gray-500/10 text-gray-500"}>{c.active ? "فعال" : "غیرفعال"}</Chip>
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-bold text-gray-400">
                    <span className="inline-flex items-center gap-1"><ListChecks size={11} />{faNum(c.tasks.length)} وظیفه</span>
                    <span className="inline-flex items-center gap-1"><Receipt size={11} />{faNum(c.order_tasks.length)} سفارش انبار</span>
                    <span>{[c.created_by, faDate(c.created_at)].filter(Boolean).join(" · ")}</span>
                  </span>
                </span>
                <ChevronDown size={16} className={`shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
              </button>

              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    id={`case-body-${c.id}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24 }}
                    className="overflow-hidden"
                  >
                    <div className="flex flex-col gap-3 border-t px-3 pb-4 pt-3 sm:px-4" style={{ borderColor: `${accent}18` }}>
                      {(c.description || resources.length > 0) && (
                        <div className="flex flex-col gap-2 rounded-2xl bg-gray-50 px-3.5 py-3 dark:bg-white/[0.03]">
                          {c.description && <p className="whitespace-pre-line text-[11.5px] font-medium leading-6 text-gray-600 dark:text-gray-300">{c.description}</p>}
                          {resources.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] font-bold text-gray-400">منبع</span>
                              {resources.map((r) => <Chip key={r} className={NEUTRAL_CHIP}>{r}</Chip>)}
                            </div>
                          )}
                        </div>
                      )}

                      {c.tasks.length === 0 && c.order_tasks.length === 0 && (
                        <p className="rounded-2xl border border-dashed border-gray-200 px-3 py-6 text-center text-[11.5px] font-semibold text-gray-400 dark:border-white/[0.07]">
                          برای این پرونده هنوز وظیفه یا سفارشی ثبت نشده است.
                        </p>
                      )}

                      {c.tasks.map((t) => <TaskPanel key={t.id} task={t} highlighted={flash?.kind === "task" && flash.id === t.id} />)}
                      {c.order_tasks.map((o) => <OrderTaskCard key={o.id} order={o} highlighted={flash?.kind === "order" && flash.id === o.id} />)}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })
      )}
    </div>
  );
}
