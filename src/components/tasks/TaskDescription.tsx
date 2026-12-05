"use client";

import { useEffect, useState } from "react";
import { tasksApi } from "@/lib/api/tasks";

// A list row may omit the field; an explicitly empty detail is authoritative.
export function useTaskDescription(taskId?: number, known?: string | null) {
    const [result, setResult] = useState<{ id: number; text?: string } | null>(null);
    useEffect(() => {
        if (taskId == null || known !== undefined) return;
        let active = true;
        tasksApi.get<{ description?: string | null }>(taskId).then(detail => {
            if (active) setResult({ id: taskId, text: detail.description ?? "" });
        }).catch(() => { if (active) setResult({ id: taskId }); });
        return () => { active = false; };
    }, [taskId, known]);
    return known !== undefined ? known ?? "" : result && result.id === taskId ? result.text : undefined;
}

export default function TaskDescription({ taskId, text }: { taskId?: number; text?: string | null }) {
    const description = useTaskDescription(taskId, text);
    if (taskId == null && text == null) return null;
    return <p dir="rtl" className="mt-1 max-h-24 overflow-y-auto whitespace-pre-wrap break-words text-[11px] leading-5 text-gray-500 dark:text-gray-400"><strong>توضیحات: </strong>{description?.trim() || (description === undefined ? "در دسترس نیست" : "ثبت نشده است")}</p>;
}
