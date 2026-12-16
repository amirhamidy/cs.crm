"use client";

import { Check, Minus } from "lucide-react";
import type { PermAction } from "@/types/roles";
import type { Coverage } from "@/lib/permissionModel";
import { ACTION_LABEL } from "@/types/roles";

/** هر عمل یک رنگ ثابت دارد تا در همه‌ی ردیف‌ها یک‌جا خوانده شود. */
export const ACTION_STYLE: Record<
  PermAction,
  { on: string; some: string; dot: string; panel: string; panelOn: string; text: string }
> = {
  view: {
    on: "border-transparent bg-sky-500 text-white shadow-sm shadow-sky-500/30",
    some: "border-sky-500/30 bg-sky-500/15 text-sky-600 dark:text-sky-300",
    dot: "bg-sky-500",
    panel: "border-gray-200/70 dark:border-white/[0.06]",
    panelOn: "border-sky-500/30 bg-sky-500/[0.05]",
    text: "text-sky-600 dark:text-sky-300",
  },
  create: {
    on: "border-transparent bg-emerald-500 text-white shadow-sm shadow-emerald-500/30",
    some: "border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
    dot: "bg-emerald-500",
    panel: "border-gray-200/70 dark:border-white/[0.06]",
    panelOn: "border-emerald-500/30 bg-emerald-500/[0.05]",
    text: "text-emerald-600 dark:text-emerald-300",
  },
  edit: {
    on: "border-transparent bg-amber-500 text-white shadow-sm shadow-amber-500/30",
    some: "border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-300",
    dot: "bg-amber-500",
    panel: "border-gray-200/70 dark:border-white/[0.06]",
    panelOn: "border-amber-500/30 bg-amber-500/[0.05]",
    text: "text-amber-600 dark:text-amber-300",
  },
  delete: {
    on: "border-transparent bg-rose-500 text-white shadow-sm shadow-rose-500/30",
    some: "border-rose-500/30 bg-rose-500/15 text-rose-600 dark:text-rose-300",
    dot: "bg-rose-500",
    panel: "border-gray-200/70 dark:border-white/[0.06]",
    panelOn: "border-rose-500/30 bg-rose-500/[0.05]",
    text: "text-rose-600 dark:text-rose-300",
  },
};

const OFF =
  "border-gray-200 bg-white text-transparent hover:border-gray-300 dark:border-white/10 dark:bg-white/[0.02] dark:hover:border-white/20";

/** عرض ثابت ستون‌ها؛ هدر چسبان و ردیف‌ها با همین اندازه هم‌تراز می‌شوند. */
export const TOGGLE_W = 78;
export const TOGGLES_CLASS = "grid w-full grid-cols-4 gap-1.5 md:w-[330px] md:shrink-0";

interface ActionToggleProps {
  action: PermAction;
  coverage: Coverage;
  disabled?: boolean;
  /** برای عمل‌هایی که در این بخش وجود ندارند */
  absent?: boolean;
  onClick: () => void;
  /** در دسکتاپ برچسب را مخفی می‌کنیم چون هدر ستون‌ها آن را نشان می‌دهد */
  alwaysLabel?: boolean;
  title?: string;
}

export function ActionToggle({
  action,
  coverage,
  disabled,
  absent,
  onClick,
  alwaysLabel,
  title,
}: ActionToggleProps) {
  const label = ACTION_LABEL[action];

  if (absent && coverage === "none") {
    return (
      <span
        aria-hidden="true"
        title="در پنل کاری با این مجوز وجود ندارد"
        className="flex h-8 items-center justify-center rounded-xl border border-dashed border-gray-200 text-[11px] text-gray-300 dark:border-white/[0.06] dark:text-gray-700"
      >
        —
      </span>
    );
  }

  const style =
    coverage === "all" ? ACTION_STYLE[action].on : coverage === "some" ? ACTION_STYLE[action].some : OFF;

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={coverage === "all" ? true : coverage === "some" ? "mixed" : false}
      aria-label={label}
      title={title ?? label}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-8 items-center justify-center gap-1 rounded-xl border text-[11px] font-bold transition-all duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 ${style}`}
    >
      {coverage === "all" && <Check size={13} strokeWidth={3} />}
      {coverage === "some" && <Minus size={13} strokeWidth={3} />}
      <span
        className={`${alwaysLabel ? "" : "md:hidden"} ${coverage === "none" ? "text-gray-400 dark:text-gray-500" : ""}`}
      >
        {label}
      </span>
    </button>
  );
}

export const CARD =
  "overflow-hidden rounded-[1.5rem] border border-gray-200/60 bg-white/60 dark:border-white/[0.06] dark:bg-white/[0.015]";

export const INPUT =
  "w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-[12.5px] text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-indigo-400 dark:border-white/10 dark:bg-white/[0.03] dark:text-gray-200";
