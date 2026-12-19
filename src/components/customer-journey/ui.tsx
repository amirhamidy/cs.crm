"use client";

import type { ReactNode } from "react";
import { Paperclip, Star } from "lucide-react";
import { gradientOf, initialOf } from "@/components/ui/ds";

export const SCROLL_HIDE = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";
export const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60";

export function Avatar({ name, id = 0, size = 28 }: { name: string; id?: number; size?: number }) {
  return (
    <span
      className={`flex shrink-0 select-none items-center justify-center rounded-full bg-gradient-to-br font-extrabold text-white ${gradientOf(id || name.length)}`}
      style={{ width: size, height: size, fontSize: Math.max(9, size * 0.4) }}
      aria-hidden
    >
      {initialOf(name, "؟")}
    </span>
  );
}

export function Chip({ children, className = "", icon }: { children: ReactNode; className?: string; icon?: ReactNode }) {
  return (
    <span className={`inline-flex min-w-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${className}`}>
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}

export const NEUTRAL_CHIP = "bg-gray-100 text-gray-600 dark:bg-white/[0.06] dark:text-gray-300";

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const rounded = Math.round(value);
  return (
    <span className="inline-flex items-center gap-0.5" dir="ltr" role="img" aria-label={`امتیاز ${value} از ۵`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= rounded ? "fill-amber-400 text-amber-400" : "text-gray-300 dark:text-gray-600"} />
      ))}
    </span>
  );
}

/** ردیف «برچسب: مقدار» برای بلوک‌های اطلاعاتی */
export function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500">{label}</p>
      <div className="mt-0.5 truncate text-[11.5px] font-extrabold text-gray-700 dark:text-gray-200">{children}</div>
    </div>
  );
}

export function SectionTitle({ title, hint, count, accent = "#6366f1", icon, action }: {
  title: string; hint?: string; count?: number; accent?: string; icon?: ReactNode; action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        {icon && (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: `${accent}16`, border: `1px solid ${accent}28`, color: accent }}>
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="text-[13px] font-extrabold text-gray-900 dark:text-white">{title}</h3>
            {count !== undefined && (
              <span className="rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold" style={{ background: `${accent}14`, color: accent }}>
                {count.toLocaleString("fa-IR")}
              </span>
            )}
          </div>
          {hint && <p className="mt-0.5 text-[10.5px] font-medium text-gray-400 dark:text-gray-500">{hint}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-gray-100 dark:bg-white/[0.05] ${className}`} />;
}


export function FileChip({ href, label, sub }: { href: string; label: string; sub?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={sub ? `${label} — ${sub}` : label}
      className={`inline-flex max-w-full items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 py-1.5 text-[10.5px] font-bold text-gray-600 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-gray-300 dark:hover:border-indigo-400/50 dark:hover:text-indigo-300 ${FOCUS}`}
    >
      <Paperclip size={11} className="shrink-0" />
      <span className="truncate">{label}</span>
    </a>
  );
}
