"use client";

import { useId, useRef, type ComponentType, type ReactNode } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { AlertCircle, RefreshCw, X } from "lucide-react";
import { Backdrop } from "@/components/ui/Backdrop";
import { ModalLayer } from "@/components/ui/ModalLayer";
import { Portal, useIsMobile, useModalBehavior } from "@/components/ui/Portal";
import { Spinner } from "@/components/ui/Spinner";
import { panelMotion } from "@/lib/motion";
import type { JourneyTask } from "@/types/customerJourney";
import { StatusChip, StepTrack } from "./JourneyParts";
import { deptName, fmtNum, taskStatus } from "./journeyUtils";

type Icon = ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>;

const ICON_BTN = "flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.04] text-gray-400 transition-colors hover:text-gray-600 disabled:opacity-40 dark:bg-white/5 dark:hover:text-gray-300";

/**
 * قالب مشترک سه مودال وظیفه (تاریخچه / یادداشت‌ها / فایل‌ها).
 * ریتم هدر از صفحه‌ی جزئیات دپارتمان؛ بدنه و رفتار از مودال تاریخچه‌ی /user/processes:
 * موبایل = شیت پایین، دسکتاپ = کارت وسط، Esc و قفل اسکرول از useModalBehavior.
 * هیچ تب یا دراپ‌داونی داخلش نیست؛ هر مودال فقط یک کار می‌کند.
 */
export default function JourneyModalShell({
  open, onClose, tone, icon: Icon, title, subtitle, task, accent, showSteps = false, onRefresh, refreshing = false, maxWidth = "max-w-[560px]", children,
}: {
  open: boolean; onClose: () => void; tone: string; icon: Icon; title: string; subtitle?: ReactNode;
  task: JourneyTask; accent: string; showSteps?: boolean; onRefresh?: () => void; refreshing?: boolean; maxWidth?: string; children: ReactNode;
}) {
  const isMobile = useIsMobile();
  const reduced = !!useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useModalBehavior({ open, onClose, containerRef: ref });

  const status = taskStatus(task);
  const steps = task.path?.steps || [];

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
              className={`relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none dark:bg-[#111827] md:max-h-[86dvh] md:rounded-3xl md:border md:border-gray-100 md:dark:border-white/[0.08] ${maxWidth}`}
            >
              <div aria-hidden="true" className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-gray-300 md:hidden dark:bg-white/20" />

              {/* هدر — هم‌ریتم با هدر صفحه‌ی جزئیات دپارتمان */}
              <header className="flex shrink-0 items-center justify-between gap-3 px-5 pb-3.5 pt-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${tone}16`, border: `1px solid ${tone}28` }}>
                    <Icon size={16} style={{ color: tone }} />
                  </span>
                  <div className="min-w-0">
                    <h2 id={titleId} className="truncate text-[13.5px] font-extrabold text-gray-900 dark:text-white">{title}</h2>
                    {subtitle && <p className="mt-0.5 truncate text-[11px] text-gray-400 dark:text-gray-500">{subtitle}</p>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {onRefresh && (
                    <button type="button" onClick={onRefresh} disabled={refreshing} title="بروزرسانی" aria-label="بروزرسانی" className={ICON_BTN}>
                      {refreshing ? <Spinner size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                    </button>
                  )}
                  <button type="button" onClick={onClose} aria-label="بستن" className={ICON_BTN}><X size={15} /></button>
                </div>
              </header>

              {/* وظیفه‌ای که این مودال درباره‌ی آن است */}
              <div className="shrink-0 border-y px-5 py-3" style={{ borderColor: `${accent}1f`, backgroundColor: `${accent}09` }}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-7 w-1 shrink-0 rounded-full" style={{ background: `linear-gradient(180deg,${accent},${accent}55)` }} />
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-extrabold text-gray-800 dark:text-gray-100">{task.title || `وظیفه #${fmtNum(task.id)}`}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[11px] text-gray-400 dark:text-gray-500">
                        <span className="font-bold" style={{ color: accent }}>{deptName(task.department)}</span>
                        {task.current_step?.name && <span>مرحله: {task.current_step.name}</span>}
                      </div>
                    </div>
                  </div>
                  <StatusChip status={status} label={task.result?.status_display || task.status_display} />
                </div>
                {showSteps && steps.length > 0 && <div className="mt-3"><StepTrack steps={steps} accent={accent} compact /></div>}
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
            </m.div>
          </ModalLayer>
        </Portal>
      )}
    </AnimatePresence>
  );
}

/* ───────── حالت‌های مشترک بدنه‌ی مودال‌ها ───────── */

export function ModalFailed({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-500/10"><AlertCircle size={18} className="text-red-500" /></span>
      <p className="text-[12px] font-semibold text-red-500 dark:text-red-400">{text}</p>
      <button type="button" onClick={onRetry} className="rounded-full bg-gray-100 px-4 py-2 text-[11.5px] font-bold text-gray-600 transition-colors hover:bg-gray-200 dark:bg-white/[0.06] dark:text-gray-300 dark:hover:bg-white/10">تلاش دوباره</button>
    </div>
  );
}

export function ModalEmpty({ icon: Icon, tone, text, hint }: { icon: Icon; tone: string; text: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ backgroundColor: `${tone}10` }}><Icon size={18} style={{ color: `${tone}99` }} /></span>
      <p className="text-[12px] font-bold text-gray-500 dark:text-gray-400">{text}</p>
      {hint && <p className="max-w-xs text-[11px] leading-5 text-gray-400 dark:text-gray-500">{hint}</p>}
    </div>
  );
}
