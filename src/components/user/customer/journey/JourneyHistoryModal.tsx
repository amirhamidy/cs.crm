"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { History } from "lucide-react";
import { ListSkeleton } from "@/components/ui/skeletons";
import Pagination from "@/components/ui/Pagination";
import { LogItem } from "@/components/user/tasks/TaskLogsModal";
import type { JourneyTask } from "@/types/customerJourney";
import JourneyModalShell, { ModalEmpty, ModalFailed } from "./JourneyModalShell";
import type { TaskActivity } from "./TaskHistoryPanel";
import { fmtNum, fmtRelative } from "./journeyUtils";

const PAGE_SIZE = 8;
const TONE = "#6366f1";

/** مودال ۱ — تاریخچه‌ی اقدام‌های وظیفه (پیشروی، بازگشت، انتقال، نتیجه …)، جدیدترین بالا. */
export default function JourneyHistoryModal({ open, onClose, task, accent, activity }: {
  open: boolean; onClose: () => void; task: JourneyTask; accent: string; activity: TaskActivity;
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [page, setPage] = useState(1);
  useEffect(() => { if (open) setPage(1); }, [open]);

  const { logs, loading, loaded, logsFailed, refresh } = activity;
  const totalPages = Math.ceil(logs.length / PAGE_SIZE);
  const rows = logs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const subtitle = loaded && !logsFailed
    ? `${fmtNum(logs.length)} اقدام${logs[0] ? ` · آخرین ${fmtRelative(logs[0].created_at)}` : ""}`
    : "در حال دریافت…";

  return (
    <JourneyModalShell open={open} onClose={onClose} tone={TONE} icon={History} title="تاریخچه اقدام‌ها" subtitle={subtitle} task={task} accent={accent} showSteps onRefresh={refresh} refreshing={loading}>
      {loading && !loaded ? <ListSkeleton rows={4} />
        : logsFailed ? <ModalFailed text="خطا در دریافت تاریخچه" onRetry={refresh} />
        : !logs.length ? <ModalEmpty icon={History} tone={TONE} text="هنوز اقدامی برای این وظیفه ثبت نشده" hint="پیشروی، بازگشت، انتقال و نتیجه‌ی وظیفه این‌جا ثبت می‌شود." />
        : (
          <div className="flex flex-col">
            {rows.map((log, i) => <LogItem key={`log-${log.id}`} log={log} isLast={i === rows.length - 1} isDark={isDark} />)}
            {totalPages > 1 && <Pagination compact page={page} totalPages={totalPages} onChange={setPage} />}
          </div>
        )}
    </JourneyModalShell>
  );
}
