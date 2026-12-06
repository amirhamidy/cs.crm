"use client";

import { useState } from "react";
import { History } from "lucide-react";
import TaskLogsModal from "@/components/user/tasks/TaskLogsModal";

export default function TaskHistoryButton({ taskId, taskTitle }: { taskId: number; taskTitle: string }) {
    const [open, setOpen] = useState(false);
    return <>
        <button type="button" title="تاریخچه و کامنت‌ها" aria-label="تاریخچه و کامنت‌ها" aria-haspopup="dialog"
            onClick={() => setOpen(true)} className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
            <History size={15} />
        </button>
        {open && <TaskLogsModal isOpen onClose={() => setOpen(false)} taskId={taskId} taskTitle={taskTitle} />}
    </>;
}
