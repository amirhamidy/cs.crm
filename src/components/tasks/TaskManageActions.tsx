"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Clock, Pencil, Trash2 } from "lucide-react";
import { toast } from "@/components/notifications/toast";
import api from "@/lib/axiosInstance";
import { metaApi, tasksApi } from "@/lib/api";
import { usePermissions } from "@/hooks/usePermissions";
import TimeRangeModal from "./TimeRangeModal";
import type { StepDeadline } from "./TaskDeadlineModal";
import type { TaskItem } from "@/types/task";
import type { Department } from "@/types/department";

const EditTaskModal = dynamic(() => import("@/components/customcomponents/tasks/EditTaskModal"), { ssr: false });

interface Props {
    task: TaskItem;
    stepId: number | null;
    deadline: StepDeadline | null;
    onDeadline: (value: StepDeadline) => void;
    onChanged: () => void;
}

const button = "flex h-7 w-7 items-center justify-center rounded-xl transition-colors";

/** دکمه‌های ددلاین / ویرایش / حذف؛ فقط وقتی هم مالکیت و هم سطح دسترسی اجازه بدهد. */
export default function TaskManageActions({ task, stepId, deadline, onDeadline, onChanged }: Props) {
    const { can } = usePermissions();
    const canEdit = Boolean(task.can_manage) && can("tasks", "edit");
    const canDelete = Boolean(task.can_manage) && can("tasks", "delete");

    const [timeOpen, setTimeOpen] = useState(false);
    const [timeError, setTimeError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [departments, setDepartments] = useState<Department[] | null>(null);

    if (!canEdit && !canDelete) return null;

    async function saveDeadline(started_at: string, value: string) {
        setSaving(true);
        setTimeError(null);
        try {
            await api.patch(`/tasks/api/v1/tasks/${task.id}/steps/${stepId}/deadline/patch/`, {
                started_at,
                deadline: value,
            });
            onDeadline({ started_at, deadline: value });
            setTimeOpen(false);
        } catch {
            setTimeError("خطا در ثبت بازه زمانی");
        } finally {
            setSaving(false);
        }
    }

    async function remove() {
        setSaving(true);
        try {
            await tasksApi.remove(task.id);
            onChanged();
        } catch (err) {
            const data = (err as { response?: { data?: unknown } }).response?.data;
            const detail = Array.isArray(data) ? data[0] : (data as { detail?: string } | undefined)?.detail;
            toast.error(typeof detail === "string" ? detail : "خطا در حذف تسک");
        } finally {
            setSaving(false);
            setConfirming(false);
        }
    }

    async function openEdit() {
        try {
            setDepartments(await metaApi.departments());
        } catch {
            toast.error("دریافت دپارتمان‌ها ناموفق بود");
        }
    }

    return (
        <>
            {canEdit && stepId && (
                <button type="button" title="تعیین ددلاین" onClick={() => setTimeOpen(true)} className={`${button} bg-amber-500/10 text-amber-500`}>
                    <Clock size={12} />
                </button>
            )}
            {canEdit && (
                <button type="button" title="ویرایش وظیفه" onClick={openEdit} className={`${button} bg-indigo-500/10 text-indigo-400`}>
                    <Pencil size={12} />
                </button>
            )}
            {canDelete &&
                (confirming ? (
                    <>
                        <button type="button" disabled={saving} onClick={remove} className="rounded-xl bg-red-500 px-2.5 py-1 text-[10.5px] font-bold text-white disabled:opacity-60">
                            تأیید حذف
                        </button>
                        <button type="button" disabled={saving} onClick={() => setConfirming(false)} className="text-[10.5px] font-bold text-gray-400">
                            انصراف
                        </button>
                    </>
                ) : (
                    <button type="button" title="حذف وظیفه" onClick={() => setConfirming(true)} className={`${button} bg-red-500/10 text-red-400`}>
                        <Trash2 size={12} />
                    </button>
                ))}

            <TimeRangeModal
                open={timeOpen}
                taskId={task.id}
                taskDescription={task.description}
                initialStartedAt={deadline?.started_at}
                initialDeadline={deadline?.deadline}
                loading={saving}
                error={timeError}
                onClose={() => setTimeOpen(false)}
                onSubmit={saveDeadline}
            />

            {departments && (
                <EditTaskModal
                    task={task}
                    customers={[]}
                    departments={departments}
                    onClose={() => setDepartments(null)}
                    onSuccess={() => {
                        setDepartments(null);
                        tasksApi.invalidate();
                        onChanged();
                    }}
                />
            )}
        </>
    );
}
