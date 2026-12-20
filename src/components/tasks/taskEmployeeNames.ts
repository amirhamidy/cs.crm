import type { Employee } from "@/types/employee";
import type { Task } from "@/types/task";

export function taskEmployeeNames(task: Task, ids: number[], employees?: Employee[]): string[] {
    const supplied = task.assigned_employee_names?.length
        ? task.assigned_employee_names
        : task.assigned_employee_name ? [task.assigned_employee_name] : [];
    if (!ids.length) return supplied;

    return ids.map((id, index) => {
        const employee = employees?.find(item => Number(item.id) === id);
        return employee?.full_name?.trim() || employee?.name?.trim() || supplied[index]?.trim()
            || employee?.username || `کارمند ${id}`;
    });
}
