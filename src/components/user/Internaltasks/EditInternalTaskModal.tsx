"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Pencil, X } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { internalTasksApi } from "@/lib/api/internalTasks";
import { fetchEmployeeList } from "./Api";
import type { InternalTask } from "./types";

interface Props {
    task: InternalTask;
    onClose: () => void;
    onUpdated: (task: InternalTask) => void;
}

export default function EditInternalTaskModal({ task, onClose, onUpdated }: Props) {
    const userId = useAuthStore((s) => s.userId);
    const [title, setTitle] = useState(task.title);
    const [description, setDescription] = useState(task.description || "");
    const [assigned, setAssigned] = useState<number[]>((task.assigned_to || []).map((e) => e.id));
    const [employees, setEmployees] = useState<{ id: number; name: string }[]>(
        (task.assigned_to || []).map((e) => ({ id: e.id, name: e.full_name })),
    );
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchEmployeeList()
            .then(({ data }) =>
                setEmployees(
                    (data as unknown as Record<string, unknown>[]).map((e) => ({
                        id: Number(e.id),
                        name: String(e.full_name || e.username || e.id),
                    })),
                ),
            )
            .catch(() => { });
    }, []);

    const toggle = (id: number) =>
        setAssigned((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

    async function save() {
        if (!title.trim()) return setError("عنوان الزامی است");
        if (assigned.length === 0) return setError("حداقل یک گیرنده انتخاب کنید");
        setSaving(true);
        setError(null);
        try {
            const res = (await internalTasksApi.update(task.id, {
                title: title.trim(),
                description: description.trim(),
                assigned_to: assigned,
                created_by: Number(userId),
            })) as unknown as { data?: InternalTask };
            const data = res?.data;
            onUpdated({
                ...task,
                ...(data && typeof data === "object" ? data : {}),
                title: title.trim(),
                description: description.trim(),
                assigned_to: employees
                    .filter((e) => assigned.includes(e.id))
                    .map((e) => ({ id: e.id, full_name: e.name })),
            });
            onClose();
        } catch {
            setError("ویرایش تیکت با خطا مواجه شد. دوباره تلاش کنید.");
        } finally {
            setSaving(false);
        }
    }

    const input =
        "w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-[12px] text-gray-900 outline-none focus:border-indigo-400 dark:border-white/[.08] dark:bg-white/[.03] dark:text-white";

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4"
            style={{ background: "rgba(0,0,0,.45)", backdropFilter: "blur(3px)" }} onClick={onClose}>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
                onClick={(e) => e.stopPropagation()} dir="rtl"
                className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border border-gray-100 bg-white shadow-sm dark:border-white/[.06] dark:bg-[#0f172a]">
                <div className="flex items-center justify-between px-8 pb-4 pt-8">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/10"><Pencil size={15} className="text-indigo-500" /></div>
                        <h3 className="text-[14px] font-extrabold text-gray-900 dark:text-white">ویرایش تیکت</h3>
                    </div>
                    <button type="button" onClick={onClose} disabled={saving} className="flex h-8 w-8 items-center justify-center rounded-xl bg-gray-100 text-gray-400 dark:bg-white/[.05]"><X size={15} /></button>
                </div>
                <div className="flex flex-col gap-3 overflow-y-auto px-8 pb-4">
                    <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان" />
                    <textarea className={input} rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="توضیحات" />
                    <div className="flex flex-wrap gap-1.5">
                        {employees.map((e) => (
                            <button key={e.id} type="button" onClick={() => toggle(e.id)}
                                className={`rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${assigned.includes(e.id)
                                    ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-500"
                                    : "border-gray-200 text-gray-400 dark:border-white/[.08]"}`}>
                                {e.name}
                            </button>
                        ))}
                    </div>
                    {error && <p className="text-[11px] font-bold text-red-500">{error}</p>}
                </div>
                <div className="flex gap-2 px-8 pb-8 pt-2">
                    <button type="button" onClick={save} disabled={saving}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-500 py-2.5 text-[12px] font-bold text-white disabled:opacity-50">
                        {saving && <Loader2 size={13} className="animate-spin" />}ذخیره
                    </button>
                    <button type="button" onClick={onClose} disabled={saving}
                        className="rounded-xl bg-gray-100 px-5 py-2.5 text-[12px] font-bold text-gray-500 dark:bg-white/[.05]">انصراف</button>
                </div>
            </motion.div>
        </motion.div>
    );
}
