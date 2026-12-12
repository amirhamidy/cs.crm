"use client";

import UserTaskCard from "./UserTaskCard";
import type { UserTask, DepartmentAPIItem } from "./types";

interface Props {
    tasks: UserTask[];
    accent: string;
    isLastStage: boolean;
    onUpdated: (task: UserTask) => void;
    onTransferred?: (task: UserTask) => void;
    employeesMap: Record<number, string>;
    staffId: number;
    departments: DepartmentAPIItem[];
}

export default function StageTaskList({ tasks, ...cardProps }: Props) {
    return (
        <div className="scrollbar-thin max-h-[420px] space-y-2 overflow-y-auto overscroll-contain p-2">
            {tasks.map((task) => (
                <UserTaskCard key={task.id} task={task} {...cardProps} />
            ))}
        </div>
    );
}
