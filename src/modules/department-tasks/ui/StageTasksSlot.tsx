"use client";

import { useEffect, useState } from "react";
import { fetchAllTasks, tasksApi } from "@/lib/api";
import { StageTasksSkeleton } from "@/components/ui/skeletons";
import type { Stage } from "@/modules/departments";
import type { Task } from "../api/types";
import TaskCard from "./TaskCard";

const STATUS_FA: Record<string, string> = {
    sold: "فروخته‌شده",
    in_progress: "در حال انجام",
    completed: "تکمیل‌شده",
    cancelled: "لغو‌شده",
    pending: "در انتظار",
};
const PAGE = 20;

const ACTIVE_EXCLUDED = ["completed", "cancelled", "sold"];

const relId = (v: unknown) =>
    v == null ? null : String(typeof v === "object" ? (v as { id?: unknown }).id ?? "" : v);

/** Single shared load (fetchAllTasks has its own 30s cache). */
let snapshot: Task[] = [];
export const stageHasTasks = (stage: Stage) =>
    snapshot.some((t) => relId(t.current_step) === String(stage.id));

function useStageTasks(stage: Stage) {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        let alive = true;
        fetchAllTasks()
            .then((all) => {
                snapshot = all as unknown as Task[];
                if (alive) setTasks(snapshot.filter((t) => relId(t.current_step) === String(stage.id)));
            })
            .catch(() => alive && setTasks([]))
            .finally(() => alive && setLoading(false));
        return () => { alive = false; };
    }, [stage.id]);
    const remove = async (id: number) => {
        await tasksApi.remove(id);
        snapshot = snapshot.filter((t) => Number(t.id) !== id);
        setTasks((prev) => prev.filter((t) => Number(t.id) !== id));
    };
    const update = (task: Task) =>
        setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, ...task } : t)));
    return { tasks, loading, remove, update };
}

export default function StageTasksSlot({ part, stage }: { part: "badge" | "summary" | "body"; stage: Stage }) {
    const { tasks, loading, remove, update } = useStageTasks(stage);
    const [limit, setLimit] = useState(PAGE);
    if (part === "badge") return <span className="shrink-0 rounded-full px-1.5 text-[10px] font-bold">{tasks.length}</span>;
    if (part === "summary") {
        if (loading || tasks.length === 0) return null;
        const by = new Map<string, number>();
        tasks.forEach((t) => by.set(String(t.status ?? "—"), (by.get(String(t.status ?? "—")) ?? 0) + 1));
        return (
            <span className="text-[10px] text-slate-500">
                {[...by].map(([k, n]) => `${STATUS_FA[k] ?? k}: ${n}`).join(" · ")}
            </span>
        );
    }
    if (loading) return <StageTasksSkeleton />;
    return (
        <div className="flex flex-col gap-2 p-2">
            {tasks.slice(0, limit).map((task, i) => (
                <TaskCard key={task.id} task={task as never} index={i} canManageDeadline onDelete={remove} onUpdated={update} />
            ))}
            {tasks.length === 0 && (
                <p className="py-6 text-center text-[11.5px] font-bold text-gray-400">تسکی در این مرحله نیست</p>
            )}
            {tasks.length > limit && (
                <button
                    type="button"
                    onClick={() => setLimit((l) => l + PAGE)}
                    className="h-10 rounded-xl bg-gray-50 text-[11.5px] font-extrabold text-gray-600 hover:bg-gray-100 dark:bg-white/[0.05] dark:text-white/60"
                >
                    نمایش بیشتر ({tasks.length - limit} تسک دیگر)
                </button>
            )}
        </div>
    );
}

export { ACTIVE_EXCLUDED };
