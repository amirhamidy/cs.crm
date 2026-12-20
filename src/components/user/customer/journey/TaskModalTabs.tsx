"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AlertCircle, ArrowDownToLine, ClipboardList, FileText, History, Image as ImageIcon, MessageSquareText, Paperclip, Search } from "lucide-react";
import { ListSkeleton } from "@/components/ui/skeletons";
import Pagination from "@/components/ui/Pagination";
import { LogItem } from "@/components/user/tasks/TaskLogsModal";
import { resolveMediaUrl } from "@/lib/media";
import type { JourneyFile } from "@/types/customerJourney";
import { Chip, FilterChips, MUTED } from "./JourneyParts";
import { CommentItem, type TaskActivity } from "./TaskHistoryPanel";
import { fileKind, fmtDateTime, fmtNum, fmtSize, personText } from "./journeyUtils";

const PAGE_SIZE = 8;

/* ───────── shared bits ───────── */

function StickyBar({ children }: { children: ReactNode }) {
  return <div className="sticky top-0 z-10 -mx-4 mb-4 flex flex-wrap items-center gap-2 bg-white/90 px-4 py-2.5 backdrop-blur-md dark:bg-[#111827]/90 sm:-mx-6 sm:px-6">{children}</div>;
}

function Failed({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-500/10"><AlertCircle size={20} className="text-red-500" /></div>
      <p className="text-[12.5px] font-semibold text-red-500 dark:text-red-400">{text}</p>
      <button type="button" onClick={onRetry} className="rounded-full bg-gray-100 px-4 py-2 text-[11.5px] font-bold text-gray-600 transition-colors hover:bg-gray-200 dark:bg-white/[0.06] dark:text-gray-300 dark:hover:bg-white/10">تلاش دوباره</button>
    </div>
  );
}

function Blank({ icon: Icon = ClipboardList, text, hint }: { icon?: typeof ClipboardList; text: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-3xl bg-gray-100 dark:bg-white/[0.04]"><Icon size={24} className="text-gray-300 dark:text-gray-600" /></span>
      <p className="text-[12.5px] font-bold text-gray-500 dark:text-gray-400">{text}</p>
      {hint && <p className={`max-w-xs text-[11px] leading-5 ${MUTED}`}>{hint}</p>}
    </div>
  );
}

const inputCls = "h-10 w-full rounded-2xl border-0 bg-slate-900/5 pl-3 pr-9 text-[12.5px] text-gray-900 outline-none placeholder:text-gray-400 dark:bg-white/5 dark:text-gray-200 sm:w-72";

/* ───────── اقدام‌ها ───────── */

type ActionGroup = "move" | "result" | "other";
const GROUP: Record<string, ActionGroup> = {
  advanced: "move", reverted: "move", transferred: "move",
  sold: "result", unsold: "result", completed: "result", uncompleted: "result", cancelled: "result", uncancelled: "result",
};
const groupOf = (action: string): ActionGroup => GROUP[action] ?? "other";

export function TaskActionsTab({ activity, isDark }: { activity: TaskActivity; isDark: boolean }) {
  const { logs, loading, loaded, logsFailed, refresh } = activity;
  const [filter, setFilter] = useState<"all" | ActionGroup>("all");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [filter]);

  const counts = useMemo(() => {
    const c = { move: 0, result: 0, other: 0 };
    logs.forEach((l) => { c[groupOf(l.action)] += 1; });
    return c;
  }, [logs]);
  const shown = filter === "all" ? logs : logs.filter((l) => groupOf(l.action) === filter);
  const totalPages = Math.ceil(shown.length / PAGE_SIZE);
  const rows = shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (loading && !loaded) return <ListSkeleton rows={4} />;
  if (logsFailed) return <Failed text="خطا در دریافت اقدام‌ها" onRetry={refresh} />;
  if (!logs.length) return <Blank icon={History} text="هنوز اقدامی برای این وظیفه ثبت نشده" hint="پیشروی، بازگشت، انتقال و نتیجه‌ی وظیفه این‌جا ثبت می‌شود." />;

  return (
    <div>
      <StickyBar>
        <FilterChips value={filter} onChange={setFilter} options={[
          { id: "all", label: "همه اقدام‌ها", count: logs.length },
          ...(counts.move ? [{ id: "move" as const, label: "حرکت بین مراحل", count: counts.move, color: "#6366f1" }] : []),
          ...(counts.result ? [{ id: "result" as const, label: "نتیجه‌گیری", count: counts.result, color: "#10b981" }] : []),
          ...(counts.other ? [{ id: "other" as const, label: "سایر", count: counts.other, color: "#9ca3af" }] : []),
        ]} />
        <span className={`mr-auto text-[11px] ${MUTED}`}>جدیدترین در بالا</span>
      </StickyBar>
      <div className="flex flex-col">
        {rows.map((log, i) => <LogItem key={`log-${log.id}`} log={log} isLast={i === rows.length - 1} isDark={isDark} />)}
      </div>
      {totalPages > 1 && <Pagination compact page={page} totalPages={totalPages} onChange={setPage} />}
    </div>
  );
}

/* ───────── یادداشت‌ها ───────── */

export function TaskCommentsTab({ activity, isDark }: { activity: TaskActivity; isDark: boolean }) {
  const { comments, loading, loaded, commentsFailed, refresh } = activity;
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [q]);

  const needle = q.trim();
  const shown = needle ? comments.filter((c) => [c.text, c.user_name, c.step_name, c.department_name].some((v) => (v || "").includes(needle))) : comments;
  const totalPages = Math.ceil(shown.length / PAGE_SIZE);
  const rows = shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (loading && !loaded) return <ListSkeleton rows={4} />;
  if (commentsFailed) return <Failed text="خطا در دریافت یادداشت‌ها" onRetry={refresh} />;
  if (!comments.length) return <Blank icon={MessageSquareText} text="هنوز یادداشتی روی این وظیفه ثبت نشده" hint="نظرها و یادداشت‌های همکاران روی همین وظیفه این‌جا دیده می‌شود." />;

  return (
    <div>
      <StickyBar>
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو در متن و نام کارمند…" className={inputCls} />
        </div>
        <span className={`mr-auto text-[11px] ${MUTED}`}>{fmtNum(shown.length)} از {fmtNum(comments.length)} یادداشت</span>
      </StickyBar>
      {!rows.length ? <Blank icon={Search} text="یادداشتی با این جستجو پیدا نشد." /> : (
        <div className="flex flex-col">
          {rows.map((c, i) => <CommentItem key={`comment-${c.id}`} comment={c} isLast={i === rows.length - 1} isDark={isDark} />)}
        </div>
      )}
      {totalPages > 1 && <Pagination compact page={page} totalPages={totalPages} onChange={setPage} />}
    </div>
  );
}

/* ───────── فایل‌ها ───────── */

export function TaskFilesTab({ files }: { files: JourneyFile[] }) {
  const [type, setType] = useState<"all" | "images" | "docs">("all");
  const isImg = (f: JourneyFile) => fileKind(f.extension, f.is_image).label === "تصویر";
  const shown = files.filter((f) => type === "all" || (type === "images" ? isImg(f) : !isImg(f)));
  const total = files.reduce((s, f) => s + (f.size || 0), 0);

  if (!files.length) return <Blank icon={Paperclip} text="فایلی برای این وظیفه ثبت نشده است." hint="پیوست‌های وظیفه و مراحل آن این‌جا نمایش داده می‌شود." />;

  return (
    <div>
      <StickyBar>
        <FilterChips value={type} onChange={setType} options={[
          { id: "all", label: "همه", count: files.length },
          { id: "images", label: "تصاویر", count: files.filter(isImg).length, color: "#ec4899" },
          { id: "docs", label: "اسناد", count: files.filter((f) => !isImg(f)).length, color: "#3b82f6" },
        ]} />
        <span className={`mr-auto text-[11px] ${MUTED}`}>{fmtNum(files.length)} فایل · {fmtSize(total)}</span>
      </StickyBar>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((f) => {
          const k = fileKind(f.extension, f.is_image);
          const url = resolveMediaUrl(f.download_url);
          return (
            <article key={f.id} className="flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white dark:border-white/[0.06] dark:bg-white/[0.025]">
              <div className="flex h-28 items-center justify-center overflow-hidden" style={{ backgroundColor: `${k.color}10` }}>
                {f.is_image && url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={url} alt={f.name || "پیش‌نمایش فایل"} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex flex-col items-center gap-1" style={{ color: k.color }}>
                    {k.label === "تصویر" ? <ImageIcon size={26} /> : <FileText size={26} />}
                    <span className="text-[11px] font-extrabold">{k.label}</span>
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-1.5 p-3">
                <div className="truncate text-[12px] font-extrabold text-gray-800 dark:text-gray-100" title={f.name}>{f.name || `فایل #${f.id}`}</div>
                <div className={`text-[10.5px] ${MUTED}`}>{fmtSize(f.size)} · {fmtDateTime(f.created_at)}</div>
                <div className={`text-[10.5px] ${MUTED}`}>توسط {personText(f.uploaded_by)}</div>
                <div className="flex flex-wrap gap-1">
                  {f.step_name && <Chip>{`مرحله ${f.step_name}`}</Chip>}
                  <Chip>{f.origin === "step_log" ? "پیوست مرحله" : "پیوست وظیفه"}</Chip>
                </div>
                {url ? (
                  <a href={url} target="_blank" rel="noopener noreferrer" download className="mt-auto flex items-center justify-center gap-1.5 rounded-xl bg-indigo-500/10 py-2 text-[11.5px] font-extrabold text-indigo-600 transition-colors hover:bg-indigo-600 hover:text-white dark:text-indigo-300">
                    <ArrowDownToLine size={13} />دریافت فایل
                  </a>
                ) : <span className={`mt-auto py-2 text-center text-[11px] ${MUTED}`}>لینک دانلود موجود نیست</span>}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
