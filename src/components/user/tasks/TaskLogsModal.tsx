"use client";

import TaskDescription from "@/components/tasks/TaskDescription";
import TaskFileButtons from "@/components/tasks/TaskFileButtons";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Backdrop } from "@/components/ui/Backdrop";
import { panelMotion } from "@/lib/motion";
import { Archive, X, History, AlertCircle, ClipboardList, ArrowLeftCircle, ArrowRightCircle, ArrowLeftRight, ShoppingBag, XCircle, Ban, RotateCcw, CheckCircle2, Paperclip, UserRound, MessageSquareText, RefreshCw } from "lucide-react";
import { Spinner as Loader2 } from "@/components/ui/Spinner";
import { ListSkeleton } from "@/components/ui/skeletons";
import { useTheme } from "next-themes";
import { createPortal } from "react-dom";
import { internalTasksApi, tasksApi } from "@/lib/api";
import { archiveHistory } from "@/components/user/Internaltasks/archiveHistory";
import { historyStepLabel, loadTaskHistory } from "@/components/tasks/taskHistory";

import Pagination from "@/components/ui/Pagination";
import { toJalali, toPersianDigits, JALALI_MONTHS, pad2 } from "@/lib/jalali";
import { useEmployeeInfo } from "@/hooks/useEmployeeInfo";
import { resolveMediaUrl } from "@/lib/media";
import type { TaskComment } from "@/types/task";

interface TaskLogAttachment {
    id: number;
    file: string;
    original_file_name: string;
}

export interface TaskLog {
    id: number | string;
    step_name?: string;
    employee?: number[];
    actor?: string;
    assignees?: string;
    deadline?: string | null;
    action: string;
    note: string;
    created_at: string;
    attachments: TaskLogAttachment[];
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    taskId: number;
    archiveId?: number;
    taskTitle: string;
    taskDescription?: string;
    attachments?: unknown[];
}



function resolveFileUrl(url: string) {
    return resolveMediaUrl(url);
}

export function formatJalaliDate(iso?: string | null) {
    if (!iso) return "";
    const d = new Date(iso);
    const [jy, jm, jd] = toJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return `${toPersianDigits(jd)} ${JALALI_MONTHS[jm - 1]} ${toPersianDigits(jy)} ساعت ${toPersianDigits(
        pad2(d.getHours())
    )}:${toPersianDigits(pad2(d.getMinutes()))}`;
}

const ACTION_META: Record<string, { label: string; color: string; bg: string; icon: React.ElementType }> = {
    request_created: { label: "ایجاد درخواست", color: "#8b5cf6", bg: "rgba(139,92,246,0.12)", icon: ClipboardList },
    archive_note: { label: "یادداشت", color: "#6366f1", bg: "rgba(99,102,241,0.12)", icon: MessageSquareText },
    archive_file: { label: "پیوست", color: "#6366f1", bg: "rgba(99,102,241,0.12)", icon: Paperclip },
    archived: { label: "بایگانی شد", color: "#64748b", bg: "rgba(100,116,139,0.12)", icon: Archive },
    advanced: { label: "پیشروی", color: "#6366f1", bg: "rgba(99,102,241,0.12)", icon: ArrowLeftCircle },
    reverted: { label: "بازگشت", color: "#ec4899", bg: "rgba(236,72,153,0.12)", icon: ArrowRightCircle },
    transferred: { label: "انتقال به دپارتمان دیگر", color: "#0ea5e9", bg: "rgba(14,165,233,0.12)", icon: ArrowLeftRight },
    sold: { label: "فروخته شد", color: "#f59e0b", bg: "rgba(245,158,11,0.12)", icon: ShoppingBag },
    unsold: { label: "فروش لغو شد", color: "#6b7280", bg: "rgba(100,116,139,0.12)", icon: XCircle },
    cancelled: { label: "لغو شد", color: "#ef4444", bg: "rgba(239,68,68,0.12)", icon: Ban },
    uncancelled: { label: "بازگشت از لغو", color: "#f87171", bg: "rgba(248,113,113,0.12)", icon: RotateCcw },
    completed: { label: "انجام شد", color: "#10b981", bg: "rgba(16,185,129,0.12)", icon: CheckCircle2 },
    uncompleted: { label: "بازگشت از تکمیل", color: "#34d399", bg: "rgba(52,211,153,0.12)", icon: RotateCcw },
    created: { label: "ایجاد تسک", color: "#8b5cf6", bg: "rgba(139,92,246,0.12)", icon: ClipboardList },
};

function metaOf(action: string) {
    return (
        ACTION_META[action] ?? {
            label: action,
            color: "#9ca3af",
            bg: "rgba(148,163,184,0.12)",
            icon: History,
        }
    );
}

function EmployeeTag({ id, isDark }: { id: number; isDark: boolean }) {
    const { data, loading } = useEmployeeInfo(id);
    const name = loading ? "..." : data?.full_name ?? data?.username ?? `کارمند ${id}`;
    return (
        <span
            className="inline-flex items-center gap-1 rounded-full py-0.5 pl-2 pr-0.5"
            style={{
                background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)",
                border: isDark ? "1px solid rgba(255,255,255,0.06)" : "1px solid rgba(0,0,0,0.06)",
            }}
        >
            <span
                className="flex h-4 w-4 items-center justify-center rounded-full text-white"
                style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}
            >
                <UserRound size={9} />
            </span>
            <span className="text-[10.5px] font-bold" style={{ color: isDark ? "#d1d5db" : "#4b5563" }}>
                {name}
            </span>
        </span>
    );
}

export function LogItem({ log, isLast, isDark }: { log: TaskLog; isLast: boolean; isDark: boolean }) {
    const meta = metaOf(log.action);
    const Icon = meta.icon;

    return (
        <div className="relative flex gap-3 pb-5 last:pb-0">
            {!isLast && (
                <span
                    className="absolute right-[15px] top-8 bottom-0 w-px"
                    style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" }}
                />
            )}
            <div
                className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                style={{ background: meta.bg, color: meta.color, border: `1px solid ${meta.color}33` }}
            >
                <Icon size={14} />
            </div>

            <div
                className="min-w-0 flex-1 rounded-2xl p-3.5"
                style={{
                    background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                    border: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid rgba(0,0,0,0.05)",
                }}
            >
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold"
                        style={{ background: meta.bg, color: meta.color }}
                    >
                        {meta.label}
                    </span>
                    <time dateTime={log.created_at} className="text-[10.5px] font-semibold text-gray-600 dark:text-gray-300">
                        {formatJalaliDate(log.created_at) || "زمان ثبت نشده"}
                    </time>
                </div>

                {log.step_name && <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10.5px] font-bold" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>
                        {historyStepLabel(log.action)}
                    </span>
                    <span
                        className="rounded-lg px-2 py-0.5 text-[10.5px] font-bold"
                        style={{
                            background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)",
                            color: isDark ? "#d1d5db" : "#4b5563",
                        }}
                    >
                        {log.step_name}
                    </span>
                </div>}

                {(log.actor || log.assignees || log.deadline) && (
                    <div className="mt-2.5 space-y-1 text-[10.5px] font-bold text-gray-600 dark:text-gray-300">
                        {log.actor && <p>توسط: {log.actor}</p>}
                        {log.assignees && <p>ارجاع به: {log.assignees}</p>}
                        {log.deadline && <p>مهلت: {formatJalaliDate(log.deadline)}</p>}
                    </div>
                )}
                {!!log.employee?.length && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10.5px] font-bold" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>
                            توسط:
                        </span>
                        {log.employee.map((id) => (
                            <EmployeeTag key={id} id={id} isDark={isDark} />
                        ))}
                    </div>
                )}

                {log.note && (
                    <div
                        className="mt-2.5 flex items-start gap-2 rounded-xl px-3 py-2.5"
                        style={{ background: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)" }}
                    >
                        <MessageSquareText size={13} className="mt-0.5 shrink-0" style={{ color: meta.color }} />
                        <p
                            className="text-[11.5px] font-semibold leading-6 whitespace-pre-wrap break-words"
                            style={{ color: isDark ? "#e5e7eb" : "#374151" }}
                        >
                            {log.note}
                        </p>
                    </div>
                )}

                {log.attachments?.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {log.attachments.map((a) => (
                            <button type="button" onClick={() => window.open(resolveFileUrl(a.file), "_blank", "noopener,noreferrer")}
                                key={a.id}
                                className="cursor-pointer flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10.5px] font-bold transition-colors"
                                style={{
                                    background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)",
                                    color: isDark ? "#a5b4fc" : "#6366f1",
                                }}
                            >
                                <Paperclip size={11} />
                                <span className="max-w-[140px] truncate">{a.original_file_name}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

const LOGS_PAGE_SIZE = 10;

export default function TaskLogsModal({ isOpen, onClose, taskId, archiveId, taskTitle, taskDescription, attachments }: Props) {
    const reduced = useReducedMotion() ?? false;
    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";

    
    const [logs, setLogs] = useState<TaskLog[]>([]);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    
    
    const [commentsState, setCommentsState] = useState<"loading" | "ready" | "error">("loading");
    const [revision, setRevision] = useState(0);
    const refreshHistory = () => setRevision(value => value + 1);
    const [comments, setComments] = useState<TaskComment[]>([]);

    useEffect(() => {
        if (!isOpen) return;
        let active = true;
        setPage(1); setLoading(true); setError(null); setLogs([]);
        const controller = new AbortController();
        const history = archiveId === undefined
            ? loadTaskHistory(taskId)
            : internalTasksApi.archiveDetail(archiveId, controller.signal).then(archiveHistory);
        history.then(rows => { if (active) setLogs(rows); })
            .catch(() => { if (active) setError("خطا در دریافت تاریخچه"); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; controller.abort(); };
    }, [isOpen, taskId, archiveId, revision]);

    useEffect(() => {
        if (!isOpen) return;
        setComments([]);
        if (archiveId !== undefined) {
            setCommentsState("ready");
            return;
        }
        setCommentsState("loading");
        let cancelled = false;
        tasksApi.comments(taskId)
            .then(res => { if (!cancelled) { setComments(res); setCommentsState("ready"); } })
            .catch(() => { if (!cancelled) setCommentsState("error"); });
        return () => { cancelled = true; };
    }, [isOpen, taskId, archiveId, revision]);

    const allItems = useMemo(() => {
        const items: Array<
            | { kind: "log"; created_at: string; log: TaskLog }
            | { kind: "comment"; created_at: string; comment: TaskComment }
        > = [
            ...logs.map((log) => ({ kind: "log" as const, created_at: log.created_at, log })),
            ...comments.map((comment) => ({ kind: "comment" as const, created_at: comment.created_at, comment })),
        ];
        return items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }, [logs, comments]);
    const timelineItems = allItems.slice((page - 1) * LOGS_PAGE_SIZE, page * LOGS_PAGE_SIZE);
    const totalPages = Math.ceil(allItems.length / LOGS_PAGE_SIZE);
    const loggedFiles = new Set(logs.flatMap(log => (log.attachments ?? []).map(a => a.file)));
    const standaloneFiles = attachments?.filter(a => !(a && typeof a === 'object' && 'file' in a && typeof a.file === 'string' && loggedFiles.has(a.file)));


    if (typeof document === "undefined") {
        return null;
    }

    return createPortal(
        <AnimatePresence>
{isOpen && (
            <div
                className="fixed inset-0 z-50 flex items-center justify-center px-4"
            >
                <Backdrop onClick={onClose} />
                <m.div
                    {...panelMotion(false, reduced)}
                    className="relative flex max-h-[85vh] w-full max-w-[460px] flex-col overflow-hidden rounded-3xl border"
                    style={{
                        background: isDark ? "#111827" : "#ffffff",
                        borderColor: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)",
                        boxShadow: "0 24px 64px rgba(0,0,0,0.28)",
                    }}
                    role="dialog" aria-modal="true" aria-label={`تاریخچه ${taskTitle}`}
                    dir="rtl"
                >
                    <div
                        className="flex shrink-0 items-center justify-between border-b px-5 py-4"
                        style={{ borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)" }}
                    >
                        <div className="flex min-w-0 items-center gap-3">
                            <div
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                                style={{ background: isDark ? "rgba(99,102,241,0.12)" : "rgba(99,102,241,0.08)" }}
                            >
                                <History size={15} className="text-indigo-500" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-[14px] font-extrabold text-gray-900 dark:text-white">
                                    {archiveId === undefined ? "تاریخچه و کامنت‌های تسک" : "تاریخچه درخواست داخلی"}
                                </h3>
                                <p className="mt-0.5 truncate text-[11px] text-gray-400 dark:text-gray-500">
                                    {taskTitle}
                                </p>
                                {archiveId === undefined && <TaskDescription taskId={taskId} text={taskDescription} />}
                            </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                            <button
                                type="button"
                                onClick={refreshHistory}
                                disabled={loading}
                                className={`flex h-8 w-8 items-center justify-center rounded-xl text-gray-400 transition-colors hover:text-gray-600 disabled:opacity-40 dark:hover:text-gray-300 `}
                                style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }}
                                title="بروزرسانی"
                            >
                                {loading ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                            </button>
                            <button
                                type="button"
                                aria-label="بستن تاریخچه"
                                onClick={onClose}
                                className="flex h-8 w-8 items-center justify-center rounded-xl text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-gray-300"
                                style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }}
                            >
                                <X size={15} />
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto px-5 py-5">
                        {!loading && !error && <TaskFileButtons attachments={standaloneFiles} />}
                        {commentsState === "error" && <p role="alert" className="mb-3 text-sm text-red-500">کامنت‌ها دریافت نشدند. <button type="button" className="underline" onClick={refreshHistory}>تلاش دوباره</button></p>}
                        {commentsState === "loading" && <p role="status" className="mb-3 text-sm">در حال دریافت کامنت‌ها…</p>}
                        {loading ? (
                            <ListSkeleton rows={4} />
                        ) : error ? (
                            <div className="flex flex-col items-center justify-center gap-3 py-16">
                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-500/10">
                                    <AlertCircle size={18} className="text-red-500" />
                                </div>
                                <p className="text-[12px] font-semibold text-red-500 dark:text-red-400">{error}</p>
                                <button
                                    type="button"
                                    onClick={refreshHistory}
                                    className="rounded-full bg-gray-100 px-4 py-2 text-[11.5px] font-bold text-gray-600 transition-colors hover:bg-gray-200 dark:bg-white/[0.06] dark:text-gray-300 dark:hover:bg-white/[0.1]"
                                >
                                    تلاش دوباره
                                </button>
                            </div>
                        ) : null}
                        {timelineItems.length === 0 ? (!loading && !error && commentsState === "ready" && (
                            <div className="flex flex-col items-center justify-center gap-3 py-16">
                                <ClipboardList size={26} className="text-gray-300 dark:text-gray-700" />
                                <p className="text-[12px] text-gray-400 dark:text-gray-600">
                                    هنوز اقدامی برای این تسک ثبت نشده
                                </p>
                            </div>
                        )) : (
                            <div className="flex flex-col">
                                {timelineItems.map((item, i) =>
                                    item.kind === "log" ? (
                                        <LogItem
                                            key={`log-${item.log.id}`}
                                            log={item.log}
                                            isLast={i === timelineItems.length - 1}
                                            isDark={isDark}
                                        />
                                    ) : (
                                        <div key={`comment-${item.comment.id}`} className="relative flex gap-3 pb-5">
                                            {i !== timelineItems.length - 1 && (
                                                <span
                                                    className="absolute right-[15px] top-8 bottom-0 w-px"
                                                    style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" }}
                                                />
                                            )}
                                            <div
                                                className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                                                style={{ background: "rgba(99,102,241,0.12)", color: "#6366f1", border: "1px solid rgba(99,102,241,0.25)" }}
                                            >
                                                <MessageSquareText size={14} />
                                            </div>
                                            <div
                                                className="min-w-0 flex-1 rounded-2xl p-3.5"
                                                style={{
                                                    background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                                                    border: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid rgba(0,0,0,0.05)",
                                                }}
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span
                                                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold"
                                                        style={{ background: "rgba(99,102,241,0.12)", color: "#6366f1" }}
                                                    >
                                                        یادداشت
                                                    </span>
                                                    <span className="text-[10.5px] font-semibold" style={{ color: isDark ? "#6b7280" : "#9ca3af" }}>
                                                        {formatJalaliDate(item.comment.created_at)}
                                                    </span>
                                                </div>
                                                <div className="mt-2 flex flex-wrap items-center gap-2 text-[10.5px] font-bold" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>
                                                    <span>{item.comment.user_name}</span>
                                                    {item.comment.department_name && (
                                                        <span className="rounded-lg px-2 py-0.5" style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }}>
                                                            {item.comment.department_name}
                                                        </span>
                                                    )}
                                                    {item.comment.step_name && (
                                                        <span className="rounded-lg px-2 py-0.5" style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }}>
                                                            {item.comment.step_name}
                                                        </span>
                                                    )}
                                                </div>
                                                <p
                                                    className="mt-2 text-[11.5px] font-semibold leading-6 whitespace-pre-wrap break-words"
                                                    style={{ color: isDark ? "#e5e7eb" : "#374151" }}
                                                >
                                                    {item.comment.text}
                                                </p>
                                            </div>
                                        </div>
                                    )
                                )}
                                {totalPages > 1 && (
                                    <Pagination compact page={page} totalPages={totalPages} onChange={setPage} />
                                )}
                            </div>
                        )}
                    </div>
                </m.div>
            </div>
        )}
</AnimatePresence>,
        document.body
    );
}