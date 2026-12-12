"use client";

import TaskDescription from "@/components/tasks/TaskDescription";
import TaskFileButtons from "@/components/tasks/TaskFileButtons";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m } from "framer-motion";
import { X, AlertCircle, ClipboardList, Paperclip, MessageSquareText, RefreshCw, FileText, ArrowLeftCircle, ArrowRightCircle, ArrowLeftRight, User, Calendar, Clock3, History, CheckCircle2, ShoppingBag, Ban, RotateCcw, Layers3, Hash } from "lucide-react";
import { Spinner as Loader2 } from "@/components/ui/Spinner";
import { useTheme } from "next-themes";
import { historyStepLabel, loadTaskHistory } from "./taskHistory";
import { toJalali, toPersianDigits, JALALI_MONTHS, pad2 } from "@/lib/jalali";
import { useEmployeeInfo } from "@/hooks/useEmployeeInfo";
import { resolveMediaUrl } from "@/lib/media";
import { tasksApi } from "@/lib/api/tasks";

import { ListSkeleton } from "@/components/ui/skeletons";
interface Attachment {
    id: number;
    file: string;
    original_file_name: string;
    uploaded_by?: number;
    uploaded_by_username?: string;
    created_at?: string;
}

interface TaskLog {
    id: number;
    step?: number;
    step_name?: string;
    employee?: number[];
    action?: string;
    action_display?: string;
    note?: string;
    created_at: string;
    attachments?: Attachment[];
    author_name?: string;
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    taskId: number;
    taskTitle: string;
    taskDescription?: string;
    attachments?: unknown[];
    archiveId?: number;
}



const ACTION_META: Record<
    string,
    {
        label: string;
        color: string;
        bg: string;
        icon: typeof History;
    }
> = {
    advanced: {
        label: "پیشروی",
        color: "#6366f1",
        bg: "rgba(99,102,241,0.14)",
        icon: ArrowLeftCircle,
    },
    reverted: {
        label: "بازگشت",
        color: "#ec4899",
        bg: "rgba(236,72,153,0.14)",
        icon: ArrowRightCircle,
    },
    transferred: {
        label: "انتقال به دپارتمان دیگر",
        color: "#0ea5e9",
        bg: "rgba(14,165,233,0.14)",
        icon: ArrowLeftRight,
    },
    sold: {
        label: "فروخته شد",
        color: "#f59e0b",
        bg: "rgba(245,158,11,0.14)",
        icon: ShoppingBag,
    },
    unsold: {
        label: "فروش لغو شد",
        color: "#6b7280",
        bg: "rgba(100,116,139,0.14)",
        icon: RotateCcw,
    },
    cancelled: {
        label: "لغو شد",
        color: "#ef4444",
        bg: "rgba(239,68,68,0.14)",
        icon: Ban,
    },
    uncancelled: {
        label: "بازگشت از لغو",
        color: "#f87171",
        bg: "rgba(248,113,113,0.14)",
        icon: RotateCcw,
    },
    comment: {
        label: "توضیح ثبت‌شده",
        color: "#0ea5e9",
        bg: "rgba(14,165,233,0.14)",
        icon: MessageSquareText,
    },
    completed: {
        label: "انجام شد",
        color: "#10b981",
        bg: "rgba(16,185,129,0.14)",
        icon: CheckCircle2,
    },
    uncompleted: {
        label: "بازگشت از تکمیل",
        color: "#34d399",
        bg: "rgba(52,211,153,0.14)",
        icon: RotateCcw,
    },
    created: {
        label: "ایجاد تسک",
        color: "#8b5cf6",
        bg: "rgba(139,92,246,0.14)",
        icon: ClipboardList,
    },
};

function resolveFileUrl(url: string) {
    return resolveMediaUrl(url);
}

function formatJalali(iso: string) {
    const date = new Date(iso);
    const [jy, jm, jd] = toJalali(
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate()
    );

    return {
        date: `${toPersianDigits(jd)} ${JALALI_MONTHS[jm - 1]} ${toPersianDigits(jy)}`,
        time: `${toPersianDigits(pad2(date.getHours()))}:${toPersianDigits(
            pad2(date.getMinutes())
        )}`,
    };
}

function getActionMeta(action?: string) {
    return (
        ACTION_META[action ?? ""] ?? {
            label: action || "ثبت رویداد",
            color: "#9ca3af",
            bg: "rgba(148,163,184,0.14)",
            icon: History,
        }
    );
}

function LogAuthor({ employeeId, name }: { employeeId?: number; name?: string }) {
    const { data, loading } = useEmployeeInfo(employeeId ?? 0);

    const displayName = name?.trim() || (employeeId
        ? loading
            ? "در حال دریافت..."
            : data?.full_name ?? data?.username ?? `کارمند ${toPersianDigits(employeeId)}`
        : "ثبت‌کننده نامشخص");

    return (
        <div className="flex items-center gap-1.5 rounded-xl bg-indigo-500/10 px-2.5 py-1.5 text-[10px] font-bold text-indigo-400">
            <User size={10} />
            <span>ثبت‌کننده:</span>
            <span className="text-black dark:text-white">{displayName}</span>
        </div>
    );
}

function AttachmentUploader({
    employeeId,
    username,
}: {
    employeeId?: number;
    username?: string;
}) {
    const { data, loading } = useEmployeeInfo(employeeId ?? 0);

    if (!employeeId && !username) return null;

    const name =
        username ||
        (loading
            ? "در حال دریافت..."
            : data?.full_name ??
            data?.username ??
            `کارمند ${toPersianDigits(employeeId ?? 0)}`);

    return (
        <span className="text-[9.5px] font-semibold text-gray-500">
            آپلودکننده: {name}
        </span>
    );
}

export default function AdminTaskNotesModal({
    isOpen,
    onClose,
    taskId,
    taskTitle,
    taskDescription,
    attachments,
    archiveId,
}: Props) {
    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";

    const [logs, setLogs] = useState<TaskLog[]>([]);
    const [archiveAttachments, setArchiveAttachments] = useState<unknown[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchLogs = useCallback(() => {
        setLoading(true);
        setError(null);

        if (archiveId) {
            tasksApi.archiveDetail<Record<string, unknown>>(archiveId)
                .then((snapshot) => {
                    setArchiveAttachments([]);
                    const stepLogs = Array.isArray(snapshot.step_logs_snapshot) ? snapshot.step_logs_snapshot : [];
                    const archiveFiles = Array.isArray(snapshot.attachments_snapshot) ? snapshot.attachments_snapshot : [];
                    setArchiveAttachments(archiveFiles.map((entry) => {
                        const file = entry as Record<string, unknown>;
                        return {
                            id: Number(file.id) || 0,
                            file: String(file.url || file.file || ""),
                            original_file_name: String(file.original_file_name || "فایل پیوست"),
                            uploaded_by: Number(file.uploaded_by_id) || undefined,
                            uploaded_by_username: String(file.uploaded_by_username || ""),
                            created_at: String(file.created_at || ""),
                        };
                    }).filter((file) => Boolean((file as { file: string }).file)));
                    const comments = Array.isArray(snapshot.comments_snapshot) ? snapshot.comments_snapshot : [];
                    const mappedLogs: TaskLog[] = stepLogs.map((raw) => {
                        const item = raw as Record<string, unknown>;
                        const id = Number(item.id) || 0;
                        const employees = Array.isArray(item.employees) ? item.employees : [];
                        const employeeIds = employees.map((entry) => Number((entry as Record<string, unknown>)?.id)).filter((value) => value > 0);
                        const relatedFiles: Attachment[] = archiveFiles
                            .filter((entry) => Number((entry as Record<string, unknown>)?.task_step_log_id) === id)
                            .map((entry) => {
                                const file = entry as Record<string, unknown>;
                                return {
                                    id: Number(file.id) || 0,
                                    file: String(file.url || file.file || ""),
                                    original_file_name: String(file.original_file_name || "فایل پیوست"),
                                    uploaded_by: Number(file.uploaded_by_id) || undefined,
                                    uploaded_by_username: String(file.uploaded_by_username || ""),
                                    created_at: String(file.created_at || ""),
                                };
                            }).filter((file) => Boolean(file.file));
                        return {
                            id,
                            step: Number(item.step_id) || undefined,
                            step_name: String(item.step_name || ""),
                            employee: employeeIds,
                            action: String(item.action || ""),
                            action_display: String(item.action_display || ""),
                            note: String(item.note || ""),
                            created_at: String(item.created_at || ""),
                            attachments: relatedFiles,
                        };
                    });
                    const commentLogs: TaskLog[] = comments.map((raw) => {
                        const item = raw as Record<string, unknown>;
                        const department = String(item.department_name || "");
                        const step = String(item.step_name || "");
                        return {
                            id: Number(item.id) || 0,
                            action: "comment",
                            action_display: "توضیح ثبت‌شده",
                            note: String(item.text || ""),
                            created_at: String(item.created_at || ""),
                            employee: [],
                            author_name: String(item.full_name || item.username || "کاربر"),
                            step_name: [department, step].filter(Boolean).join(" · "),
                            attachments: [],
                        };
                    });
                    setLogs([...mappedLogs, ...commentLogs].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)));
                })
                .catch(() => { setArchiveAttachments([]); setError("خطا در دریافت اطلاعات بایگانی"); })
                .finally(() => setLoading(false));
            return;
        }

        setArchiveAttachments([]);
        loadTaskHistory(taskId)
            .then((res) => setLogs(Array.isArray(res) ? res : []))
            .catch(() => setError("خطا در دریافت یادداشت‌ها"))
            .finally(() => setLoading(false));
    }, [taskId, archiveId]);

    useEffect(() => {
        if (isOpen) fetchLogs();
    }, [isOpen, fetchLogs]);

    if (!isOpen || typeof document === "undefined") return null;

    const totalNotes = logs.filter((l) => l.note?.trim() && (l.action === "comment" || !l.action)).length;
    const totalFiles = archiveId
        ? archiveAttachments.length
        : logs.reduce((t, l) => t + (l.attachments?.length ?? 0), 0) + (attachments?.length ?? 0);
    const totalActions = logs.length;

    const surface = isDark ? "#0c1220" : "#ffffff";
    const border = isDark
        ? "rgba(255,255,255,0.07)"
        : "rgba(0,0,0,0.06)";
    const divider = isDark
        ? "rgba(255,255,255,0.06)"
        : "rgba(0,0,0,0.05)";
    const card = isDark
        ? "rgba(255,255,255,0.025)"
        : "rgba(0,0,0,0.02)";
    const cardBorder = isDark
        ? "rgba(255,255,255,0.05)"
        : "rgba(0,0,0,0.05)";
    const buttonBg = isDark
        ? "rgba(255,255,255,0.05)"
        : "rgba(0,0,0,0.04)";
    const bodyText = isDark ? "#e5e7eb" : "#374151";

    return createPortal(
        <AnimatePresence mode="wait">
            {isOpen && (
                <m.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="fixed inset-0 z-[99999] flex items-center justify-center px-4"
                    style={{
                        isolation: "isolate",
                    }}
                    onClick={onClose}
                    dir="rtl"
                >
                    <m.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="modal-backdrop absolute inset-0"
                        style={{
                            pointerEvents: "none",
                        }}
                    />

                    <m.div
                        initial={{ opacity: 0, scale: 0.96, y: 18 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 18 }}
                        transition={{
                            duration: 0.22,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        className="relative flex max-h-[85vh] w-full max-w-[560px] flex-col overflow-hidden rounded-3xl border"
                        style={{
                            background: surface,
                            borderColor: border,
                            boxShadow: "0 28px 72px rgba(0,0,0,0.32)",
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div
                            className="flex shrink-0 items-center justify-between border-b px-5 py-4"
                            style={{ borderColor: divider }}
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10">
                                    <MessageSquareText
                                        size={15}
                                        className="text-indigo-500"
                                    />
                                </div>

                                <div className="min-w-0">
                                    <h3 className="text-[13.5px] font-extrabold text-gray-900 dark:text-white">
                                        یادداشت‌ها و روند تسک
                                    </h3>
                                    <TaskDescription taskId={taskId} text={taskDescription} />
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                                {!loading && logs.length > 0 && (
                                    <div className="ml-1 flex items-center gap-1">
                                        <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/10 px-2 py-1 text-[10px] font-bold text-indigo-400">
                                            <MessageSquareText size={9} />
                                            {toPersianDigits(totalNotes)}
                                        </span>

                                        <span className="inline-flex items-center gap-1 rounded-lg bg-violet-500/10 px-2 py-1 text-[10px] font-bold text-violet-400">
                                            <Paperclip size={9} />
                                            {toPersianDigits(totalFiles)}
                                        </span>

                                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 px-2 py-1 text-[10px] font-bold text-amber-400">
                                            <History size={9} />
                                            {toPersianDigits(totalActions)}
                                        </span>
                                    </div>
                                )}

                                <button
                                    type="button"
                                    onClick={fetchLogs}
                                    disabled={loading}
                                    className="flex h-8 w-8 items-center justify-center rounded-xl text-gray-400 transition-colors hover:text-gray-300 disabled:opacity-40"
                                    style={{ background: buttonBg }}
                                >
                                    {loading ? (
                                        <Loader2 size={13} className="animate-spin" />
                                    ) : (
                                        <RefreshCw size={13} />
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="flex h-8 w-8 items-center justify-center rounded-xl text-gray-400 transition-colors hover:text-gray-300"
                                    style={{ background: buttonBg }}
                                >
                                    <X size={15} />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto px-5 py-4">
<TaskFileButtons attachments={archiveId ? archiveAttachments : attachments} logs={logs} />
                            {loading ? (
                                <ListSkeleton rows={4} />
                            ) : error ? (
                                <div className="flex flex-col items-center justify-center gap-3 py-16">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-500/10">
                                        <AlertCircle
                                            size={18}
                                            className="text-red-500"
                                        />
                                    </div>

                                    <p className="text-[12px] font-semibold text-red-400">
                                        {error}
                                    </p>

                                    <button
                                        type="button"
                                        onClick={fetchLogs}
                                        className="rounded-full bg-white/[0.06] px-4 py-2 text-[11.5px] font-bold text-gray-300 transition-colors hover:bg-white/[0.1]"
                                    >
                                        تلاش دوباره
                                    </button>
                                </div>
                            ) : logs.length === 0 ? (
                                <div className="flex flex-col items-center justify-center gap-3 py-16">
                                    <ClipboardList
                                        size={26}
                                        className="text-gray-700"
                                    />

                                    <p className="text-[12px] text-gray-600">
                                        هنوز هیچ رویداد، یادداشت یا فایلی ثبت نشده
                                    </p>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {logs.map((log) => {
                                        const { date, time } = formatJalali(
                                            log.created_at
                                        );

                                        const actionMeta = getActionMeta(
                                            log.action
                                        );

                                        const ActionIcon = actionMeta.icon;
                                        const employeeId = log.employee?.[0];

                                        return (
                                            <div
                                                key={log.id}
                                                className="relative flex flex-col gap-3 overflow-hidden rounded-2xl p-3.5"
                                                style={{
                                                    background: card,
                                                    border: `1px solid ${cardBorder}`,
                                                }}
                                            >
                                                <div
                                                    className="absolute right-0 top-0 h-full w-1"
                                                    style={{
                                                        background: `linear-gradient(180deg, ${actionMeta.color}, ${actionMeta.color}40)`,
                                                    }}
                                                />

                                                <div className="flex flex-wrap items-start justify-between gap-3">
                                                    <div className="flex flex-col gap-2">
                                                        <div
                                                            className="flex w-fit items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[10.5px] font-bold"
                                                            style={{
                                                                background:
                                                                    actionMeta.bg,
                                                                color:
                                                                    actionMeta.color,
                                                            }}
                                                        >
                                                            <ActionIcon size={11} />
                                                            <span>{log.action_display || actionMeta.label}</span>
                                                        </div>

                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <LogAuthor
                                                                employeeId={employeeId}
                                                                name={log.author_name}
                                                            />

                                                            {log.step_name && (
                                                                <div className="flex items-center gap-1.5 rounded-xl bg-white/[0.04] px-2.5 py-1.5 text-[10px] font-bold text-gray-500 dark:text-gray-400">
                                                                    <Layers3
                                                                        size={10}
                                                                    />
                                                                    <span>
                                                                        {historyStepLabel(log.action)}
                                                                    </span>
                                                                    <span className="text-black dark:text-white">
                                                                        {
                                                                            log.step_name
                                                                        }
                                                                    </span>
                                                                </div>
                                                            )}

                                                            <div className="flex items-center gap-1.5 rounded-xl bg-white/[0.04] px-2.5 py-1.5 text-[10px] font-bold text-gray-500 dark:text-gray-400">
                                                                <Hash
                                                                    size={10}
                                                                />
                                                                <span>
                                                                    {log.id ? `رویداد ${toPersianDigits(log.id)}` : "وضعیت وظیفه"}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-1.5 whitespace-nowrap text-[10px] font-semibold text-gray-500">
                                                        <Calendar size={10} />
                                                        <span>{date}</span>
                                                        <span className="opacity-40">
                                                            ·
                                                        </span>
                                                        <Clock3 size={10} />
                                                        <span>{time}</span>
                                                    </div>
                                                </div>

                                                {log.note?.trim() && (
                                                    <div
                                                        className="flex items-start gap-2 rounded-xl px-3 py-2.5"
                                                        style={{
                                                            background: `${actionMeta.color}0d`,
                                                            border: `1px solid ${actionMeta.color}22`,
                                                        }}
                                                    >
                                                        <MessageSquareText
                                                            size={12}
                                                            className="mt-0.5 shrink-0"
                                                            style={{
                                                                color:
                                                                    actionMeta.color,
                                                            }}
                                                        />

                                                        <p
                                                            className="whitespace-pre-wrap text-[11.5px] font-semibold leading-6"
                                                            style={{
                                                                color: bodyText,
                                                            }}
                                                        >
                                                            {log.note}
                                                        </p>
                                                    </div>
                                                )}

                                                {log.attachments &&
                                                    log.attachments.length > 0 && (
                                                        <div className="flex flex-col gap-2">
                                                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-gray-500">
                                                                <Paperclip
                                                                    size={11}
                                                                />
                                                                فایل‌های پیوست
                                                            </div>

                                                            <div className="flex flex-wrap gap-1.5">
                                                                {log.attachments.map(
                                                                    (
                                                                        attachment
                                                                    ) => (
                                                                        <button type="button" onClick={() => window.open(resolveFileUrl( attachment.file ), "_blank", "noopener,noreferrer")}
                                                                            key={
                                                                                attachment.id
                                                                            }
                                                                            className="cursor-pointer flex flex-col gap-1.5 rounded-xl px-2.5 py-2 text-[10.5px] font-bold transition-colors hover:opacity-80"
                                                                            style={{
                                                                                background:
                                                                                    isDark
                                                                                        ? "rgba(255,255,255,0.05)"
                                                                                        : "rgba(0,0,0,0.04)",
                                                                                color:
                                                                                    isDark
                                                                                        ? "#a5b4fc"
                                                                                        : "#6366f1",
                                                                            }}
                                                                        >
                                                                            <div className="flex items-center gap-1.5">
                                                                                <FileText
                                                                                    size={
                                                                                        11
                                                                                    }
                                                                                />

                                                                                <span className="max-w-[210px] truncate">
                                                                                    {
                                                                                        attachment.original_file_name
                                                                                    }
                                                                                </span>
                                                                            </div>

                                                                            <AttachmentUploader
                                                                                employeeId={
                                                                                    attachment.uploaded_by
                                                                                }
                                                                                username={
                                                                                    attachment.uploaded_by_username
                                                                                }
                                                                            />
                                                                        </button>
                                                                    )
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </m.div>
                </m.div>
            )}
        </AnimatePresence>,
        document.body
    );
}