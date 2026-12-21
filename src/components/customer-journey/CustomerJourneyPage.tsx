"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { customerJourneyApi, JourneyError } from "@/lib/api/customerJourney";
import { normalizeByStatus } from "./format";
import { JourneyRefresh } from "./TaskHistoryPanel";
import {
  Activity, AlertCircle, ArrowRight, Building2, Clock, FolderOpen, MapPin, MessageSquareText, Paperclip, Phone, RefreshCw, Route, Star, UserRound, Workflow,
} from "lucide-react";
import { Spinner } from "./overlay/Spinner";
import { journeyView, type CustomerJourney } from "./journeyView";

export interface JumpTarget { kind: "case" | "task" | "order"; id: number; caseId?: number }
import { Avatar, Chip, MUTED, PANEL, Section, StatTile, Stars } from "./JourneyParts";
import { CasesTab, CommentsTab, FilesTab, RoadmapTab, ScoresTab, TimelineTab } from "./JourneyTabs";
import {
  STATUS, accentFor, deptAccent, deptName, flattenTasks, fmtDateTime, fmtNum, fmtRelative, stepProgress, taskStatus, type StatusKey,
} from "./journeyUtils";

type TabId = "timeline" | "roadmap" | "cases" | "comments" | "files" | "scores";
const TAB_IDS: TabId[] = ["timeline", "roadmap", "cases", "comments", "files", "scores"];

const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="min-w-0">
    <div className={`text-[10.5px] font-bold ${MUTED}`}>{label}</div>
    <div className="mt-0.5 break-words text-[12px] font-extrabold text-gray-800 dark:text-gray-100">{children || "—"}</div>
  </div>
);

/* ───────── loading skeleton ───────── */

function JourneySkeleton() {
  const block = "animate-pulse rounded-2xl bg-gray-100 dark:bg-white/[0.05]";
  return (
    <div className="flex flex-col gap-4" dir="rtl" aria-busy="true">
      <div className="flex items-center gap-3"><div className={`${block} h-8 w-8`} /><div className={`${block} h-11 w-11`} /><div className="space-y-2"><div className={`${block} h-4 w-40`} /><div className={`${block} h-3 w-64`} /></div></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{Array.from({ length: 5 }).map((_, i) => <div key={i} className={`${block} h-[74px]`} />)}</div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-3"><div className={`${block} h-11`} /><div className={`${block} h-40`} /><div className={`${block} h-40`} /><div className={`${block} h-40`} /></div>
        <div className="space-y-3"><div className={`${block} h-56`} /><div className={`${block} h-36`} /></div>
      </div>
    </div>
  );
}

/* ───────── aside ───────── */

function StatusBar({ counts, total }: { counts: Record<string, number>; total: number }) {
  const keys = (Object.keys(STATUS) as StatusKey[]).filter((k) => counts[k]);
  if (!total || !keys.length) return <p className={`text-[11.5px] ${MUTED}`}>هنوز وظیفه‌ای ثبت نشده است.</p>;
  return (
    <div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
        {keys.map((k) => <span key={k} title={`${STATUS[k].label}: ${counts[k]}`} className="h-full" style={{ width: `${(counts[k] / total) * 100}%`, backgroundColor: STATUS[k].hex }} />)}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {keys.map((k) => (
          <div key={k} className="flex items-center justify-between rounded-xl bg-gray-50 px-2.5 py-2 dark:bg-white/[0.035]">
            <span className={`flex items-center gap-1.5 text-[11px] font-bold ${STATUS[k].text}`}><span className={`h-1.5 w-1.5 rounded-full ${STATUS[k].dot}`} />{STATUS[k].short}</span>
            <span className="text-[12.5px] font-extrabold tabular-nums text-gray-800 dark:text-gray-100">{fmtNum(counts[k])}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Aside({ data, onOpenTask }: { data: CustomerJourney; onOpenTask: (id: number) => void }) {
  const c = data.customer;
  const tasks = useMemo(() => flattenTasks(data), [data]);
  const counts = useMemo(() => {
    if (data.summary?.tasks_by_status && Object.keys(data.summary.tasks_by_status).length) {
      const out: Record<string, number> = {};
      normalizeByStatus(data.summary.tasks_by_status).forEach(({status: k, count: v}) => { out[k === "canceled" ? "cancelled" : k] = (out[k === "canceled" ? "cancelled" : k] ?? 0) + v; });
      return out;
    }
    return tasks.reduce<Record<string, number>>((acc, t) => { const k = taskStatus(t); acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});
  }, [data.summary, tasks]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const running = tasks.filter((t) => taskStatus(t) === "in_progress");

  return (
    <aside className="flex min-w-0 flex-col gap-3">
      <Section icon={UserRound} title="شناسنامه مشتری">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Fact label="نام کامل">{c?.full_name}</Fact>
          <Fact label="سمت">{c?.job_title}</Fact>
          <Fact label="شرکت">{c?.company_name}</Fact>
          <Fact label="شماره تماس">{c?.phone_number && <span dir="ltr" className="tabular-nums">{c.phone_number}</span>}</Fact>
          <div className="col-span-2"><Fact label="آدرس">{c?.address}</Fact></div>
          <Fact label="ثبت‌کننده">{c?.created_by}</Fact>
          <Fact label="تاریخ ثبت">{fmtDateTime(c?.created_at)}</Fact>
        </dl>
        {c?.description && <p className="mt-3 whitespace-pre-wrap break-words border-t border-gray-100 pt-3 text-[12px] leading-7 text-gray-600 dark:border-white/[0.06] dark:text-gray-300">{c.description}</p>}
      </Section>

      <Section icon={Workflow} accent="#10b981" title="وضعیت وظایف" hint={`${fmtNum(total)} وظیفه در ${fmtNum(data.cases?.length ?? 0)} پرونده`}>
        <StatusBar counts={counts} total={total} />
      </Section>

      <Section icon={Clock} accent="#f59e0b" title="در جریان الان" hint={running.length ? "وظایفی که هنوز به نتیجه نرسیده‌اند" : undefined}>
        {running.length ? (
          <ul className="space-y-2">
            {running.map((t) => {
              const accent = deptAccent(t.department);
              const p = stepProgress(t.path?.steps);
              return (
                <li key={t.id}>
                  <button type="button" onClick={() => onOpenTask(t.id)} className="w-full rounded-xl border bg-white p-2.5 text-right transition-colors hover:bg-gray-50 dark:bg-white/[0.02] dark:hover:bg-white/[0.05]" style={{ borderColor: `${accent}30` }}>
                    <div className="truncate text-[12px] font-extrabold text-gray-800 dark:text-gray-100">{t.title}</div>
                    <div className={`mt-0.5 truncate text-[10.5px] ${MUTED}`}><span className="font-bold" style={{ color: accent }}>{deptName(t.department)}</span>{t.current_step?.name ? ` · ${t.current_step.name}` : ""}</div>
                    <div className="mt-2 flex items-center gap-2"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10"><span className="block h-full rounded-full" style={{ width: `${p}%`, backgroundColor: accent }} /></span><span className="text-[10px] font-extrabold tabular-nums" style={{ color: accent }}>{fmtNum(p)}٪</span></div>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : <p className={`text-[11.5px] ${MUTED}`}>وظیفه‌ی در جریانی وجود ندارد.</p>}
      </Section>
    </aside>
  );
}

/* ───────── page ───────── */

function JourneyPageInner({ listUrl, customerId }: { listUrl: string; customerId: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const request = useRef<AbortController | null>(null);

  const initialTab = params.get("tab") as TabId | null;
  const [tab, setTabState] = useState<TabId>(initialTab && TAB_IDS.includes(initialTab) ? initialTab : "timeline");
  const [focusTask, setFocusTask] = useState<number | null>(null);
  const [data, setData] = useState<CustomerJourney | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<{ kind: "notfound" | "forbidden" | "generic"; text: string } | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!Number.isSafeInteger(customerId) || customerId <= 0) {
      setError({ kind: "notfound", text: "شناسه‌ی مشتری معتبر نیست." });
      setLoading(false);
      return;
    }
    request.current?.abort();
    const ctrl = new AbortController();
    request.current = ctrl;
    if (silent) setRefreshing(true); else setLoading(true);
    try {
      const response = await customerJourneyApi.get(customerId, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setData(journeyView(response));
      setError(null);
    } catch (err) {
      if (ctrl.signal.aborted) return;
      const kind = err instanceof JourneyError ? err.kind : "unknown";
      if (kind === "unauthorized") { window.location.replace("/login/"); return; }
      if (kind === "not_found" || kind === "forbidden") setData(null);
      if (kind === "not_found") setError({ kind: "notfound", text: "مشتری مورد نظر پیدا نشد یا حذف شده است." });
      else if (kind === "forbidden") setError({ kind: "forbidden", text: "اجازه‌ی دیدن گردش این مشتری را ندارید." });
      else setError({ kind: "generic", text: "دریافت گردش مشتری انجام نشد. اتصال را بررسی کنید و دوباره تلاش کنید." });
    } finally {
      if (!ctrl.signal.aborted) { setLoading(false); setRefreshing(false); }
    }
  }, [customerId]);

  useEffect(() => { void load(); return () => request.current?.abort(); }, [load]);

  const setTab = useCallback((next: TabId) => {
    setTabState(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url.toString());
  }, []);

  const openTask = useCallback((id: number) => {
    setFocusTask(null);
    setTab("cases");
    window.requestAnimationFrame(() => setFocusTask(id));
  }, [setTab]);

  const tasks = useMemo(() => (data ? flattenTasks(data) : []), [data]);
  const running = tasks.filter((t) => taskStatus(t) === "in_progress").length;

  if (loading) return <JourneySkeleton />;

  if (error && !data) {
    return (
      <div className="flex h-72 flex-col items-center justify-center gap-3 rounded-3xl border border-red-500/20 bg-red-500/5 px-4 text-center" dir="rtl">
        <AlertCircle size={28} className="text-red-500" />
        <p className="max-w-sm text-[13px] font-bold leading-6 text-red-500">{error.text}</p>
        <div className="flex gap-2">
          {error.kind === "generic" && <button type="button" onClick={() => load()} className="flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2 text-[12px] font-extrabold text-white transition-transform active:scale-95"><RefreshCw size={13} />تلاش مجدد</button>}
          <button type="button" onClick={() => router.push(listUrl)} className="rounded-2xl bg-slate-900/5 px-4 py-2 text-[12px] font-extrabold text-gray-600 transition-transform active:scale-95 dark:bg-white/5 dark:text-gray-300">بازگشت به لیست مشتریان</button>
        </div>
      </div>
    );
  }
  if (!data) return null;

  const c = data.customer;
  const name = c?.full_name || `مشتری ${fmtNum(customerId)}`;
  const accent = accentFor(customerId);
  const cls = data.customer;
  const filesCount = data.summary?.files_count ?? data.files.length;
  const tabs: { id: TabId; label: string; icon: typeof Activity; count?: number }[] = [
    { id: "timeline", label: "خط زمانی", icon: Activity },
    { id: "roadmap", label: "نقشه مسیر", icon: Route, count: data.roadmap?.length ?? 0 },
    { id: "cases", label: "پرونده‌ها و وظایف", icon: FolderOpen, count: data.cases?.length ?? 0 },
    { id: "comments", label: "نظرات", icon: MessageSquareText, count: data.comments?.length ?? 0 },
    { id: "files", label: "فایل‌ها", icon: Paperclip, count: filesCount },
    { id: "scores", label: "امتیازها", icon: Star, count: data.scores?.items?.length ?? 0 },
  ];

  return (
    <div className="flex flex-col gap-4" dir="rtl">
      {/* header — same rhythm as the department detail page */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <button type="button" onClick={() => router.push(listUrl)} aria-label="بازگشت به لیست مشتریان" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-gray-300"><ArrowRight size={15} /></button>
          <Avatar name={name} size={40} color={accent} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-[14.5px] font-extrabold text-gray-900 dark:text-white">گردش {name}</h1>
              {cls?.status_display && (
                <span className={`rounded-full border px-2 py-0.5 text-[10.5px] font-extrabold ${cls.is_potential ? "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400" : "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"}`}>{cls.status_display}</span>
              )}
              {cls?.source && <Chip icon={MapPin}>{`منبع: ${cls.source}`}</Chip>}
            </div>
            <div className={`mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] ${MUTED}`}>
              {c?.company_name && <span className="flex items-center gap-1"><Building2 size={9} />{c.company_name}</span>}
              {c?.job_title && <span>{c.job_title}</span>}
              {c?.phone_number && <span dir="ltr" className="flex items-center gap-1 tabular-nums"><Phone size={9} />{c.phone_number}</span>}
              <span>مشتری از {fmtRelative(c?.created_at)}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {data.scores?.average != null && (
            <div className="hidden items-center gap-2 rounded-2xl bg-amber-500/10 px-3 py-2 sm:flex"><Stars value={data.scores.average} size={12} /><span className="text-[12px] font-extrabold tabular-nums text-amber-600 dark:text-amber-400">{Number(data.scores.average).toLocaleString("fa-IR", { maximumFractionDigits: 1 })}</span></div>
          )}
          {c?.phone_number && <a href={`tel:${String(c.phone_number).replace(/[^\d+]/g, "")}`} className="flex h-10 items-center gap-2 rounded-2xl bg-emerald-600 px-4 text-[12.5px] font-bold text-white transition-colors hover:bg-emerald-700"><Phone size={14} />تماس</a>}
          <button type="button" onClick={() => load(true)} disabled={refreshing} title="بارگذاری مجدد" aria-label="بارگذاری مجدد" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900/5 text-gray-600 transition-colors disabled:opacity-50 dark:bg-white/5 dark:text-gray-300">{refreshing ? <Spinner size={15} className="animate-spin" /> : <RefreshCw size={15} />}</button>
        </div>
      </div>

      {error && <div className="flex items-center gap-2 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11.5px] font-bold text-amber-700 dark:text-amber-400"><AlertCircle size={14} />{error.text}</div>}

      {/* headline numbers — dashboard StatsCard language */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile index={0} tone="blue" icon={FolderOpen} title="پرونده‌ها" value={fmtNum(data.summary?.cases_count ?? data.cases?.length ?? 0)} hint={`${fmtNum(data.cases?.filter((x) => x.active).length ?? 0)} فعال`} onClick={() => setTab("cases")} />
        <StatTile index={1} tone="purple" icon={Workflow} title="وظایف" value={fmtNum(data.summary?.tasks_count ?? tasks.length)} hint={`${fmtNum(running)} در جریان`} onClick={() => setTab("roadmap")} />
        <StatTile index={2} tone="orange" icon={Star} title="میانگین امتیاز" value={data.scores?.average != null ? Number(data.scores.average).toLocaleString("fa-IR", { maximumFractionDigits: 1 }) : "—"} hint={`${fmtNum(data.scores?.count ?? 0)} امتیاز`} onClick={() => setTab("scores")} />
        <StatTile index={3} tone="pink" icon={MessageSquareText} title="نظرات" value={fmtNum(data.summary?.comments_count ?? data.comments?.length ?? 0)} onClick={() => setTab("comments")} />
        <StatTile index={4} tone="green" icon={Paperclip} title="فایل‌ها" value={fmtNum(filesCount)} onClick={() => setTab("files")} />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-3">
          <nav aria-label="بخش‌های گردش مشتری" className="sticky top-2 z-20 overflow-x-auto rounded-2xl bg-white/85 p-1 shadow-sm backdrop-blur dark:bg-[#0f172a]/85">
            <div role="tablist" className="flex min-w-max gap-1">
              {tabs.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button key={t.id} role="tab" aria-selected={active} type="button" onClick={() => setTab(t.id)} className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12px] font-extrabold transition-colors ${active ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300" : "text-gray-500 hover:bg-slate-900/5 dark:text-gray-400 dark:hover:bg-white/5"}`}>
                    <Icon size={13} />{t.label}
                    {t.count !== undefined && <span className={`rounded-md px-1.5 text-[10px] tabular-nums ${active ? "bg-indigo-500/15" : "bg-black/5 dark:bg-white/10"}`}>{fmtNum(t.count)}</span>}
                  </button>
                );
              })}
            </div>
          </nav>

          <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
            {tab === "timeline" && <TimelineTab data={data} onOpenTask={openTask} />}
            {tab === "roadmap" && <RoadmapTab data={data} onOpenTask={openTask} />}
            {tab === "cases" && <JourneyRefresh.Provider value={{ refresh: () => load(true), refreshing }}><CasesTab data={data} focusTaskId={focusTask} /></JourneyRefresh.Provider>}
            {tab === "comments" && <CommentsTab data={data} onOpenTask={openTask} />}
            {tab === "files" && <FilesTab data={data} />}
            {tab === "scores" && <ScoresTab data={data} />}
          </motion.div>
        </div>

        <Aside data={data} onOpenTask={openTask} />
      </div>

      <div className={`${PANEL} flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[10.5px] ${MUTED}`}>
        <span>اطلاعات بر اساس سطح دسترسی حساب شما نمایش داده می‌شود؛ ادمین همه‌ی پرونده‌ها و کارمند فقط پرونده‌های مرتبط با خودش را می‌بیند.</span>
        <span>آخرین به‌روزرسانی: {fmtDateTime(data.generated_at)}</span>
      </div>
    </div>
  );
}

export default function CustomerJourneyPage({ base }: { base: string }) {
  const { id } = useParams<{ id: string }>();
  return (
    <Suspense fallback={<JourneySkeleton />}>
      <JourneyPageInner key={id} listUrl={base} customerId={/^[1-9]\d*$/.test(id) ? Number(id) : 0} />
    </Suspense>
  );
}
