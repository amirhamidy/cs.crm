"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Pencil, X } from "lucide-react";
import { internalTasksApi } from "@/lib/api/internalTasks";
import type { InternalTaskRoutine } from "./Types";

function toLocalInput(iso: string) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function EditRoutineButton({
    routine,
    onUpdated,
}: {
    routine: InternalTaskRoutine;
    onUpdated?: (routine: InternalTaskRoutine) => void;
}) {
    const [open, setOpen] = useState(false);
    const [startAt, setStartAt] = useState(toLocalInput(routine.start_at));
    const [interval, setInterval_] = useState(String(routine.interval_days));
    const [active, setActive] = useState(routine.is_active);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function openModal() {
        setStartAt(toLocalInput(routine.start_at));
        setInterval_(String(routine.interval_days));
        setActive(routine.is_active);
        setError(null);
        setOpen(true);
    }

    async function save() {
        const days = Number(interval);
        if (!startAt) return setError("زمان شروع را مشخص کنید");
        if (!Number.isInteger(days) || days < 1) return setError("بازه تکرار نامعتبر است");
        setSaving(true);
        setError(null);
        try {
            const payload = {
                start_at: new Date(startAt).toISOString(),
                interval_days: days,
                is_active: active,
            };
            const res = (await internalTasksApi.updateRoutine(routine.id, payload)) as unknown as {
                data?: Partial<InternalTaskRoutine>;
            };
            onUpdated?.({ ...routine, ...payload, ...(res?.data && typeof res.data === "object" ? res.data : {}) });
            setOpen(false);
        } catch {
            setError("ویرایش تسک روتین با خطا مواجه شد.");
        } finally {
            setSaving(false);
        }
    }

    const input =
        "w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-[12px] text-gray-900 outline-none focus:border-indigo-400 dark:border-white/[.08] dark:bg-white/[.03] dark:text-white";

    return (
        <>
            <button
                type="button"
                onClick={openModal}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/[0.08] text-amber-500 transition-all hover:bg-amber-500/[0.14]"
                title="ویرایش تسک روتین"
            >
                <Pencil size={13} />
            </button>
            <AnimatePresence>
                {open && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center px-4"
                        style={{ background: "rgba(0,0,0,.45)", backdropFilter: "blur(3px)" }}
                        onClick={() => !saving && setOpen(false)}>
                        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
                            onClick={(e) => e.stopPropagation()} dir="rtl"
                            className="flex w-full max-w-md flex-col gap-3 rounded-[2rem] border border-gray-100 bg-white p-8 shadow-sm dark:border-white/[.06] dark:bg-[#0f172a]">
                            <div className="flex items-center justify-between">
                                <h3 className="text-[14px] font-extrabold text-gray-900 dark:text-white">ویرایش تسک روتین</h3>
                                <button type="button" onClick={() => setOpen(false)} disabled={saving} className="flex h-8 w-8 items-center justify-center rounded-xl bg-gray-100 text-gray-400 dark:bg-white/[.05]"><X size={15} /></button>
                            </div>
                            <label className="text-[11px] font-bold text-gray-400">شروع</label>
                            <input type="datetime-local" className={input} value={startAt} onChange={(e) => setStartAt(e.target.value)} />
                            <label className="text-[11px] font-bold text-gray-400">بازه تکرار (روز)</label>
                            <input type="number" min={1} className={input} value={interval} onChange={(e) => setInterval_(e.target.value)} />
                            <label className="flex items-center gap-2 text-[12px] font-bold text-gray-600 dark:text-gray-300">
                                <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
                                فعال
                            </label>
                            {error && <p className="text-[11px] font-bold text-red-500">{error}</p>}
                            <div className="flex gap-2 pt-2">
                                <button type="button" onClick={save} disabled={saving}
                                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-500 py-2.5 text-[12px] font-bold text-white disabled:opacity-50">
                                    {saving && <Loader2 size={13} className="animate-spin" />}ذخیره
                                </button>
                                <button type="button" onClick={() => setOpen(false)} disabled={saving}
                                    className="rounded-xl bg-gray-100 px-5 py-2.5 text-[12px] font-bold text-gray-500 dark:bg-white/[.05]">انصراف</button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
