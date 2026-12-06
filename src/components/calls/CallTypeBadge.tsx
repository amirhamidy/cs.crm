"use client";

import {
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
  PhoneOff,
  Phone,
} from "lucide-react";
import type { CallType } from "@/types/calls";

const STYLE_MAP: Record<
  CallType,
  { bg: string; icon: typeof Phone }
> = {
  incoming: {
    bg: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    icon: PhoneIncoming,
  },
  outgoing: {
    bg: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    icon: PhoneOutgoing,
  },
  missed: {
    bg: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    icon: PhoneMissed,
  },
  rejected: {
    bg: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
    icon: PhoneOff,
  },
  other: {
    bg: "bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-300",
    icon: Phone,
  },
};

export default function CallTypeBadge({
  type,
  label,
}: {
  type: CallType;
  label: string;
}) {
  const cfg = STYLE_MAP[type] ?? STYLE_MAP.other;
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${cfg.bg}`}
    >
      <Icon size={12} />
      {label}
    </span>
  );
}
