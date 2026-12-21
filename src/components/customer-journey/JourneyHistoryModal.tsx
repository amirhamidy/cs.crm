"use client";

import { useContext, useEffect, useState } from "react";
import { History } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import type { JourneyTask } from "./journeyView";
import JourneyModalShell, { ModalEmpty } from "./JourneyModalShell";
import { JourneyRefresh, LogItem } from "./TaskHistoryPanel";
import { fmtNum, fmtRelative } from "./journeyUtils";

const PAGE_SIZE = 8;
const TONE = "#6366f1";

export default function JourneyHistoryModal({ open, onClose, task, accent }: {
  open: boolean; onClose: () => void; task: JourneyTask; accent: string;
}) {
  const { refresh, refreshing } = useContext(JourneyRefresh);
  const [page, setPage] = useState(1);
  useEffect(() => { if (open) setPage(1); }, [open]);
  const logs = task.path.history;
  const totalPages = Math.ceil(logs.length / PAGE_SIZE);
  const current = Math.min(page, Math.max(1, totalPages));
  const rows = logs.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const subtitle = `${fmtNum(logs.length)} اقدام${logs[0] ? ` · آخرین ${fmtRelative(logs[0].created_at)}` : ""}`;

  return (
    <JourneyModalShell open={open} onClose={onClose} tone={TONE} icon={History} title="تاریخچه اقدام‌ها" subtitle={subtitle} task={task} accent={accent} showSteps onRefresh={refresh} refreshing={refreshing}>
      {!logs.length ? <ModalEmpty icon={History} tone={TONE} text="هنوز اقدامی برای این وظیفه ثبت نشده" hint="پیشروی، بازگشت، انتقال و نتیجه‌ی وظیفه این‌جا ثبت می‌شود." /> : (
        <>
          <div className="flex flex-col">{rows.map(log => <LogItem key={log.id} log={log} />)}</div>
          {totalPages > 1 && <Pagination compact page={current} totalPages={totalPages} onChange={setPage} />}
        </>
      )}
    </JourneyModalShell>
  );
}
