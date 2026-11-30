"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { BusyContent } from "@/components/ui/Button";
import { AnimatePresence, m } from "framer-motion";
import { AlarmClock, CalendarDays, CheckCircle2, Clock3, FileText, MessageSquareText, Pencil, Trash2, User, UsersRound } from "lucide-react";
import axiosInstance from "@/lib/axiosInstance";
import { tasksApi } from "@/lib/api";
import { JALALI_MONTHS, pad2, toJalali, toPersianDigits } from "@/lib/jalali";
import type { Task, TaskRelationId } from "@/modules/department-tasks/api/types";
import TaskAssignees from "./TaskAssignees";
import TimeRangeModal from "@/components/tasks/TimeRangeModal";
import AdminTaskNotesModal from "@/components/tasks/AdminTaskNotesModal";

type TaskAssigneeValue =
    | number
    | string
    | { id: number | string }
    | Array<number | string | { id: number | string }>
    | null;

type TaskWithStep = Omit<Task, "current_step" | "assigned_employee" | "case"> & {
    id: TaskRelationId;
    current_step?: any;
    current_step_name?: string | null;
    department_name?: string | null;
    assigned_employee?: any;
    case?: any;
    case_name?: string | null;
    attachments?: unknown[];
    files?: unknown[];
    started_at?: string | null;
    deadline?: string | null;
    due_date?: string | null;
};

interface TaskCardProps {
    task: TaskWithStep;
    accent?: string;
    index?: number;
    deleting?: boolean;
    canManageDeadline?: boolean;
    onEdit?: (task: Task) => void;
    onDelete?: (id: number) => Promise<void> | void;
    onUpdated?: (task: Task) => void;
    onReorder?: (dragIndex: number, hoverIndex: number) => void;
}

interface DeadlineResponse {
    started_at: string | null;
    deadline: string | null;
}

interface CaseResponse {
    id: number;
    customer: number;
    title: string;
}

const customerCache = new Map<string | number, CustomerResponse>();

interface CustomerResponse {
    id: number;
    full_name: string;
    phone_number?: string;
    company_name?: string;
    job_title?: string;
}

const STATUS_MAP: Record<
    string,
    { label: string; light: string; dark: string }
> = {
    sold: {
        label: "فروش",
        light: "bg-emerald-50 text-emerald-700 border-emerald-200",
        dark: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
    },
    in_progress: {
        label: "در حال انجام",
        light: "bg-amber-50 text-amber-700 border-amber-200",
        dark: "bg-amber-500/10 text-amber-300 border-amber-500/20",
    },
    completed: {
        label: "انجام شده",
        light: "bg-sky-50 text-sky-700 border-sky-200",
        dark: "bg-sky-500/10 text-sky-300 border-sky-500/20",
    },
    cancelled: {
        label: "لغو شده",
        light: "bg-rose-50 text-rose-700 border-rose-200",
        dark: "bg-rose-500/10 text-rose-300 border-rose-500/20",
    },
};

const getStatusBadge = (status: unknown) => {
    const key = typeof status === "string" ? status.toLowerCase() : "";
    return (
        STATUS_MAP[key] ?? {
            label: key || "نامشخص",
            light: "bg-gray-100 text-gray-500 border-gray-200",
            dark: "bg-white/[0.06] text-white/45 border-white/[0.08]",
        }
    );
};

const getRelationId = (value: any): number | null => {
    if (value === null || value === undefined) return null;
    if (typeof value === "object" && "id" in value) {
        const n = Number(value.id);
        return Number.isFinite(n) ? n : null;
    }
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
};

const getText = (value: unknown): string => {
    if (typeof value === "string") return value;
    if (typeof value === "number") return String(value);
    return "";
};

const getNullableText = (value: unknown): string | null => {
    const text = getText(value).trim();
    return text || null;
};

const getAssigneeIds = (value: TaskAssigneeValue | undefined): number[] => {
    if (!value) return [];
    const values = Array.isArray(value) ? value : [value];
    return values
        .map((v) => getRelationId(v as any))
        .filter((id): id is number => id !== null);
};

const formatJalali = (value?: string | null) => {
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
        time: `${toPersianDigits(pad2(date.getHours()))}:${toPersianDigits(pad2(date.getMinutes()))}`,
    };
};

const getDeadlineState = (deadline?: string | null) => {
    if (!deadline) {
        return {
            label: "بدون مهلت",
            color: "text-gray-400 dark:text-white/35",
            background: "bg-gray-100 dark:bg-white/[0.05]",
            icon: Clock3,
        };
    }
    const diff = new Date(deadline).getTime() - Date.now();
    const hours = diff / (1000 * 60 * 60);
    if (diff < 0) {
        return {
            label: "منقضی شده",
            color: "text-red-500 dark:text-red-400",
            background: "bg-red-50 dark:bg-red-500/10",
            icon: AlarmClock,
        };
    }
    if (hours <= 24) {
        return {
            label: "فوری",
            color: "text-amber-600 dark:text-amber-400",
            background: "bg-amber-50 dark:bg-amber-500/10",
            icon: AlarmClock,
        };
    }
    return {
        label: "در زمانبندی",
        color: "text-emerald-600 dark:text-emerald-400",
        background: "bg-emerald-50 dark:bg-emerald-500/10",
        icon: CheckCircle2,
    };
};

export default function TaskCard({
    task,
    accent = "#6366f1",
    index = 0,
    deleting = false,
    canManageDeadline = false,
    onEdit,
    onDelete,
    onUpdated,
}: TaskCardProps) {
    const [mounted, setMounted] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [deadlineLoading, setDeadlineLoading] = useState(false);
    const [deadlineError, setDeadlineError] = useState<string | null>(null);
    const [timeModalOpen, setTimeModalOpen] = useState(false);
    const [notesModalOpen, setNotesModalOpen] = useState(false);
    const [schedule, setSchedule] = useState<DeadlineResponse>({
        started_at: task.started_at ?? null,
        deadline: task.deadline ?? task.due_date ?? null,
    });
    const [deadlineOpen, setDeadlineOpen] = useState(false);
    const [deadlineChecked, setDeadlineChecked] = useState(false);
    const [deadlineFetching, setDeadlineFetching] = useState(false);
    const [deadlineFetchError, setDeadlineFetchError] = useState(false);
    const [statusOpen, setStatusOpen] = useState(false);
    const [customer, setCustomer] = useState<CustomerResponse | null>(null);
    const [customerLoading, setCustomerLoading] = useState(false);
    const [customerError, setCustomerError] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const taskId = getRelationId(task.id);
    const stepId = getRelationId(task.current_step);
    const caseId = getRelationId(task.case);

    const taskTitle =
        getNullableText(task.title) ||
        getNullableText((task as any).name) ||
        "تسک بدون عنوان";

    const taskDescription = getNullableText((task as any).description);

    const taskStatus = (task as any).status ?? null;
    const statusBadge = taskStatus ? getStatusBadge(taskStatus) : null;

    const assigneeIds = useMemo(
        () => getAssigneeIds(task.assigned_employee),
        [task.assigned_employee]
    );

    const deadlineDate = formatJalali(schedule.deadline);
    const startedDate = formatJalali(schedule.started_at);
    const deadlineState = getDeadlineState(schedule.deadline);
    const DeadlineIcon = deadlineState.icon;

    const caseTitle =
        typeof task.case === "object" && task.case !== null
            ? getNullableText(task.case.title) || getNullableText(task.case.name)
            : getNullableText(task.case_name);

    const filesCount =
        (Array.isArray(task.attachments) ? task.attachments.length : 0) +
        (Array.isArray(task.files) ? task.files.length : 0);

    useEffect(() => {
        setSchedule({
            started_at: task.started_at ?? null,
            deadline: task.deadline ?? task.due_date ?? null,
        });
    }, [task.started_at, task.deadline, task.due_date]);

    // Deadline is fetched only when the user clicks the button (one request per click).
    const toggleDeadline = async () => {
        if (deadlineOpen) {
            setDeadlineOpen(false);
            return;
        }
        setDeadlineOpen(true);
        if (deadlineChecked || !taskId || !stepId) return;
        setDeadlineFetching(true);
        setDeadlineFetchError(false);
        try {
            const d = await tasksApi.stepDeadline<DeadlineResponse>(taskId, stepId);
            setSchedule({ started_at: d?.started_at ?? null, deadline: d?.deadline ?? null });
            setDeadlineChecked(true);
        } catch {
            setDeadlineFetchError(true);
        } finally {
            setDeadlineFetching(false);
        }
    };

    // Customer is loaded only on click; cached per case so repeats cost nothing.
    const loadCustomer = async () => {
        if (customer || customerLoading || !caseId) return;
        const hit = customerCache.get(caseId);
        if (hit) return setCustomer(hit);
        setCustomerLoading(true);
        setCustomerError(false);
        try {
            const caseRes = await axiosInstance.get<CaseResponse>(`/tasks/api/v1/cases/${caseId}/`);
            const customerId = caseRes.data?.customer;
            if (!customerId) { setCustomerError(true); return; }
            const res = await axiosInstance.get<CustomerResponse>(`/customers/api/v1/customers/${customerId}/`);
            if (res.data) { customerCache.set(caseId, res.data); setCustomer(res.data); }
        } catch {
            setCustomerError(true);
        } finally {
            setCustomerLoading(false);
        }
    };

    const buildEditableTask = (overrides?: Partial<Task>): Task =>
    ({
        ...task,
        id: taskId ?? task.id,
        title: getNullableText(task.title),
        description: getNullableText((task as any).description),
        status: getNullableText((task as any).status),
        priority: getNullableText((task as any).priority),
        created_at: getNullableText((task as any).created_at),
        started_at: getNullableText(task.started_at),
        deadline: getNullableText(task.deadline),
        due_date: getNullableText(task.due_date),
        current_step: task.current_step,
        assigned_employee: task.assigned_employee,
        case: task.case,
        case_name: getNullableText(task.case_name),
        department_name: getNullableText(task.department_name),
        current_step_name: getNullableText(task.current_step_name),
        ...overrides,
    } as Task);

    const handleDelete = async () => {
        if (!taskId || !onDelete) return;
        setDeleteLoading(true);
        try {
            await onDelete(taskId);
            setConfirmDelete(false);
        } finally {
            setDeleteLoading(false);
        }
    };

    const handleTimeSubmit = async (startedAt: string, deadline: string) => {
        if (!taskId || !stepId) {
            setDeadlineError("اطلاعات مرحلهٔ تسک معتبر نیست");
            return;
        }
        setDeadlineLoading(true);
        setDeadlineError(null);
        try {
            await axiosInstance.patch(
                `/tasks/api/v1/tasks/${taskId}/steps/${stepId}/deadline/patch/`,
                { started_at: startedAt, deadline }
            );
            setSchedule({ started_at: startedAt, deadline });
            setDeadlineChecked(true);
            setTimeModalOpen(false);
            onUpdated?.(
                buildEditableTask({ started_at: startedAt, deadline, due_date: deadline })
            );
        } catch {
            setDeadlineError("ذخیرهٔ بازهٔ زمانی انجام نشد، دوباره تلاش کن");
        } finally {
            setDeadlineLoading(false);
        }
    };

    return (
        <>
            <m.article
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: Math.min(index * 0.04, 0.2) }}
                className="group relative overflow-hidden rounded-[1.8rem] border border-gray-100 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.035)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(15,23,42,0.08)] dark:border-white/[0.07] dark:bg-[#111a2d] dark:shadow-none"
            >
                <div
                    className="absolute inset-y-0 right-0 w-1"
                    style={{ background: `linear-gradient(180deg, ${accent}, ${accent}45)` }}
                />

                <div className="mb-3 flex items-start justify-between gap-3 pl-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {(deadlineChecked || schedule.deadline) && (
                            <span
                                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${deadlineState.background} ${deadlineState.color}`}
                            >
                                <DeadlineIcon size={10} />
                                {deadlineState.label}
                            </span>
                        )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                        {onEdit && (
                            <button
                                type="button"
                                onClick={() => onEdit(buildEditableTask())}
                                className="flex h-8 w-8 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:bg-white/[0.05] dark:text-white/40 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
                                title="ویرایش تسک"
                            >
                                <Pencil size={14} />
                            </button>
                        )}
                        {onDelete && (
                            <button
                                type="button"
                                onClick={() => setConfirmDelete(true)}
                                className="flex h-8 w-8 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:bg-white/[0.05] dark:text-white/40 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                                title="حذف تسک"
                            >
                                <Trash2 size={14} />
                            </button>
                        )}
                    </div>
                </div>

                <h3 className="text-[14px] font-extrabold leading-6 text-gray-900 dark:text-white">
                    {taskTitle}
                </h3>

                {taskDescription && (
                    <p className="mt-2 line-clamp-2 text-[11.5px] font-medium leading-5 text-gray-500 dark:text-white/50">
                        {taskDescription}
                    </p>
                )}

                <div className="mt-4 flex flex-col gap-2.5">
                    {(task.department_name || caseTitle || customer) && (
                        <div className="flex flex-wrap items-center gap-1.5">
                            {caseTitle && (
                                <div className="flex items-center gap-1.5 rounded-xl bg-violet-50 px-2.5 py-1.5 text-[10px] font-bold text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">
                                    <FileText size={11} />
                                    <span className="max-w-[130px] truncate">{caseTitle}</span>
                                </div>
                            )}
                            {customer && (
                                <div className="flex items-center gap-1.5 rounded-xl bg-sky-50 px-2.5 py-1.5 text-[10px] font-bold text-sky-600 dark:bg-sky-500/10 dark:text-sky-300">
                                    <User size={11} />
                                    <span className="font-bold">
                                        مشتری :
                                    </span>

                                    <span className="max-w-[130px] truncate">
                                        {customer.full_name}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {deadlineOpen && (
                        <div className="flex items-center justify-between gap-2 rounded-2xl bg-gray-50 px-3 py-2.5 dark:bg-white/[0.035]">
                            {deadlineFetching ? (
                                <p className="text-[11px] font-bold text-gray-400">در حال دریافت…</p>
                            ) : deadlineFetchError ? (
                                <p className="text-[11px] font-bold text-red-500">دریافت ددلاین انجام نشد، دوباره کلیک کن</p>
                            ) : deadlineDate ? (
                                <>
                                    <div className="flex min-w-0 items-center gap-2 text-gray-500 dark:text-white/45">
                                        <CalendarDays size={13} />
                                        <div className="min-w-0">
                                            <p className="text-[9.5px] font-bold">مهلت انجام</p>
                                            <p className={`mt-0.5 text-[11px] font-extrabold ${deadlineState.color}`}>
                                                {deadlineDate.full} · {deadlineDate.time}
                                            </p>
                                        </div>
                                    </div>
                                    {startedDate && (
                                        <div className="border-r border-gray-200 pr-2 dark:border-white/[0.08]">
                                            <p className="text-[9px] font-bold text-gray-400">شروع</p>
                                            <p className="mt-0.5 text-[10px] font-bold text-gray-500 dark:text-white/50">
                                                {startedDate.short}
                                            </p>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <p className="text-[11px] font-bold text-gray-400">ددلاینی وجود ندارد</p>
                            )}
                        </div>
                    )}

                    {assigneeIds.length > 0 && (
                        <div className="flex flex-col gap-1.5">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400 dark:text-white/35">
                                <UsersRound size={12} />
                                <span>مسئولین</span>
                            </div>
                            <TaskAssignees ids={task.assigned_employee} />
                        </div>
                    )}

                    <div className="flex items-center gap-2 border-t border-gray-100 pt-3.5 dark:border-white/[0.06]">
                        <button
                            type="button"
                            onClick={() => setNotesModalOpen(true)}
                            disabled={!taskId}
                            className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-50 text-[10.5px] font-extrabold text-indigo-600 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
                        >
                            <MessageSquareText size={13} />
                            یادداشت‌ها
                        </button>

                        {!customer && caseId && (
                            <button
                                type="button"
                                onClick={loadCustomer}
                                disabled={customerLoading}
                                title={customerError ? "دریافت نشد، دوباره کلیک کن" : undefined}
                                className={`flex h-9 items-center justify-center gap-1.5 rounded-xl px-3 text-[10.5px] font-extrabold transition-colors disabled:opacity-60 ${customerError ? "bg-red-50 text-red-500 dark:bg-red-500/10" : "bg-gray-50 text-gray-600 hover:bg-gray-100 dark:bg-white/[0.05] dark:text-white/55 dark:hover:bg-white/[0.1]"}`}
                            >
                                <User size={13} />
                                {customerLoading ? "در حال دریافت…" : customerError ? "تلاش دوباره" : "مشتری"}
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={toggleDeadline}
                            disabled={!taskId || !stepId}
                            className="flex h-9 items-center justify-center gap-1.5 rounded-xl bg-gray-50 px-3 text-[10.5px] font-extrabold text-gray-600 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white/[0.05] dark:text-white/55 dark:hover:bg-white/[0.1]"
                        >
                            <CalendarDays size={13} />
                            ددلاین
                        </button>

                        <button
                            type="button"
                            onClick={() => setStatusOpen(true)}
                            className="flex h-9 items-center justify-center gap-1.5 rounded-xl bg-gray-50 px-3 text-[10.5px] font-extrabold text-gray-600 transition-colors hover:bg-gray-100 dark:bg-white/[0.05] dark:text-white/55 dark:hover:bg-white/[0.1]"
                        >
                            <CheckCircle2 size={13} />
                            وضعیت
                        </button>

                        {canManageDeadline && (
                            <button
                                type="button"
                                onClick={() => setTimeModalOpen(true)}
                                disabled={!taskId || !stepId}
                                className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-50 text-gray-500 transition-colors hover:bg-gray-100 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white/[0.05] dark:text-white/45 dark:hover:bg-white/[0.1] dark:hover:text-indigo-300"
                                title="تنظیم بازهٔ زمانی"
                            >
                                <Clock3 size={15} />
                            </button>
                        )}

                        {filesCount > 0 && (
                            <div className="flex h-9 items-center gap-1 rounded-xl bg-gray-50 px-2.5 text-[10px] font-extrabold text-gray-500 dark:bg-white/[0.05] dark:text-white/45">
                                <FileText size={13} />
                                {toPersianDigits(filesCount)}
                            </div>
                        )}
                    </div>
                </div>
            </m.article>

            {mounted &&
                createPortal(
                    <TimeRangeModal
                        open={timeModalOpen}
                        initialStartedAt={schedule.started_at}
                        initialDeadline={schedule.deadline}
                        onClose={() => setTimeModalOpen(false)}
                        onSubmit={handleTimeSubmit}
                        loading={deadlineLoading}
                        error={deadlineError}
                    />,
                    document.body
                )}

            {mounted &&
                createPortal(
                    <AnimatePresence>
                        {statusOpen && (
                            <m.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-950/50 px-4 backdrop-blur-layer"
                                onClick={() => setStatusOpen(false)}
                            >
                                <m.div
                                    initial={{ scale: 0.95, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.95, opacity: 0 }}
                                    onClick={(e) => e.stopPropagation()}
                                    className="w-full max-w-sm rounded-[2rem] border border-gray-100 bg-white p-6 text-right shadow-2xl dark:border-white/[0.08] dark:bg-[#111a2d]"
                                >
                                    <h4 className="text-[14px] font-extrabold text-gray-900 dark:text-white">وضعیت تسک</h4>
                                    <p className="mt-1 text-[11.5px] font-medium text-gray-400">{taskTitle}</p>
                                    <div className="mt-4 flex flex-wrap items-center gap-2">
                                        {statusBadge ? (
                                            <span className={`rounded-full border px-3 py-1.5 text-[11px] font-extrabold ${statusBadge.light} dark:${statusBadge.dark}`}>
                                                {statusBadge.label}
                                            </span>
                                        ) : (
                                            <span className="text-[11.5px] font-bold text-gray-400">وضعیتی ثبت نشده است</span>
                                        )}
                                        {task.current_step_name && (
                                            <span className="rounded-full bg-gray-100 px-3 py-1.5 text-[11px] font-bold text-gray-500 dark:bg-white/[0.06] dark:text-white/50">
                                                مرحله: {task.current_step_name}
                                            </span>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setStatusOpen(false)}
                                        className="mt-5 flex h-10 w-full items-center justify-center rounded-full bg-gray-100 text-[11.5px] font-extrabold text-gray-500 hover:bg-gray-200 dark:bg-white/[0.06] dark:text-white/50"
                                    >
                                        بستن
                                    </button>
                                </m.div>
                            </m.div>
                        )}
                    </AnimatePresence>,
                    document.body
                )}

            {mounted &&
                taskId &&
                createPortal(
                    <AdminTaskNotesModal
                        isOpen={notesModalOpen}
                        onClose={() => setNotesModalOpen(false)}
                        taskId={taskId}
                        taskTitle={taskTitle}
                    />,
                    document.body
                )}

            {mounted &&
                createPortal(
                    <AnimatePresence>
                        {confirmDelete && (
                            <m.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-950/50 px-4 backdrop-blur-layer"
                                onClick={() => !deleteLoading && setConfirmDelete(false)}
                            >
                                <m.div
                                    initial={{ scale: 0.95, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.95, opacity: 0 }}
                                    onClick={(e) => e.stopPropagation()}
                                    className="w-full max-w-sm rounded-[2rem] border border-gray-100 bg-white p-6 text-right shadow-2xl dark:border-white/[0.08] dark:bg-[#111a2d]"
                                >
                                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-red-500 dark:bg-red-500/10">
                                        <Trash2 size={19} />
                                    </div>
                                    <h4 className="mt-4 text-[14px] font-extrabold text-gray-900 dark:text-white">
                                        حذف تسک
                                    </h4>
                                    <p className="mt-2 text-[11.5px] font-medium leading-6 text-gray-400 dark:text-white/40">
                                        مطمئنی می‌خواهی این تسک را حذف کنی؟ این عملیات قابل بازگشت نیست.
                                    </p>
                                    <div className="mt-5 flex gap-2">
                                        <button
                                            type="button"
                                            disabled={deleteLoading || deleting}
                                            onClick={() => setConfirmDelete(false)}
                                            className="flex h-10 flex-1 items-center justify-center rounded-full bg-gray-100 text-[11.5px] font-extrabold text-gray-500 transition-colors hover:bg-gray-200 dark:bg-white/[0.06] dark:text-white/50 dark:hover:bg-white/[0.1]"
                                        >
                                            انصراف
                                        </button>
                                        <button
                                            type="button"
                                            disabled={deleteLoading || deleting}
                                            onClick={handleDelete}
                                            className="relative flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-red-500 text-[11.5px] font-extrabold text-white transition-colors hover:bg-red-600 disabled:opacity-50"
                                        >
                                            <BusyContent busy={deleteLoading || deleting}>
<Trash2 size={14} />
حذف
</BusyContent>
                                        </button>
                                    </div>
                                </m.div>
                            </m.div>
                        )}
                    </AnimatePresence>,
                    document.body
                )}
        </>
    );
}
