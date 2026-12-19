"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTheme } from "next-themes";
import { AlertCircle, ClipboardList, History, MessageSquareText, RefreshCw } from "lucide-react";
import { Spinner } from "@/components/ui/Spinner";
import { ListSkeleton } from "@/components/ui/skeletons";
import Pagination from "@/components/ui/Pagination";
import { tasksApi } from "@/lib/api";
import { loadTaskHistory } from "@/components/tasks/taskHistory";
import { LogItem, formatJalaliDate, type TaskLog } from "@/components/user/tasks/TaskLogsModal";
import type { TaskComment } from "@/types/task";
import { FilterChips } from "./JourneyParts";

const PAGE_SIZE = 10;

type Row =
    | { kind: "log"; at: string; log: TaskLog }
    | { kind: "comment"; at: string; comment: TaskComment };

type Filter = "all" | "log" | "comment";

/** Same card as the comment rows in the «تاریخچه و کامنت‌های تسک» modal on /user/processes. */
function CommentItem({ comment, isLast, isDark }: { comment: TaskComment; isLast: boolean; isDark: boolean }) {
    const chip = { background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" };
    return (
        <div className="relative flex gap-3 pb-5 last:pb-0">
            {!isLast && <span className="absolute bottom-0 right-[15px] top-8 w-px" style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" }} />}
            <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(99,102,241,0.12)", color: "#6366f1", border: "1px solid rgba(99,102,241,0.25)" }}>
                <MessageSquareText size={14} />
            </div>
            <div
                className="min-w-0 flex-1 rounded-2xl p-3.5"
                style={{ background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)", border: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid rgba(0,0,0,0.05)" }}
            >
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold" style={{ background: "rgba(99,102,241,0.12)", color: "#6366f1" }}>یادداشت</span>
                    <time dateTime={comment.created_at} className="text-[10.5px] font-semibold text-gray-600 dark:text-gray-300">{formatJalaliDate(comment.created_at) || "زمان ثبت نشده"}</time>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[10.5px] font-bold" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>
                    <span>{comment.user_name}</span>
                    {comment.department_name && <span className="rounded-lg px-2 py-0.5" style={chip}>{comment.department_name}</span>}
                    {comment.step_name && <span className="rounded-lg px-2 py-0.5" style={chip}>{comment.step_name}</span>}
                </div>
                <p className="mt-2 whitespace-pre-wrap break-words text-[11.5px] font-semibold leading-6" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>{comment.text}</p>
            </div>
        </div>
    );
}

/**
 * Per-task history for the customer journey page: everything that happened to one task
 * (step changes, transfers, final result, notes, attachments) plus the comments people wrote,
 * newest first, each with who / what / Jalali date and time. It loads from the same endpoints
 * as the process-page history modal, so both places always agree.
 */
export default function TaskHistoryPanel({ taskId }: { taskId: number }) {
    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";

    const [logs, setLogs] = useState<TaskLog[]>([]);
    const [comments, setComments] = useState<TaskComment[]>([]);
    const [loading, setLoading] = useState(true);
    const [logsFailed, setLogsFailed] = useState(false);
    const [commentsFailed, setCommentsFailed] = useState(false);
    const [revision, setRevision] = useState(0);
    const [filter, setFilter] = useState<Filter>("all");
    const [page, setPage] = useState(1);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setLogsFailed(false);
        setCommentsFailed(false);
        Promise.allSettled([loadTaskHistory(taskId), tasksApi.comments(taskId)]).then(([history, remarks]) => {
            if (!active) return;
            if (history.status === "fulfilled") setLogs(history.value as unknown as TaskLog[]);
            else setLogsFailed(true);
            if (remarks.status === "fulfilled") setComments(remarks.value);
            else setCommentsFailed(true);
            setLoading(false);
        });
        return () => { active = false; };
    }, [taskId, revision]);

    const refresh = useCallback(() => { setPage(1); setRevision((v) => v + 1); }, []);

    const rows = useMemo<Row[]>(() => {
        const all: Row[] = [
            ...logs.map((log) => ({ kind: "log" as const, at: log.created_at, log })),
            ...comments.map((comment) => ({ kind: "comment" as const, at: comment.created_at, comment })),
        ];
        return all.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
    }, [logs, comments]);

    const shown = filter === "all" ? rows : rows.filter((r) => r.kind === filter);
    const totalPages = Math.ceil(shown.length / PAGE_SIZE);
    const pageRows = shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    const failedBoth = logsFailed && commentsFailed;

    return (
        <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[12px] font-extrabold text-gray-700 dark:text-gray-200">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/[0.08] dark:bg-indigo-500/[0.14]"><History size={13} className="text-indigo-500" /></span>
                    تاریخچه و کامنت‌های وظیفه
                    {!loading && <span className="rounded-md bg-gray-100 px-1.5 text-[10px] tabular-nums text-gray-500 dark:bg-white/10">{rows.length.toLocaleString("fa-IR")}</span>}
                </div>
                <div className="flex items-center gap-2">
                    {!loading && rows.length > 0 && (
                        <FilterChips
                            value={filter}
                            onChange={(v) => { setFilter(v); setPage(1); }}
                            options={[
                                { id: "all", label: "همه", count: rows.length },
                                { id: "log", label: "اقدام‌ها", count: logs.length },
                                { id: "comment", label: "کامنت‌ها", count: comments.length },
                            ]}
                        />
                    )}
                    <button type="button" onClick={refresh} disabled={loading} title="بروزرسانی" aria-label="بروزرسانی تاریخچه" className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.04] text-gray-400 transition-colors hover:text-gray-600 disabled:opacity-40 dark:bg-white/5 dark:hover:text-gray-300">
                        {loading ? <Spinner size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                    </button>
                </div>
            </div>

            {(logsFailed || commentsFailed) && !failedBoth && (
                <p role="alert" className="mb-3 flex items-center gap-1.5 text-[11.5px] font-bold text-amber-600 dark:text-amber-400">
                    <AlertCircle size={13} />{logsFailed ? "اقدام‌های وظیفه" : "کامنت‌ها"} دریافت نشد؛ بقیه نمایش داده می‌شود.
                    <button type="button" onClick={refresh} className="underline">تلاش دوباره</button>
                </p>
            )}

            {loading ? (
                <ListSkeleton rows={3} />
            ) : failedBoth ? (
                <div className="flex flex-col items-center justify-center gap-3 py-10">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-500/10"><AlertCircle size={18} className="text-red-500" /></div>
                    <p className="text-[12px] font-semibold text-red-500 dark:text-red-400">خطا در دریافت تاریخچه</p>
                    <button type="button" onClick={refresh} className="rounded-full bg-gray-100 px-4 py-2 text-[11.5px] font-bold text-gray-600 transition-colors hover:bg-gray-200 dark:bg-white/[0.06] dark:text-gray-300 dark:hover:bg-white/10">تلاش دوباره</button>
                </div>
            ) : pageRows.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 py-10">
                    <ClipboardList size={26} className="text-gray-300 dark:text-gray-700" />
                    <p className="text-[12px] text-gray-400 dark:text-gray-600">{rows.length ? "موردی با این فیلتر پیدا نشد" : "هنوز اقدامی برای این وظیفه ثبت نشده"}</p>
                </div>
            ) : (
                <div className="flex flex-col">
                    {pageRows.map((row, i) => {
                        const isLast = i === pageRows.length - 1;
                        return row.kind === "log"
                            ? <LogItem key={`log-${row.log.id}`} log={row.log} isLast={isLast} isDark={isDark} />
                            : <CommentItem key={`comment-${row.comment.id}`} comment={row.comment} isLast={isLast} isDark={isDark} />;
                    })}
                    {totalPages > 1 && <Pagination compact page={page} totalPages={totalPages} onChange={setPage} />}
                </div>
            )}
        </div>
    );
}
