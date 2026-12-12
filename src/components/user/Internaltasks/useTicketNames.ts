import { useEffect, useMemo, useState } from "react";
import { accountsApi } from "@/lib/api/accounts";
import { useAuthStore } from "@/store/authStore";
import type { EmployeeListItem, InternalTask } from "./types";

type UserRef = { id: number; username: string };

export function useTicketNames(open: boolean, task: InternalTask, employees: EmployeeListItem[]) {
    const { userId, username } = useAuthStore();
    const [users, setUsers] = useState<UserRef[]>([]);

    useEffect(() => {
        if (!open) return;
        let active = true;
        accountsApi.users.all()
            .then((list) => { if (active) setUsers(list); })
            .catch(() => { if (active) setUsers([]); });
        return () => { active = false; };
    }, [open]);

    return useMemo(() => {
        // uploaded_by and assigned_to use account IDs, not employee IDs.
        const byUsername = new Map<string, string>();
        for (const employee of employees) {
            const key = employee.username?.trim().toLowerCase();
            if (key && employee.full_name?.trim()) byUsername.set(key, employee.full_name.trim());
        }
        const displayName = (value?: string | null) => {
            const login = value?.trim() || "";
            return byUsername.get(login.toLowerCase()) || login;
        };
        const names = new Map<number, string>();
        for (const user of users) names.set(Number(user.id), displayName(user.username));
        for (const assignee of task.assigned_to ?? []) {
            const id = Number(assignee.id);
            names.set(id, assignee.full_name?.trim() || displayName(assignee.username) || names.get(id) || "");
        }
        if (userId != null && username) {
            const id = Number(userId);
            names.set(id, byUsername.get(username.trim().toLowerCase()) || names.get(id) || username);
        }
        return {
            users,
            creatorName: displayName(task.created_by) || "نامشخص",
            senderName: (id: number) => names.get(Number(id)) || "کاربر",
        };
    }, [employees, task.assigned_to, task.created_by, users, userId, username]);
}
