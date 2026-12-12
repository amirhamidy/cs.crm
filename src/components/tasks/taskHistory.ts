import { tasksApi } from "@/lib/api/tasks";

interface TaskSnapshot {
    status: string;
    current_step: number;
    current_step_name: string;
    completed_at: string | null;
}

interface HistoryLog {
    id: number;
    step: number;
    step_name: string;
    employee: number[];
    action: string;
    note: string;
    created_at: string;
    attachments: {
        id: number;
        file: string;
        original_file_name: string;
        uploaded_by: number;
        uploaded_by_username: string;
        created_at: string;
    }[];
}

export function historyStepLabel(action?: string) {
    if (action === "transferred") return "مرحله‌ی دپارتمان قبلی:";
    if (action === "advanced" || action === "reverted") return "از مرحله:";
    return "مرحله:";
}

export async function loadTaskHistory(taskId: number): Promise<HistoryLog[]> {
    const [logs, task] = await Promise.all([
        tasksApi.logs<HistoryLog[]>(taskId),
        tasksApi.get<TaskSnapshot>(taskId).catch(() => null),
    ]);
    // Step logs refer to the source step. IDs and step names do not encode direction.
    const rows = logs.map((log) => {
        const action = log.action?.trim().toLowerCase();
        if (action === "advance") return { ...log, action: "advanced" };
        if (action === "revert") return { ...log, action: "reverted" };
        if (action === "complete") return { ...log, action: "completed" };
        return { ...log, action };
    }).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id - a.id);

    if (task?.status !== "completed" || !task.completed_at) return rows;
    const latest = rows[0];
    if (latest?.action === "completed") return rows;

    // Both direct completion and advancing past the last step write 'advanced'
    // without changing current_step. Order workflows can finish without a step log.
    const finishedAt = Date.parse(task.completed_at);
    if (latest && Date.parse(latest.created_at) > finishedAt) return rows;
    if (latest?.action === "advanced" && latest.step === task.current_step &&
        !latest.note?.split("\n", 1)[0].includes(" ← ") && !latest.note?.startsWith("ورود به فرایند سفارش:")) {
        rows[0] = { ...latest, action: "completed" };
    } else {
        rows.unshift({
            id: 0, action: "completed", created_at: task.completed_at,
            step: task.current_step, step_name: task.current_step_name,
            note: "", employee: [], attachments: [],
        });
    }
    return rows;
}
