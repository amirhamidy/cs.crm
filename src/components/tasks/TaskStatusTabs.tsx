import type { TaskStatus } from "@/types/task";

export type TaskFilter = TaskStatus | "all";
const tabs: [TaskFilter, string][] = [
    ["in_progress", "در حال انجام"], ["completed", "انجام‌شده"],
    ["cancelled", "لغوشده"], ["sold", "به فروش رسیده"], ["all", "همه"],
];

export default function TaskStatusTabs({ value, onChange }: {
    value: TaskFilter;
    onChange: (status: TaskFilter) => void;
}) {
    return (
        <div role="group" aria-label="وضعیت وظیفه" className="flex flex-wrap gap-2">
            {tabs.map(([status, label]) => (
                <button key={status} type="button" aria-pressed={value === status}
                    onClick={() => value !== status && onChange(status)}
                    className={`rounded-xl px-3 py-2 text-xs font-bold ${value === status
                        ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-300"}`}>
                    {label}
                </button>
            ))}
        </div>
    );
}
