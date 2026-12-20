"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { MessageSquareText, Search } from "lucide-react";
import { ListSkeleton } from "@/components/ui/skeletons";
import Pagination from "@/components/ui/Pagination";
import type { JourneyTask } from "@/types/customerJourney";
import JourneyModalShell, { ModalEmpty, ModalFailed } from "./JourneyModalShell";
import { CommentItem, type TaskActivity } from "./TaskHistoryPanel";
import { fmtNum, fmtRelative } from "./journeyUtils";

const PAGE_SIZE = 8;
const SEARCH_FROM = 8; // کادر جستجو فقط وقتی یادداشت‌ها زیاد شدند دیده می‌شود
const TONE = "#f59e0b";

/** مودال ۲ — یادداشت‌ها و کامنت‌های همین وظیفه، جدیدترین بالا. */
export default function JourneyNotesModal({ open, onClose, task, accent, activity }: {
  open: boolean; onClose: () => void; task: JourneyTask; accent: string; activity: TaskActivity;
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  useEffect(() => { if (open) { setPage(1); setQ(""); } }, [open]);
  useEffect(() => setPage(1), [q]);

  const { comments, loading, loaded, commentsFailed, refresh } = activity;
  const needle = q.trim();
  const shown = needle ? comments.filter((c) => [c.text, c.user_name, c.step_name, c.department_name].some((v) => (v || "").includes(needle))) : comments;
  const totalPages = Math.ceil(shown.length / PAGE_SIZE);
  const rows = shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const subtitle = loaded && !commentsFailed
    ? `${fmtNum(comments.length)} یادداشت${comments[0] ? ` · آخرین ${fmtRelative(comments[0].created_at)}` : ""}`
    : "در حال دریافت…";

  return (
    <JourneyModalShell open={open} onClose={onClose} tone={TONE} icon={MessageSquareText} title="یادداشت‌ها و کامنت‌ها" subtitle={subtitle} task={task} accent={accent} onRefresh={refresh} refreshing={loading}>
      {loading && !loaded ? <ListSkeleton rows={4} />
        : commentsFailed ? <ModalFailed text="خطا در دریافت یادداشت‌ها" onRetry={refresh} />
        : !comments.length ? <ModalEmpty icon={MessageSquareText} tone={TONE} text="هنوز یادداشتی روی این وظیفه ثبت نشده" hint="نظرها و یادداشت‌های همکاران روی همین وظیفه این‌جا دیده می‌شود." />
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
                {rows.map((c, i) => <CommentItem key={`comment-${c.id}`} comment={c} isLast={i === rows.length - 1} isDark={isDark} />)}
              </div>
            )}
            {totalPages > 1 && <Pagination compact page={page} totalPages={totalPages} onChange={setPage} />}
          </div>
        )}
    </JourneyModalShell>
  );
}
