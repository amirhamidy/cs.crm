import type { InternalTaskArchiveDetail } from "@/types/internalTask";

export function archiveHistory(task: InternalTaskArchiveDetail) {
    const employees = task.assigned_employees_snapshot ?? [];
    const names = new Map(employees.map(e => [e.user_id, e.full_name || e.username]));
    const creator = task.created_by_full_name || task.created_by_username;
    const finalActor = task.final_action_by_full_name || task.final_action_by_username;
    names.set(task.created_by_id, creator);
    names.set(task.final_action_by_id, finalActor);

    const events = (task.attachments_snapshot ?? []).map(item => ({
        id: `entry-${item.id}`,
        action: item.note?.trim() ? "archive_note" : "archive_file",
        created_at: item.created_at,
        actor: names.get(item.uploaded_by_id) || item.uploaded_by_username,
        note: item.note ?? "",
        attachments: item.file ? [{
            id: item.id,
            file: item.file,
            original_file_name: item.original_file_name || "فایل پیوست",
        }] : [],
    }));

    return [
        { id: "archive", action: "archived", created_at: task.archived_at, note: "", attachments: [] },
        {
            id: "final", action: task.status, actor: finalActor,
            created_at: task.completed_at || task.task_updated_at || task.archived_at,
            note: "", attachments: [],
        },
        ...events,
        {
            id: "creation", action: "request_created", created_at: task.task_created_at,
            actor: creator, note: task.description || "", attachments: [],
            assignees: employees.map(e => e.full_name || e.username).filter(Boolean).join("، "),
            deadline: task.deadline_snapshot?.deadline,
        },
    ];
}
