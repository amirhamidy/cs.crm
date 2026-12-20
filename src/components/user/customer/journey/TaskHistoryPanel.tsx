"use client";

import { useCallback, useEffect, useState } from "react";
import { History, MessageSquareText } from "lucide-react";
import { useTheme } from "next-themes";
import { tasksApi } from "@/lib/api";
import { loadTaskHistory } from "@/components/tasks/taskHistory";
import { formatJalaliDate, LogItem, type TaskLog } from "@/components/user/tasks/TaskLogsModal";
import type { TaskComment } from "@/types/task";
import type { JourneyComment, JourneyFile, JourneyTask } from "@/types/customerJourney";

const ts = (v?: string) => (v ? new Date(v).getTime() || 0 : 0);

/**
 * One fetch per task, shared by every tab of the task modal.
 * Same endpoints as the history modal on /user/processes, so both places always agree.
 * Nothing is requested until `enabled` turns true (cards stay cheap until someone opens them).
 */
export function useTaskActivity(taskId: number, enabled: boolean) {
  const [logs, setLogs] = useState<TaskLog[]>([]);
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [logsFailed, setLogsFailed] = useState(false);
  const [commentsFailed, setCommentsFailed] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setLoading(true);
    setLogsFailed(false);
    setCommentsFailed(false);
    Promise.allSettled([loadTaskHistory(taskId), tasksApi.comments(taskId)]).then(([history, remarks]) => {
      if (!active) return;
      if (history.status === "fulfilled") setLogs((history.value as unknown as TaskLog[]).slice().sort((a, b) => ts(b.created_at) - ts(a.created_at)));
      else setLogsFailed(true);
      if (remarks.status === "fulfilled") setComments(remarks.value.slice().sort((a, b) => ts(b.created_at) - ts(a.created_at)));
      else setCommentsFailed(true);
      setLoading(false);
      setLoaded(true);
    });
    return () => { active = false; };
  }, [taskId, enabled, revision]);

  const refresh = useCallback(() => setRevision((v) => v + 1), []);
  return { logs, comments, loading, loaded, logsFailed, commentsFailed, refresh };
}

export type TaskActivity = ReturnType<typeof useTaskActivity>;

/** Counts shown on the card buttons and the modal tabs: live numbers once loaded, journey numbers before that. */
export function activityCounts(task: JourneyTask, activity: TaskActivity, comments: JourneyComment[], files: JourneyFile[]) {
  return {
    actions: activity.loaded && !activity.logsFailed ? activity.logs.length : task.path?.history?.length ?? 0,
    comments: activity.loaded && !activity.commentsFailed ? activity.comments.length : comments.length,
    files: files.length,
  };
}

/** Same card as the comment rows in the «تاریخچه و کامنت‌های تسک» modal on /user/processes. */
export function CommentItem({ comment, isLast, isDark }: { comment: TaskComment; isLast: boolean; isDark: boolean }) {
  const chip = { background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" };
  return (
    <div className="relative flex gap-3 pb-5 last:pb-0">
      {!isLast && <span className="absolute bottom-0 right-[15px] top-8 w-px" style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" }} />}
      <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(245,158,11,0.12)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.28)" }}>
        <MessageSquareText size={14} />
      </div>
      <div className="min-w-0 flex-1 rounded-2xl p-3.5" style={{ background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)", border: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid rgba(0,0,0,0.05)" }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold" style={{ background: "rgba(245,158,11,0.12)", color: "#d97706" }}>یادداشت {comment.user_name}</span>
          <time dateTime={comment.created_at} className="text-[10.5px] font-semibold text-gray-600 dark:text-gray-300">{formatJalaliDate(comment.created_at) || "زمان ثبت نشده"}</time>
        </div>
        {(comment.department_name || comment.step_name) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold" style={{ color: isDark ? "#9ca3af" : "#6b7280" }}>
            <span>ثبت‌شده در:</span>
            {comment.department_name && <span className="rounded-lg px-2 py-0.5" style={chip}>{comment.department_name}</span>}
            {comment.step_name && <span className="rounded-lg px-2 py-0.5" style={chip}>مرحله {comment.step_name}</span>}
          </div>
        )}
        <p className="mt-2 whitespace-pre-wrap break-words text-[11.5px] font-semibold leading-6" style={{ color: isDark ? "#e5e7eb" : "#374151" }}>{comment.text}</p>
      </div>
    </div>
  );
}


/** Compact activity history embedded in the customer journey task details. */
export default function TaskHistoryPanel({ taskId }: { taskId: number }) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const activity = useTaskActivity(taskId, true);

  return (
    <section>
      <div className="mb-3 flex items-center gap-2">
        <History size={14} className="text-indigo-500" />
        <h3 className="text-[11.5px] font-extrabold text-gray-800 dark:text-gray-100">تاریخچه و یادداشت‌های وظیفه</h3>
      </div>

      {activity.loading && (
        <p className="py-4 text-center text-[11px] font-semibold text-gray-400">در حال دریافت تاریخچه...</p>
      )}

      {!activity.loading && activity.logsFailed && activity.commentsFailed && (
        <p className="py-4 text-center text-[11px] font-semibold text-rose-500">دریافت تاریخچه وظیفه انجام نشد.</p>
      )}

      {!activity.loading && (
        <div className="space-y-3">
          {!activity.logsFailed && activity.logs.map((log, index) => (
            <LogItem key={log.id} log={log} isLast={index === activity.logs.length - 1 && activity.comments.length === 0} isDark={isDark} />
          ))}
          {!activity.commentsFailed && activity.comments.map((comment, index) => (
            <CommentItem key={comment.id} comment={comment} isLast={index === activity.comments.length - 1} isDark={isDark} />
          ))}
          {activity.loaded && !activity.logs.length && !activity.comments.length && (
            <p className="py-4 text-center text-[11px] font-semibold text-gray-400">هنوز تاریخچه یا یادداشتی ثبت نشده است.</p>
          )}
        </div>
      )}
    </section>
  );
}
