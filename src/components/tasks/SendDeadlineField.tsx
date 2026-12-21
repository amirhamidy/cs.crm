"use client";

import { useState } from "react";
import { CalendarClock, X } from "lucide-react";
import TimeRangeModal from "./TimeRangeModal";

export interface SendRange {
    started_at: string;
    deadline: string;
}

const format = (iso: string) =>
    new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

/** ددلاین اختیاری که همراه ارسال تسک به گیرنده می‌رسد. */
export default function SendDeadlineField({
    value,
    onChange,
    disabled,
}: {
    value: SendRange | null;
    onChange: (value: SendRange | null) => void;
    disabled?: boolean;
}) {
    const [open, setOpen] = useState(false);

    return (
        <div className="mb-4 flex items-center gap-2">
            <button
                type="button"
                disabled={disabled}
                onClick={() => setOpen(true)}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-dashed border-indigo-300 bg-indigo-50 py-3 text-[11px] font-bold text-indigo-600 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300"
            >
                <CalendarClock size={13} />
                {value ? `مهلت گیرنده: ${format(value.deadline)}` : "تعیین ددلاین برای گیرنده (اختیاری)"}
            </button>
            {value && (
                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onChange(null)}
                    aria-label="حذف ددلاین"
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-500"
                >
                    <X size={14} />
                </button>
            )}
            <TimeRangeModal
                open={open}
                onClose={() => setOpen(false)}
                initialStartedAt={value?.started_at}
                initialDeadline={value?.deadline}
                onSubmit={async (started_at, deadline) => {
                    onChange({ started_at, deadline });
                    setOpen(false);
                }}
            />
        </div>
    );
}
