
"use client";

import WorkflowLink from "@/components/order-workflow/WorkflowLink";
import TaskCreationFooter from "@/components/tasks/TaskCreationFooter";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import {
    AlarmClock,
    ArrowLeftCircle,
    ArrowLeftRight,
    ArrowRightCircle,
    Building2,
    CalendarDays,
    CheckCircle2,
    Clock3,
    History,
    Layers3,
    MessageSquareText,
    RotateCcw,
    ShoppingBag,
    StickyNote,
    XCircle,
    FileText,
    Users,
    ChevronUp,
} from "lucide-react";

import axiosInstance from "@/lib/axiosInstance";
import { tasksApi, casesApi } from "@/lib/api";

import TaskCaseDescriptionModal from "./TaskCaseDescriptionModal";
import TaskNotesModal from "./TaskNotesModal";
import TaskActionModal from "./TaskActionModal";
import SoldOrderTaskModal from "./SoldOrderTaskModal";
import TaskLogsModal from "./TaskLogsModal";
import TaskTransferModal from "./TaskTransferModal";
import TaskCommentsModal from "./TaskCommentsModal";
import ActionBtn from "./ActionBtn";

import {
    toJalali,
    toPersianDigits,
    JALALI_MONTHS,
    pad2,
} from "@/lib/jalali";

import type { UserTask, DepartmentAPIItem } from "./types";
import type { TransferTaskResponse } from "@/types/task";

const GRADIENTS = [
    ["#6366f1", "#8b5cf6"],
    ["#3b82f6", "#6366f1"],
    ["#8b5cf6", "#ec4899"],
    ["#06b6d4", "#6366f1"],
    ["#f59e0b", "#ef4444"],
    ["#10b981", "#3b82f6"],
    ["#f472b6", "#ec4899"],
    ["#8b5cf6", "#f59e0b"],
] as [string, string][];

function gradientForId(id: number) {
    return GRADIENTS[Math.abs(Math.trunc(id || 0)) % GRADIENTS.length];
}

function normalizeIds(value: UserTask["assigned_employee"]): number[] {
    if (value == null) return [];

    const list = Array.isArray(value) ? value : [value];

    return list
        .map((item) => Number(typeof item === "object" ? item.id : item))
        .filter(Number.isFinite);
}

interface Props {
    task: UserTask;
    accent?: string;
    isLastStage: boolean;
    onUpdated: (task: UserTask) => void;
    onTransferred?: (task: UserTask) => void;
    employeesMap?: Record<number, string>;
    staffId: number;
    departments?: DepartmentAPIItem[];
}

interface DeadlineResponse {
    started_at: string | null;
    deadline: string | null;
}

interface TaskWithSchedule extends Omit<UserTask, "department"> {
    started_at?: string | null;
    deadline?: string | null;
    due_date?: string | null;
    customer_name?: string | null;
    customer_phone?: string | null;
    department?: number | { id: number } | null;
    department_id?: number | null;
}

type ModalType =
    | "next"
    | "prev"
    | "sold"
    | "cancel"
    | "unsold"
    | "uncancel"
    | "complete";

const modalMeta: Record<ModalType, { title: string; desc: string }> = {
    next: {
        title: "انتقال به مرحله بعد",
        desc: "نظر و ارزیابی مشتری ثبت می‌شود و تسک جلو می‌رود",
    },
    prev: {
        title: "برگشت به مرحله قبل",
        desc: "تسک به مرحله قبل برمی‌گردد",
    },
    sold: {
        title: "ثبت فروش",
        desc: "فروش مشتری ثبت می‌شود",
    },
    cancel: {
        title: "لغو تسک",
        desc: "تسک لغو خواهد شد",
    },
    unsold: {
        title: "لغو فروش",
        desc: "وضعیت فروش بازگردانده می‌شود",
    },
    uncancel: {
        title: "بازگشت از لغو",
        desc: "تسک دوباره فعال می‌شود",
    },
    complete: {
        title: "تکمیل تسک",
        desc: "قبل از تکمیل، امتیاز و نظر شما درباره مشتری ثبت می‌شود",
    },
};

function formatFaDate(value?: string) {
    return value
        ? new Date(value).toLocaleDateString("fa-IR", {
            year: "numeric",
            month: "long",
            day: "numeric",
        })
        : "نامشخص";
}

function formatJalali(value?: string | null) {
    if (!value) return null;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return null;

    const [jy, jm, jd] = toJalali(
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate()
    ) as [number, number, number];

    return {
        full: `${toPersianDigits(jd)} ${JALALI_MONTHS[jm - 1]} ${toPersianDigits(jy)}`,
        short: `${toPersianDigits(jd)} ${JALALI_MONTHS[jm - 1]}`,
        time: `${toPersianDigits(pad2(date.getHours()))}:${toPersianDigits(
            pad2(date.getMinutes())
        )}`,
    };
}

function deadlineState(deadline?: string | null) {
    if (!deadline) {
        return {
            label: "بدون مهلت",
            color: "text-gray-400",
            bg: "bg-gray-100",
            icon: Clock3,
        };
    }

    const diff = new Date(deadline).getTime() - Date.now();

    if (diff < 0) {
        return {
            label: "منقضی شده",
            color: "text-red-500",
            bg: "bg-red-50",
            icon: AlarmClock,
        };
    }

    if (diff <= 86400000) {
        return {
            label: "فوری",
            color: "text-amber-500",
            bg: "bg-amber-50",
            icon: AlarmClock,
        };
    }

    return {
        label: "در زمانبندی",
        color: "text-emerald-500",
        bg: "bg-emerald-50",
        icon: Clock3,
    };
}

function parseError(error: unknown) {
    const data = (
        error as { response?: { data?: unknown } } | null
    )?.response?.data;

    if (!data) return "خطا در ثبت تغییرات";
    if (typeof data === "string") return data;

    if (typeof data !== "object") return "خطا در ثبت تغییرات";

    const first = Object.values(data as Record<string, unknown>)[0];

    return Array.isArray(first)
        ? String(first[0])
        : String(first ?? "خطا در ثبت تغییرات");
}

export default function UserTaskCard({
    task,
    accent = "#6366f1",
    isLastStage,
    onUpdated,
    onTransferred,
    employeesMap = {},
    staffId,
    departments = [],
}: Props) {
    const ext = task as unknown as TaskWithSchedule;
    const hasCase = Boolean(ext.case);
    const customerName = ext.customer_name;

    const departmentId = Number(
        typeof ext.department === "object"
            ? ext.department?.id
            : ext.department ?? ext.department_id
    );

    const assigneeIds = useMemo(
        () => normalizeIds(task.assigned_employee),
        [task.assigned_employee]
    );

    const isManagementDepartment = useMemo(
        () =>
            departments.find((department) => department.id === task.department)
                ?.is_management === true,
        [departments, task.department]
    );

    const [isExpanded, setIsExpanded] = useState(false);
    const [celebrationId, setCelebrationId] = useState(0);
    const [openModal, setOpenModal] = useState<ModalType | null>(null);
    const [logsOpen, setLogsOpen] = useState(false);
    const [transferOpen, setTransferOpen] = useState(false);
    const [notesOpen, setNotesOpen] = useState(false);
    const [commentsOpen, setCommentsOpen] = useState(false);
    const [caseDescOpen, setCaseDescOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [blockMsg, setBlockMsg] = useState<string | null>(null);

    const [schedule, setSchedule] = useState<DeadlineResponse>({
        started_at: ext.started_at ?? null,
        deadline: ext.deadline ?? ext.due_date ?? null,
    });

    const status = task.status;
    const isActive = status === "in_progress";
    const isSold = status === "sold";
    const isCancelled = status === "cancelled";
    const isCompleted = (status as string) === "completed";

    const canTransfer =
        isActive &&
        !task.order_workflow_id &&
        staffId > 0 &&
        assigneeIds.includes(Number(staffId));

    const deadline = formatJalali(schedule.deadline);
    const started = formatJalali(schedule.started_at);
    const dState = deadlineState(schedule.deadline);
    const DeadlineIcon = dState.icon;

    const statusLabel = isSold
        ? "فروش رفته"
        : isCancelled
            ? "لغو شده"
            : isCompleted
                ? "انجام شده"
                : "در حال انجام";

    function celebrate() {
        setCelebrationId((current) => current + 1);
    }

    useEffect(() => {
        tasksApi
            .stepDeadline<DeadlineResponse>(task.id, task.current_step)
            .then((response) => setSchedule(response))
            .catch(() => undefined);
    }, [task.id, task.current_step]);

    async function syncCustomer() {
        try {
            if (!ext.case) return;

            const data = (await casesApi.get(Number(ext.case))) as {
                customer?: number;
            };

            if (data.customer) {
                await axiosInstance.patch(
                    `/customers/api/v1/customers/${data.customer}/update/`,
                    { status: 2 }
                );
            }
        } catch {
            setBlockMsg("مشتری آپدیت نشد، بعداً دستی چک کن");
        }
    }

    async function action(
        direction: ModalType,
        data: {
            note: string;
            files: File[];
            score: number;
            score_reason: string;
            next_assigned_employee: number[];
            next_range: { started_at: string; deadline: string } | null;
        }
    ) {
        setSubmitting(true);
        setBlockMsg(null);

        try {
            const form = new FormData();

            if (data.note.trim()) {
                form.append("note", data.note.trim());
            }

            data.files.forEach((file) => form.append("files", file));

            if (direction === "next" && !isLastStage) {
                data.next_assigned_employee.forEach((id) => {
                    form.append("next_assigned_employee", String(id));
                });

                if (data.next_range) {
                    form.append("next_started_at", data.next_range.started_at);
                    form.append("next_deadline", data.next_range.deadline);
                }
            }

            if (
                hasCase &&
                ["next", "prev", "cancel", "sold", "complete"].includes(direction)
            ) {
                form.append("score", String(data.score));
                form.append("score_reason", data.score_reason);
            }

            let response;

            if (direction === "next") {
                response = await axiosInstance.post(
                    `/tasks/api/v1/tasks/${task.id}/advance/`,
                    form,
                    {
                        headers: {
                            "Content-Type": "multipart/form-data",
                        },
                    }
                );
            } else if (direction === "prev") {
                response = await axiosInstance.post(
                    `/tasks/api/v1/tasks/${task.id}/revert/`,
                    form,
                    {
                        headers: {
                            "Content-Type": "multipart/form-data",
                        },
                    }
                );
            } else if (direction === "cancel") {
                response = await axiosInstance.post(
                    `/tasks/api/v1/tasks/${task.id}/cancel/`,
                    form,
                    {
                        headers: {
                            "Content-Type": "multipart/form-data",
                        },
                    }
                );
            } else if (direction === "complete") {
                response = await axiosInstance.post(
                    `/tasks/api/v1/tasks/${task.id}/complete/`,
                    form,
                    {
                        headers: {
                            "Content-Type": "multipart/form-data",
                        },
                    }
                );
            } else if (direction === "sold") {
                response = await axiosInstance.post(
                    `/tasks/api/v1/tasks/${task.id}/mark-as-sold/`,
                    form,
                    {
                        headers: {
                            "Content-Type": "multipart/form-data",
                        },
                    }
                );

                await syncCustomer();
            } else {
                const { data: result } = await axiosInstance.put(
                    `/tasks/api/v1/tasks/${task.id}/update/`,
                    {
                        title: task.title,
                        description: task.description,
                        status: "in_progress",
                        assigned_employee: task.assigned_employee,
                    }
                );

                response = { data: result };
            }

            onUpdated({
                ...task,
                ...(response.data ?? {}),
            });

            celebrate();
            setOpenModal(null);
        } catch (error) {
            setBlockMsg(parseError(error));
        } finally {
            setSubmitting(false);
        }
    }

    function handleTransferred(response: TransferTaskResponse) {
        const {
            name_department,
            name_step_current,
            ...rest
        } = response;

        const merged = {
            ...task,
            ...rest,
            department_name:
                response.department_name ??
                name_department ??
                task.department_name,
            current_step_name:
                name_step_current ??
                response.current_step_name ??
                task.current_step_name,
            attachments: response.attachments ?? task.attachments,
        } as unknown as UserTask;

        (onTransferred ?? onUpdated)(merged);
        celebrate();
    }

    async function submitSale(data: {
        task_id: number;
        warehouse_id: number;
        staff_id: number;
        items: Array<{ product_id: number; quantity: number }>;
        note: string;
        file?: File;
        started_at?: string;
        deadline?: string;
        score: number;
        score_reason: string;
    }) {
        setSubmitting(true);
        setBlockMsg(null);

        try {
            const form = new FormData();

            form.append("task_id", String(data.task_id));
            form.append("warehouse_id", String(data.warehouse_id));
            form.append("staff_id", String(data.staff_id));
            form.append("items", JSON.stringify(data.items));

            if (data.note) form.append("note", data.note);
            if (data.file) form.append("file", data.file);
            if (data.started_at) form.append("started_at", data.started_at);
            if (data.deadline) form.append("deadline", data.deadline);

            await axiosInstance.post(
                "/warehouse/api/v1/order_task/create/",
                form,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                }
            );

            const soldForm = new FormData();

            if (data.note.trim()) {
                soldForm.append("note", data.note.trim());
            }

            if (data.file) soldForm.append("files", data.file);

            soldForm.append("score", String(data.score));
            soldForm.append("score_reason", data.score_reason);

            const response = await axiosInstance.post(
                `/tasks/api/v1/tasks/${task.id}/mark-as-sold/`,
                soldForm,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                }
            );

            await syncCustomer();

            onUpdated({
                ...task,
                ...(response.data ?? {}),
                status: "sold",
            });

            celebrate();
            setOpenModal(null);
        } catch (error) {
            setBlockMsg(parseError(error));
            throw error;
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <>
            <m.div
                layout
                className="group relative flex flex-col overflow-hidden rounded-[1.6rem] border bg-white p-3.5 shadow-[0_6px_22px_rgba(15,23,42,.03)] dark:bg-[#111a2d]"
                style={{ borderColor: `${accent}28` }}
            >
                <div
                    className="absolute inset-y-0 right-0 w-1"
                    style={{
                        background: `linear-gradient(180deg,${accent},${accent}45)`,
                    }}
                />

                <AnimatePresence mode="wait" initial={false}>
                    {isExpanded ? (
                        <m.div
                            key="expanded"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.18 }}
                        >
                            <div className="mb-2.5 flex items-center justify-between gap-2">
                                <div className="flex flex-wrap gap-1.5">
                                    <span
                                        className={`flex items-center gap-1 rounded-full px-2 py-1 text-[9.5px] font-extrabold ${dState.bg} ${dState.color}`}
                                    >
                                        <DeadlineIcon size={9} />
                                        {dState.label}
                                    </span>

                                    <span
                                        className={`rounded-full px-2 py-1 text-[9.5px] font-extrabold ${isSold
                                                ? "bg-amber-500/10 text-amber-500"
                                                : isCancelled
                                                    ? "bg-red-500/10 text-red-500"
                                                    : isCompleted
                                                        ? "bg-emerald-500/10 text-emerald-500"
                                                        : "bg-indigo-500/10 text-indigo-500"
                                            }`}
                                    >
                                        {statusLabel}
                                    </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setIsExpanded(false)}
                                        className="flex h-7 items-center gap-1 rounded-xl bg-indigo-500/10 px-2 text-[9.5px] font-extrabold text-indigo-500"
                                    >
                                        <ChevronUp size={12} />
                                        جمع کردن
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setLogsOpen(true)}
                                        className="flex h-7 items-center gap-1 rounded-xl bg-gray-100 px-2 text-[9.5px] font-extrabold text-gray-400 dark:bg-white/[.05]"
                                    >
                                        <History size={11} />
                                        تاریخچه
                                        {typeof task.comments_count === "number" &&
                                            task.comments_count > 0 && (
                                                <span className="rounded-full bg-indigo-500/15 px-1.5 py-0.5 text-[8px]">
                                                    {task.comments_count}
                                                </span>
                                            )}
                                    </button>
                                </div>
                            </div>

                            <h3 className="line-clamp-2 text-[13.5px] font-extrabold leading-snug text-gray-900 dark:text-white">
                                {task.title}
                            </h3>

                            <div className="mt-2.5 flex flex-col gap-1.5 rounded-2xl bg-gray-50 px-3 py-2 dark:bg-white/[.035]">
                                {customerName && (
                                    <InfoRow
                                        label="مشتری"
                                        value={customerName}
                                        icon={Layers3}
                                    />
                                )}

                                {task.department_name && (
                                    <InfoRow
                                        label="دپارتمان"
                                        value={task.department_name}
                                        icon={Building2}
                                    />
                                )}

                                <InfoRow
                                    label="تاریخ ثبت"
                                    value={formatFaDate(task.created_at)}
                                    icon={CalendarDays}
                                />
                            </div>

                            {assigneeIds.length > 0 && (
                                <div className="mt-2.5 rounded-2xl bg-indigo-500/[.035] p-2.5">
                                    <div className="mb-1.5 flex items-center gap-1.5 text-[9.5px] font-extrabold text-gray-400">
                                        <Users size={11} className="text-indigo-400" />
                                        همکاران این تسک
                                    </div>

                                    <div className="flex flex-wrap gap-1.5">
                                        {assigneeIds.map((id) => {
                                            const name =
                                                employeesMap[id] ??
                                                `کارمند ${toPersianDigits(id)}`;

                                            const gradient = gradientForId(id);

                                            return (
                                                <div
                                                    key={id}
                                                    className="flex items-center gap-1.5 rounded-full border border-black/[.04] bg-white px-2 py-1 dark:border-white/[.06] dark:bg-white/[.05]"
                                                >
                                                    <span
                                                        className="flex h-5 w-5 items-center justify-center rounded-full text-[8px] font-extrabold text-white"
                                                        style={{
                                                            background: `linear-gradient(135deg,${gradient[0]},${gradient[1]})`,
                                                        }}
                                                    >
                                                        {name.trim().charAt(0)}
                                                    </span>

                                                    <span className="text-[9.5px] font-bold text-gray-600 dark:text-gray-300">
                                                        {name}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            <div className="mt-2.5">
                                {deadline ? (
                                    <div className="flex items-center justify-between rounded-2xl bg-gray-50 px-3 py-2 dark:bg-white/[.035]">
                                        <div className="flex items-center gap-2 text-gray-500">
                                            <CalendarDays size={12} />

                                            <div>
                                                <p className="text-[9px]">مهلت انجام</p>
                                                <p
                                                    className={`text-[10.5px] font-extrabold ${dState.color}`}
                                                >
                                                    {deadline.full} · {deadline.time}
                                                </p>
                                            </div>
                                        </div>

                                        {started && (
                                            <div className="border-r border-gray-200 pr-2 text-left dark:border-white/[.08]">
                                                <p className="text-[8.5px] text-gray-400">
                                                    شروع
                                                </p>
                                                <p className="text-[9.5px] font-bold text-gray-500">
                                                    {started.short}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
                                        <CalendarDays size={11} />
                                        ایجاد: {formatFaDate(task.created_at)}
                                    </div>
                                )}
                            </div>

                            {task.description?.trim() && (
                                <div className="mt-3 flex items-center justify-start gap-2 text-[11px]">
                                    <div className="flex items-center gap-1 font-bold text-gray-500">
                                        <MessageSquareText size={12} />
                                        <span>توضیحات:</span>
                                    </div>
                                    <p className="whitespace-pre-wrap break-words">
                                        {task.description}
                                    </p>
                                </div>
                            )}

                            {blockMsg && (
                                <div className="mt-2 rounded-xl bg-red-500/10 px-3 py-2 text-center text-[10px] font-bold text-red-500">
                                    {blockMsg}
                                </div>
                            )}

                            {hasCase && (
                                <div className="mt-2.5 flex gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setCaseDescOpen(true)}
                                        className="flex h-8 flex-1 items-center justify-center gap-1 rounded-xl bg-gray-100 text-[9.5px] font-extrabold text-gray-500 dark:bg-white/[.05]"
                                    >
                                        <FileText size={11} />
                                        پرونده
                                    </button>
                                </div>
                            )}

                            <div className="mt-2.5 border-t border-gray-100 pt-2.5 dark:border-white/[.06]">
                                {task.order_workflow_id ? (
                                    <div className="space-y-2">
                                        <WorkflowLink
                                            id={task.order_workflow_id}
                                            stage={task.order_workflow_stage_display}
                                        />
                                        <button
                                            type="button"
                                            className="block text-xs underline"
                                            onClick={() => setCommentsOpen(true)}
                                        >
                                            ثبت یادداشت
                                        </button>
                                    </div>
                                ) : isCancelled ? (
                                    <ActionBtn
                                        rippleKey={`uncancel-${task.id}`}
                                        active={false}
                                        onClick={() => setOpenModal("uncancel")}
                                        color="red"
                                        icon={<RotateCcw size={13} />}
                                        label="بازگشت از لغو"
                                        full
                                    />
                                ) : isSold ? (
                                    <ActionBtn
                                        rippleKey={`unsold-${task.id}`}
                                        active={false}
                                        onClick={() => setOpenModal("unsold")}
                                        color="amber"
                                        icon={<RotateCcw size={13} />}
                                        label="لغو فروش"
                                        full
                                    />
                                ) : isCompleted ? (
                                    <div className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/10 py-2.5 text-[10.5px] font-extrabold text-emerald-500">
                                        <CheckCircle2 size={13} />
                                        این تسک انجام شده است
                                    </div>
                                ) : isActive ? (
                                    <div className="flex flex-col gap-1.5">
                                        <div className="grid grid-cols-2 gap-1.5">
                                            <ActionBtn
                                                rippleKey={`next-${task.id}`}
                                                active={false}
                                                onClick={() => setOpenModal("next")}
                                                color="accent"
                                                accentColor={accent}
                                                icon={<ArrowLeftCircle size={13} />}
                                                label={
                                                    isLastStage
                                                        ? hasCase
                                                            ? "ثبت نظر و تکمیل"
                                                            : "تکمیل تسک"
                                                        : "مرحله بعد"
                                                }
                                                full
                                            />

                                            <ActionBtn
                                                rippleKey={`prev-${task.id}`}
                                                active={false}
                                                onClick={() => setOpenModal("prev")}
                                                color="pink"
                                                icon={<ArrowRightCircle size={13} />}
                                                label="مرحله قبل"
                                                full
                                            />
                                        </div>

                                        <div
                                            className={`grid gap-1.5 ${!isManagementDepartment
                                                    ? "grid-cols-2"
                                                    : "grid-cols-1"
                                                }`}
                                        >
                                            <ActionBtn
                                                rippleKey={`complete-${task.id}`}
                                                active={false}
                                                onClick={() => setOpenModal("complete")}
                                                color="accent"
                                                accentColor="#10b981"
                                                icon={<CheckCircle2 size={13} />}
                                                label="انجام شد"
                                                full
                                            />

                                            {!isManagementDepartment && (
                                                <ActionBtn
                                                    rippleKey={`cancel-${task.id}`}
                                                    active={false}
                                                    onClick={() => setOpenModal("cancel")}
                                                    color="red"
                                                    icon={<XCircle size={13} />}
                                                    label="لغو تسک"
                                                    full
                                                />
                                            )}
                                        </div>

                                        <div
                                            className={`grid gap-1.5 ${hasCase ? "grid-cols-2" : "grid-cols-1"
                                                }`}
                                        >
                                            <ActionBtn
                                                rippleKey={`comment-${task.id}`}
                                                active={false}
                                                onClick={() => setCommentsOpen(true)}
                                                color="accent"
                                                accentColor="#f59e0b"
                                                icon={<StickyNote size={13} />}
                                                label={
                                                    typeof task.comments_count === "number" &&
                                                        task.comments_count > 0
                                                        ? `ثبت یادداشت (${task.comments_count})`
                                                        : "ثبت یادداشت"
                                                }
                                                full
                                            />

                                            {hasCase && (
                                                <ActionBtn
                                                    rippleKey={`sold-${task.id}`}
                                                    active={false}
                                                    onClick={() => setOpenModal("sold")}
                                                    color="amber"
                                                    icon={<ShoppingBag size={13} />}
                                                    label="فروش"
                                                    full
                                                />
                                            )}
                                        </div>

                                        {canTransfer && (
                                            <ActionBtn
                                                rippleKey={`transfer-${task.id}`}
                                                active={false}
                                                onClick={() => setTransferOpen(true)}
                                                color="accent"
                                                accentColor="#6366f1"
                                                icon={<ArrowLeftRight size={13} />}
                                                label="انتقال به دپارتمان دیگر"
                                                full
                                            />
                                        )}
                                    </div>
                                ) : null}
                            </div>

                            <TaskCreationFooter task={task} />
                        </m.div>
                    ) : (
                        <m.div
                            key="collapsed"
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 8 }}
                            transition={{ duration: 0.18 }}
                            className="flex flex-col gap-3 py-1"
                        >
                            <div className="flex items-center gap-2">
                                <div className="min-w-0 flex-1">
                                    <h3 className="line-clamp-2 text-[12.5px] font-extrabold leading-6 text-gray-900 dark:text-white">
                                        {task.title}
                                    </h3>

                                    <p className="mt-0.5 truncate text-[10px] font-semibold text-gray-400">
                                        {task.department_name ||
                                            task.current_step_name ||
                                            `وظیفه ${toPersianDigits(task.id)}`}
                                    </p>
                                </div>

                                <span
                                    className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-extrabold ${isSold
                                            ? "bg-amber-500/10 text-amber-500"
                                            : isCancelled
                                                ? "bg-red-500/10 text-red-500"
                                                : isCompleted
                                                    ? "bg-emerald-500/10 text-emerald-500"
                                                    : "bg-indigo-500/10 text-indigo-500"
                                        }`}
                                >
                                    {statusLabel}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() => setIsExpanded(true)}
                                className="flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-indigo-500/[.08] text-[10.5px] font-extrabold text-indigo-500 transition-colors hover:bg-indigo-500/[.14]"
                            >
                                <Layers3 size={13} />
                                انجام عملیات
                            </button>
                        </m.div>
                    )}
                </AnimatePresence>

                <AnimatePresence>
                    {celebrationId > 0 && (
                        <m.div
                            key={celebrationId}
                            initial={{ opacity: 0, scale: 0.85 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={{ duration: 0.25 }}
                            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px]"
                        >
                            <m.div
                                initial={{ rotate: -8, scale: 0.8 }}
                                animate={{
                                    rotate: [0, -10, 10, -8, 8, 0],
                                    scale: [1, 1.1, 1],
                                }}
                                transition={{ duration: 1.15 }}
                                onAnimationComplete={() => setCelebrationId(0)}
                                className="rounded-3xl border border-white/15 bg-white/95 px-6 py-5 text-center shadow-2xl dark:bg-[#172238]"
                            >
                                <div className="text-5xl">🐱👏</div>
                                <p className="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">
                                    آفرین! عملیات با موفقیت انجام شد
                                </p>
                            </m.div>
                        </m.div>
                    )}
                </AnimatePresence>
            </m.div>

            {(Object.keys(modalMeta) as ModalType[])
                .filter((direction) => direction !== "sold")
                .map((direction) => {
                    const meta = modalMeta[direction];

                    const finalTitle =
                        direction === "next" && isLastStage
                            ? "تکمیل تسک"
                            : meta.title;

                    const finalDescription =
                        direction === "next" && isLastStage
                            ? hasCase
                                ? "قبل از تکمیل، امتیاز و نظر شما درباره مشتری ثبت می‌شود"
                                : "تسک به‌عنوان انجام‌شده ثبت می‌شود"
                            : !hasCase && direction === "next"
                                ? "تسک به مرحله بعد منتقل می‌شود"
                                : !hasCase && direction === "complete"
                                    ? "تسک به‌عنوان انجام‌شده ثبت می‌شود"
                                    : meta.desc;

                    return (
                        <TaskActionModal
                            key={direction}
                            isOpen={openModal === direction}
                            onClose={() => setOpenModal(null)}
                            direction={direction}
                            title={finalTitle}
                            taskId={task.id}
                            taskDescription={task.description}
                            description={finalDescription}
                            departmentId={
                                Number.isFinite(departmentId) && departmentId > 0
                                    ? departmentId
                                    : undefined
                            }
                            onSubmit={(data) => action(direction, data)}
                            submitting={submitting}
                            hideReview={!hasCase}
                        />
                    );
                })}

            {hasCase && (
                <SoldOrderTaskModal
                    isOpen={openModal === "sold"}
                    onClose={() => setOpenModal(null)}
                    taskId={task.id}
                    onSubmit={submitSale}
                    staffId={staffId}
                    submitting={submitting}
                />
            )}

            {canTransfer && (
                <TaskTransferModal
                    isOpen={transferOpen}
                    onClose={() => setTransferOpen(false)}
                    taskId={task.id}
                    taskTitle={task.title}
                    taskDescription={task.description}
                    currentDepartmentId={
                        Number.isFinite(departmentId) && departmentId > 0
                            ? departmentId
                            : undefined
                    }
                    currentDepartmentName={task.department_name}
                    onTransferred={handleTransferred}
                />
            )}

            <TaskLogsModal
                isOpen={logsOpen}
                onClose={() => setLogsOpen(false)}
                taskId={task.id}
                taskTitle={task.title}
                taskDescription={task.description}
                attachments={
                    (task as unknown as { attachments?: unknown[] }).attachments
                }
            />

            <TaskNotesModal
                isOpen={notesOpen}
                onClose={() => setNotesOpen(false)}
                taskId={task.id}
                taskTitle={task.title}
                taskDescription={task.description}
                attachments={
                    (task as unknown as { attachments?: unknown[] }).attachments
                }
            />

            <TaskCommentsModal
                isOpen={commentsOpen}
                onClose={() => setCommentsOpen(false)}
                taskId={task.id}
                taskTitle={task.title}
                departmentName={task.department_name}
                stepName={task.current_step_name}
            />

            {hasCase && (
                <TaskCaseDescriptionModal
                    isOpen={caseDescOpen}
                    onClose={() => setCaseDescOpen(false)}
                    caseId={ext.case}
                    taskId={task.id}
                    taskDescription={task.description}
                    taskTitle={task.title}
                />
            )}
        </>
    );
}

function InfoRow({
    label,
    value,
    icon: Icon,
}: {
    label: string;
    value: React.ReactNode;
    icon?: React.ComponentType<{ size?: number; className?: string }>;
}) {
    return (
        <div className="flex items-center gap-1.5 text-[10px]">
            {Icon && <Icon size={11} className="text-gray-400" />}
            <span className="font-semibold text-gray-400">{label}:</span>
            <span className="truncate font-bold text-gray-700 dark:text-white/80">
                {value}
            </span>
        </div>
    );
}
