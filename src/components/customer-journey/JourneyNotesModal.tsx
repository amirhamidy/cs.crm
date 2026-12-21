"use client";

import { useContext, useEffect, useState } from "react";
import { MessageSquareText, Search } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import type { JourneyComment, JourneyTask } from "./journeyView";
import JourneyModalShell, { ModalEmpty } from "./JourneyModalShell";
import { CommentItem, JourneyRefresh } from "./TaskHistoryPanel";
import { fmtNum, fmtRelative } from "./journeyUtils";

const PAGE_SIZE = 8;
const SEARCH_FROM = 8; // کادر جستجو فقط وقتی یادداشت‌ها زیاد شدند دیده می‌شود
const TONE = "#f59e0b";

/** مودال ۲ — یادداشت‌ها و کامنت‌های همین وظیفه، جدیدترین بالا. */
export default function JourneyNotesModal({ open, onClose, task, accent, comments }: {
  open: boolean; onClose: () => void; task: JourneyTask; accent: string; comments: JourneyComment[];
}) {
  const { refresh, refreshing } = useContext(JourneyRefresh);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  useEffect(() => { if (open) { setPage(1); setQ(""); } }, [open]);
  useEffect(() => setPage(1), [q]);

  const needle = comments.length >= SEARCH_FROM ? q.trim() : "";
  const shown = needle ? comments.filter((c) => [c.text, c.by, c.step_name, c.department_name].some((v) => (v || "").includes(needle))) : comments;
  const totalPages = Math.ceil(shown.length / PAGE_SIZE);
  const current = Math.min(page, Math.max(1, totalPages));
  const rows = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const subtitle = `${fmtNum(comments.length)} یادداشت${comments[0] ? ` · آخرین ${fmtRelative(comments[0].created_at)}` : ""}`;

  return (
    <JourneyModalShell open={open} onClose={onClose} tone={TONE} icon={MessageSquareText} title="یادداشت‌ها و کامنت‌ها" subtitle={subtitle} task={task} accent={accent} onRefresh={refresh} refreshing={refreshing}>
      {!comments.length ? <ModalEmpty icon={MessageSquareText} tone={TONE} text="هنوز یادداشتی روی این وظیفه ثبت نشده" hint="نظرها و یادداشت‌های همکاران روی همین وظیفه این‌جا دیده می‌شود." />
        : (
          <div>
            {comments.length >= SEARCH_FROM && (
              <div className="relative mb-4">
                <Search size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو در متن و نام کارمند…" className="h-10 w-full rounded-2xl border-0 bg-slate-900/5 pl-3 pr-9 text-[12.5px] text-gray-900 outline-none placeholder:text-gray-400 dark:bg-white/5 dark:text-gray-200" />
              </div>
            )}
            {!rows.length ? <p className="py-10 text-center text-[12px] text-gray-400">یادداشتی با این جستجو پیدا نشد.</p> : (
              <div className="flex flex-col">
                {rows.map(c => <CommentItem key={c.id} comment={c} />)}
              </div>
            )}
            {totalPages > 1 && <Pagination compact page={current} totalPages={totalPages} onChange={setPage} />}
          </div>
        )}
    </JourneyModalShell>
  );
}
