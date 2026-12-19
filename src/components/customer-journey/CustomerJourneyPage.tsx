"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, FolderKanban, History, MessageCircle, ShieldOff, Star, UserRoundX } from "lucide-react";
import { customerJourneyApi, JourneyError } from "@/lib/api/customerJourney";
import type { CustomerJourney } from "@/types/customerJourney";
import { ErrorState } from "@/components/ui/States";
import { CARD } from "@/components/ui/ds";
import { faNum } from "./format";
import { FOCUS, SCROLL_HIDE, Skeleton } from "./ui";
import JourneyHeader from "./JourneyHeader";
import CasesTab, { type FocusTarget } from "./CasesTab";
import ScoresTab from "./ScoresTab";
import CommentsTab from "./CommentsTab";
import TimelineTab from "./TimelineTab";

export interface JumpTarget {
  kind: "case" | "task" | "order";
  id: number;
  caseId?: number;
}

type TabKey = "cases" | "scores" | "comments" | "timeline";

function JourneySkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="در حال دریافت گردش مشتری">
      <Skeleton className="h-40 rounded-[2rem]" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-[2rem]" />)}</div>
      <Skeleton className="h-12 rounded-full" />
      <Skeleton className="h-20 rounded-[1.5rem]" />
      <Skeleton className="h-20 rounded-[1.5rem]" />
    </div>
  );
}

function Notice({ icon, title, text, action }: { icon: React.ReactNode; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className={`${CARD} flex min-h-[260px] flex-col items-center justify-center gap-2.5 p-8 text-center`}>
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">{icon}</span>
      <p className="text-[13.5px] font-extrabold text-gray-900 dark:text-white">{title}</p>
      <p className="max-w-sm text-[11.5px] font-medium leading-6 text-gray-500 dark:text-gray-400">{text}</p>
      {action}
    </div>
  );
}

function JourneyContent({ base }: { base: string }) {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const rawId = params?.id ?? "";
  const valid = /^[1-9]\d*$/.test(rawId) && Number.isSafeInteger(Number(rawId));
  const id = valid ? Number(rawId) : 0;

  const [data, setData] = useState<CustomerJourney | null>(null);
  const [error, setError] = useState<JourneyError["kind"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<TabKey>("cases");
  const [openIds, setOpenIds] = useState<Set<number>>(new Set());
  const [focus, setFocus] = useState<FocusTarget | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const initialised = useRef(false);

  const load = useCallback(async (silent = false) => {
    if (!id) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    if (silent) setRefreshing(true); else setLoading(true);
    try {
      const res = await customerJourneyApi.get(id, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setData(res);
      setError(null);
      if (!initialised.current) {
        initialised.current = true;
        // جدیدترین پرونده از ابتدا باز می‌شود
        if (res.cases[0]) setOpenIds(new Set([res.cases[0].id]));
      }
    } catch (e) {
      if (ctrl.signal.aborted) return;
      const kind = e instanceof JourneyError ? e.kind : "unknown";
      if (kind === "unauthorized") { window.location.replace("/login/"); return; }
      // در بروزرسانی بی‌صدا، داده‌ی قبلی حفظ می‌شود
      if (!silent) setError(kind);
    } finally {
      if (!ctrl.signal.aborted) { setLoading(false); setRefreshing(false); }
    }
  }, [id]);

  useEffect(() => {
    initialised.current = false;
    setData(null);
    setError(null);
    load();
    return () => abortRef.current?.abort();
  }, [load]);

  const toggleCase = useCallback((cid: number) => {
    setOpenIds((prev) => { const n = new Set(prev); if (n.has(cid)) n.delete(cid); else n.add(cid); return n; });
  }, []);

  const jump = useCallback((t: JumpTarget) => {
    if (!data) return;
    let caseId = t.caseId;
    if (!caseId) {
      caseId = data.cases.find((c) => (t.kind === "task" ? c.tasks.some((x) => x.id === t.id) : t.kind === "order" ? c.order_tasks.some((x) => x.id === t.id) : c.id === t.id))?.id;
    }
    setTab("cases");
    if (caseId) setOpenIds((prev) => new Set(prev).add(caseId!));
    setFocus({ kind: t.kind, id: t.id, nonce: Date.now() });
  }, [data]);

  const tabs = useMemo(() => data ? [
    { key: "cases" as const, label: "پرونده‌ها", icon: <FolderKanban size={13} />, count: data.cases.length },
    { key: "scores" as const, label: "امتیازها", icon: <Star size={13} />, count: data.scores.count },
    { key: "comments" as const, label: "نظرات", icon: <MessageCircle size={13} />, count: data.comments.length },
    { key: "timeline" as const, label: "تایم‌لاین", icon: <History size={13} />, count: data.timeline.length },
  ] : [], [data]);

  const onTabKey = (e: React.KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.key === tab);
    // در راست‌به‌چپ، فلش چپ یعنی تب بعدی
    const next = e.key === "ArrowLeft" ? i + 1 : e.key === "ArrowRight" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : null;
    if (next === null || !tabs.length) return;
    e.preventDefault();
    const t = tabs[(next + tabs.length) % tabs.length];
    setTab(t.key);
    document.getElementById(`journey-tab-${t.key}`)?.focus();
  };

  const backBtn = (
    <button type="button" onClick={() => router.push(base)} className={`mt-2 h-9 rounded-2xl bg-indigo-600 px-4 text-[12px] font-extrabold text-white transition-transform hover:bg-indigo-700 active:scale-95 ${FOCUS}`}>
      بازگشت به لیست مشتریان
    </button>
  );

  if (!valid) return <Notice icon={<AlertCircle size={22} />} title="شناسه‌ی مشتری معتبر نیست" text="نشانی صفحه را بررسی کنید یا از لیست مشتریان دوباره وارد شوید." action={backBtn} />;
  if (loading && !data) return <JourneySkeleton />;
  if (error === "not_found") return <Notice icon={<UserRoundX size={22} />} title="مشتری پیدا نشد" text="ممکن است این مشتری حذف شده باشد یا شناسه اشتباه باشد." action={backBtn} />;
  if (error === "forbidden") return <Notice icon={<ShieldOff size={22} />} title="به این صفحه دسترسی ندارید" text="برای دیدن گردش مشتری، هم دسترسی «مشاهده‌ی مشتریان» و هم «مشاهده‌ی پرونده‌ها» لازم است. با مدیر سیستم هماهنگ کنید." action={backBtn} />;
  if (error || !data) return <ErrorState message={error === "network" ? "ارتباط با سرور برقرار نشد" : "خطا در دریافت گردش مشتری"} onRetry={() => load()} />;

  return (
    <div className="flex flex-col gap-3">
      <JourneyHeader data={data} refreshing={refreshing} onBack={() => router.push(base)} onRefresh={() => load(true)} onJump={jump} />

      <div className={`flex gap-2 overflow-x-auto rounded-[1.6rem] border border-gray-100 bg-white p-2 shadow-sm dark:border-white/[0.08] dark:bg-[#111827] ${SCROLL_HIDE}`} role="tablist" aria-label="بخش‌های گردش مشتری" onKeyDown={onTabKey}>
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              id={`journey-tab-${t.key}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`journey-panel-${t.key}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setTab(t.key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-extrabold transition ${FOCUS} ${active ? "bg-indigo-600 text-white" : "bg-gray-50 text-gray-500 hover:bg-gray-100 dark:bg-white/[0.05] dark:text-gray-300 dark:hover:bg-white/[0.09]"}`}
            >
              {t.icon}{t.label}
              <span className={`rounded-full px-1.5 text-[10px] ${active ? "bg-white/20" : "bg-gray-200/70 text-gray-500 dark:bg-white/10 dark:text-gray-400"}`}>{faNum(t.count)}</span>
            </button>
          );
        })}
      </div>

      <div id={`journey-panel-${tab}`} role="tabpanel" aria-labelledby={`journey-tab-${tab}`}>
        {tab === "cases" && <CasesTab cases={data.cases} hiddenCount={data.summary.hidden_cases_count} openIds={openIds} onToggle={toggleCase} focus={focus} />}
        {tab === "scores" && <ScoresTab scores={data.scores} />}
        {tab === "comments" && <CommentsTab comments={data.comments} onJump={jump} />}
        {tab === "timeline" && <TimelineTab events={data.timeline} onJump={jump} />}
      </div>
    </div>
  );
}

/** base = مسیر لیست مشتریان (برای دکمه‌ی بازگشت)؛ مثلاً /admin/customer */
export default function CustomerJourneyPage({ base }: { base: string }) {
  return (
    <div className="p-3 sm:p-4 md:p-6" dir="rtl">
      <Suspense fallback={<JourneySkeleton />}>
        <JourneyContent base={base} />
      </Suspense>
    </div>
  );
}
