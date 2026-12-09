"use client";
import CreatedAtFooter from "@/components/ui/CreatedAtFooter";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, m, motion, useReducedMotion } from "framer-motion";
import WorkflowInbox from "./WorkflowInbox";
import PageHeader from "@/components/ui/PageHeader";
import WorkflowStart from "./WorkflowStart";
import { WorkflowDetailModal } from "./WorkflowDetailModal";
import Link from "next/link";
import { NiceSelect } from "@/components/ui/NiceSelect";
import {
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  CreditCard,
  Layers,
  ListChecks,
  Loader,
  Lock,
  RefreshCw,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import { orderWorkflowApi } from "@/lib/api";
import type {
  OrderWorkflowDetail,
  OrderWorkflowListItem,
  WorkflowAction,
  WorkflowStage,
  WorkflowStatus,
} from "@/types/orderWorkflow";
import type { SelectOption } from "@/components/ui/NiceSelect";
import { FloatingInput, FloatingTextarea } from "@/components/ui/FloatingField";
import { Backdrop } from "@/components/ui/Backdrop";
import { panelMotion } from "@/lib/motion";
import { apiMessage } from "@/lib/apiMessage";
import { toast } from "@/components/notifications/toast";

const STAGE_COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#14b8a6",
];

export const STAGES: { key: WorkflowStage; label: string; short: string; color: string }[] = [
  { key: "marketing_review", label: "سفارشات و بازاریابی - تأیید مسئول", short: "بازاریابی", color: STAGE_COLORS[0] },
  { key: "coordination_intake", label: "هماهنگی - بررسی اولیه", short: "هماهنگی (اولیه)", color: STAGE_COLORS[1] },
  { key: "accounting_credit", label: "حسابداری - بررسی اعتبار و پیش‌فاکتور", short: "حسابداری (اعتبار)", color: STAGE_COLORS[2] },
  { key: "warehouse", label: "انبار - آماده‌سازی سفارش", short: "انبار", color: STAGE_COLORS[3] },
  { key: "coordination_confirm", label: "هماهنگی - تأیید نهایی", short: "هماهنگی (نهایی)", color: STAGE_COLORS[4] },
  { key: "shipping", label: "هماهنگی - ارسال", short: "ارسال", color: STAGE_COLORS[5] },
  { key: "accounting_collection", label: "حسابداری - وصول مطالبات", short: "وصول مطالبات", color: STAGE_COLORS[6] },
];

const STATUS_OPTIONS: (SelectOption & { value: WorkflowStatus | "all" })[] = [
  { id: 1, value: "all", label: "همه وضعیت‌ها" },
  { id: 2, value: "active", label: "در جریان" },
  { id: 3, value: "completed", label: "تکمیل‌شده" },
  { id: 4, value: "cancelled", label: "لغو / رد شده" },
];


const STATUS_TONES: Record<WorkflowStatus, string> = {
  active: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  completed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  cancelled: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
};

const money = (v: string | number | null | undefined) => {
  const n = Number(v || 0);
  return `${n.toLocaleString("fa-IR")} تومان`;
};

const formatDate = (iso?: string | null) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("fa-IR", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
};



const STATUS_SUMMARY_CONFIG: Record<
  WorkflowStatus,
  { label: string; dot: string; text: string }
> = {
  active: {
    label: "در جریان",
    dot: "bg-sky-500",
    text: "text-sky-600 dark:text-sky-400",
  },
  completed: {
    label: "تکمیل‌شده",
    dot: "bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400",
  },
  cancelled: {
    label: "لغو / رد شده",
    dot: "bg-rose-500",
    text: "text-rose-600 dark:text-rose-400",
  },
};

function WorkflowStageColumn({
  stage,
  index,
  isLast,
  items,
  loading,
  showConnector = true,
  onSelect,
}: {
  stage: (typeof STAGES)[number];
  index: number;
  isLast: boolean;
  items: OrderWorkflowListItem[];
  loading: boolean;
  showConnector?: boolean;
  onSelect: (id: number) => void;
}) {
  const stageColor = stage.color;

  const statusCounts = useMemo(() => {
    return items.reduce<Record<string, number>>((acc, item) => {
      acc[item.status] = (acc[item.status] ?? 0) + 1;
      return acc;
    }, {});
  }, [items]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{
        layout: { type: "spring", stiffness: 300, damping: 30 },
        opacity: { duration: 0.2 },
      }}
      className="relative flex min-w-0 flex-col rounded-[1.45rem] border shadow-[0_6px_22px_rgba(15,23,42,0.025)] dark:bg-white/[0.025] dark:shadow-none"
      style={{ borderColor: `${stageColor}25` }}
    >
      {showConnector && !isLast && (
        <div
          className="pointer-events-none absolute top-[28px] z-20 flex h-5 w-5 items-center justify-center rounded-full border bg-white shadow-sm dark:bg-[#0f172a]"
          style={{
            insetInlineEnd: "-10px",
            borderColor: `${stageColor}35`,
            color: stageColor,
          }}
        >
          <ChevronLeft size={10} strokeWidth={2.5} />
        </div>
      )}

      <div className="relative px-3 py-2.5">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold text-white shadow-sm"
              style={{ backgroundColor: stageColor }}
            >
              {index + 1}
            </span>

            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5">
                <h4 className="truncate text-[12px] font-extrabold text-gray-800 dark:text-gray-100">
                  {stage.short}
                </h4>
                <span
                  className="shrink-0 rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold"
                  style={{
                    background: `${stageColor}12`,
                    color: stageColor,
                  }}
                >
                  {items.length}
                </span>
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500">
                  سفارش
                </span>

                {Object.entries(statusCounts).map(([status, count]) => {
                  const config = STATUS_SUMMARY_CONFIG[status as WorkflowStatus];
                  if (!config || count === 0) return null;
                  return (
                    <span
                      key={status}
                      className={`flex items-center gap-1 text-[11px] font-bold ${config.text}`}
                    >
                      <span className="relative flex h-1.5 w-1.5">
                        {status === "active" && (
                          <span
                            className={`absolute inline-flex h-full w-full animate-ping rounded-full ${config.dot} opacity-60`}
                          />
                        )}
                        <span
                          className={`relative inline-flex h-1.5 w-1.5 rounded-full ${config.dot}`}
                        />
                      </span>
                      {count}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="h-px" style={{ background: `${stageColor}12` }} />

      {loading ? (
        <div className="flex h-28 items-center justify-center">
          <Loader size={17} className="animate-spin text-indigo-500" />
        </div>
      ) : items.length === 0 ? (
        <div className="flex h-28 flex-col items-center justify-center gap-1.5 px-4 text-center">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-lg"
            style={{ background: `${stageColor}0c` }}
          >
            <ClipboardList size={12} style={{ color: `${stageColor}80` }} />
          </div>
          <p className="text-[11px] font-medium text-gray-400">
            سفارشی در این مرحله نیست
          </p>
        </div>
      ) : (
        <div className="scrollbar-thin flex max-h-[420px] flex-col gap-2 overflow-y-auto p-2">
          {items.map((item, itemIndex) => (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: Math.min(itemIndex, 6) * 0.025,
                duration: 0.18,
              }}
              className="group flex w-full flex-col gap-1.5 rounded-2xl border border-gray-200/70 bg-white/80 p-2.5 text-right transition-all hover:border-indigo-300 hover:shadow-sm dark:border-white/[0.07] dark:bg-white/[0.03] dark:hover:border-indigo-500/40"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="line-clamp-2 text-[11.5px] font-extrabold text-gray-800 dark:text-gray-100">
                  #{item.id} — {item.task_title}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-bold ${STATUS_TONES[item.status]}`}
                >
                  {item.status_display}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-gray-500 dark:text-gray-400">
                <span>مشتری: {item.customer_name || "—"}</span>
                {item.department && <span>· {item.department}</span>}
                {item.mode && (
                  <span className="rounded-full bg-purple-100 px-1.5 py-0.5 text-[9px] font-bold text-purple-700 dark:bg-purple-500/15 dark:text-purple-300">
                    {item.mode_display || item.mode}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                {item.available_actions.length > 0 ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9.5px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                    نیاز به اقدام شما
                  </span>
                ) : (
                  <span />
                )}

                {Number(item.receivable_amount) > 0 && (
                  <span className="text-[10px] font-bold text-gray-600 dark:text-gray-300">
                    مانده: {money(item.remaining_amount)}
                  </span>
                )}
              </div>
              <CreatedAtFooter value={item.created_at} />
            </motion.button>
          ))}
        </div>
      )}
    </motion.div>
  );
}

const normalize = (v: string) => v.replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[۰-۹]/g,c => String(c.charCodeAt(0)-1776)).trim().toLowerCase();

export default function OrderWorkflowPage({ isAdmin = false }: { isAdmin?: boolean }) {
  const [statusFilter, setStatusFilter] = useState<WorkflowStatus | "all">("all");
  const [stageFilter, setStageFilter] = useState<WorkflowStage | undefined>();
  const [actionableOnly, setActionableOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeStageKey, setActiveStageKey] = useState<WorkflowStage>(STAGES[0].key);
  const [items, setItems] = useState<OrderWorkflowListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [view, setView] = useState<"inbox" | "board">("inbox");
  const [query, setQuery] = useState("");
  const q = normalize(query);
  // Only build the index when search is used; reuse it for subsequent keystrokes.
  const searching = Boolean(q);
  const searchText = useMemo(() => searching ? items.map(row => normalize([row.customer_name,row.task_title,row.department,row.id,row.customer_order,row.task].join(" "))) : null, [items, searching]);
  const visible = useMemo(() => searchText ? items.filter((_, i) => searchText[i].includes(q)) : items, [items, searchText, q]);

  const [revision, setRevision] = useState(0);
  const fetchWorkflows = useCallback(() => setRevision(n => n + 1), []);
  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get("workflow"));
    if (Number.isSafeInteger(id) && id > 0) setSelectedId(id);
  }, []);
  const closeDetail = useCallback(() => {
    setSelectedId(null);
    const url = new URL(window.location.href);
    if (url.searchParams.has("workflow")) {
      url.searchParams.delete("workflow"); window.history.replaceState(window.history.state, "", url);
    }
  }, []);
  const [listError, setListError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setListError(false);
    setItems([]);
    async function load() {
      const rows: OrderWorkflowListItem[] = [];
      for (let page = 1; !signal.aborted; page++) {
        const res = await orderWorkflowApi.page({ page, page_size: 200,
          status: statusFilter === "all" ? undefined : statusFilter,
          stage: stageFilter,
          actionable: actionableOnly ? 1 : undefined,
        }, signal);
        rows.push(...res.results);
        if (!res.next || !res.results.length) break;
      }
      if (!signal.aborted) setItems(rows);
    }
    load().catch(err => {
      if (signal.aborted) return;
      setListError(true);
      toast.error(apiMessage(err, "خطا در دریافت لیست فرایند سفارش‌ها"));
    }).finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [statusFilter, stageFilter, actionableOnly, revision]);

  const itemsByStage = useMemo(() => {
    const map = new Map<WorkflowStage, OrderWorkflowListItem[]>();
    if (view !== "board") return map;
    for (const s of STAGES) map.set(s.key, []);
    for (const item of visible) {
      const arr = map.get(item.stage);
      if (arr) arr.push(item);
    }
    return map;
  }, [visible, view]);

  const activeStageIndex = STAGES.findIndex((s) => s.key === activeStageKey);
  const activeStage = STAGES[activeStageIndex] ?? STAGES[0];

  return (
    <div className="flex min-w-0 flex-col gap-4 text-[12px]" dir="rtl">
      {/* Top Header Bar (matching DepartmentDetailPage) */}
      <div className="grid gap-5 rounded-3xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-gray-900 md:p-6">
        <PageHeader title="گردش سفارش‌ها" subtitle="سفارش را پیدا کنید، مرحلهٔ فعلی را ببینید و اقدام بعدی را انجام دهید." icon={ClipboardList} search={{value:query,onChange:setQuery,placeholder:"جست‌وجوی مشتری، عنوان یا شماره…"}} onRefresh={fetchWorkflows} refreshing={loading} />

        {/* Status Pills & Actionable Toggle */}
        <div className="grid items-end gap-3 border-t border-gray-100 pt-4 dark:border-white/10 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto]">
          <NiceSelect label="وضعیت سفارش" options={STATUS_OPTIONS} value={STATUS_OPTIONS.find(o => o.value === statusFilter)?.id ?? 4} onChange={id => setStatusFilter(STATUS_OPTIONS.find(o => o.id === id)?.value ?? "all")} />
          <NiceSelect label="مرحلهٔ فرایند" options={[{id:0,label:"همهٔ مراحل"}, ...STAGES.map((s,i) => ({id:i+1,label:s.label}))]} value={STAGES.findIndex(s => s.key === stageFilter)+1} onChange={id => { const s = STAGES[id-1]; setStageFilter(s?.key); if (s) setActiveStageKey(s.key); }} />

          <button
            type="button"
            aria-pressed={actionableOnly}
            onClick={() => setActionableOnly((v) => !v)}
            className={`whitespace-nowrap rounded-xl border px-3 py-1.5 text-[11.5px] font-bold transition-all ${
              actionableOnly
                ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                : "border-gray-200 bg-gray-50 text-gray-500 hover:border-gray-300 hover:bg-gray-100 hover:text-gray-800 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-gray-400 dark:hover:bg-white/[0.06] dark:hover:text-gray-200"
            }`}
          >
            فقط قابل اقدام من
          </button>

          <div role="group" aria-label="نمای سفارش‌ها" className="flex items-center rounded-2xl bg-gray-100 p-1 dark:bg-white/5">{([["inbox","فهرست",ListChecks],["board","مراحل",Layers]] as const).map(([key,label,Icon])=><button key={key} type="button" aria-pressed={view===key} onClick={()=>setView(key)} className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold ${view===key?'bg-white text-indigo-700 shadow-sm dark:bg-gray-800 dark:text-indigo-300':'text-gray-500'}`}><Icon size={15}/>{label}</button>)}</div>
        </div>
      </div>

      {isAdmin && <WorkflowStart onStarted={row => {
        setQuery(""); setStatusFilter("all"); setStageFilter(undefined); setActionableOnly(false); setActiveStageKey(row.stage);
        setSelectedId(row.id); fetchWorkflows(); toast.success("فرایند سفارش در دسترس است");
      }} />}
      {listError ? <div role="alert" className="rounded-xl p-4 text-center text-sm">فهرست سفارش‌ها دریافت نشد. <button onClick={fetchWorkflows} className="underline">تلاش دوباره</button></div> : view === "inbox" ? <WorkflowInbox rows={visible} loading={loading} open={setSelectedId} tone={STATUS_TONES} /> : <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="flex min-w-0 flex-col gap-4 rounded-3xl border border-gray-200 bg-gray-50/60 p-4 dark:border-white/10 dark:bg-white/[0.02] md:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <div>
              <h3 className="text-[13px] font-extrabold text-gray-900 dark:text-white">
                مراحل فرایند سفارش
              </h3>
              <p className="mt-0.5 text-[9.5px] font-medium text-gray-400 dark:text-gray-500">
                {stageFilter ? activeStage.label : "برای مشاهدهٔ جزئیات و اقدام‌های مجاز، روی کارت سفارش بزنید."}
              </p>
            </div>
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gray-100 px-1.5 text-[9px] font-extrabold text-gray-500 dark:bg-white/[0.06] dark:text-gray-400">
              {stageFilter ? 1 : STAGES.length}
            </span>
          </div>
        </div>

        {/* Mobile Stage Tabs */}
        <div className="md:hidden">
          <div className="scrollbar-none flex w-full gap-1.5 overflow-x-auto pb-1">
            {STAGES.map((stage, index) => {
              if (stageFilter && stage.key !== stageFilter) return null;
              const isActive = stage.key === activeStageKey;
              return (
                <button
                  key={stage.key}
                  type="button"
                  onClick={() => setActiveStageKey(stage.key)}
                  className={`flex min-w-[112px] shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-right transition-all ${
                    isActive
                      ? "shadow-sm"
                      : "border-gray-200/70 bg-white/60 dark:border-white/[0.07] dark:bg-white/[0.03]"
                  }`}
                  style={
                    isActive
                      ? {
                          borderColor: `${stage.color}35`,
                          backgroundColor: `${stage.color}10`,
                        }
                      : undefined
                  }
                >
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[9px] font-extrabold text-white"
                    style={{ backgroundColor: stage.color }}
                  >
                    {index + 1}
                  </span>
                  <span
                    className={`min-w-0 truncate text-[10px] font-extrabold ${
                      isActive
                        ? "text-gray-800 dark:text-gray-100"
                        : "text-gray-500 dark:text-gray-400"
                    }`}
                  >
                    {stage.short}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-2">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeStage.key}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.18 }}
              >
                <WorkflowStageColumn
                  stage={activeStage}
                  index={activeStageIndex}
                  isLast
                  showConnector={false}
                  items={itemsByStage.get(activeStage.key) ?? []}
                  loading={loading}
                  onSelect={(id) => setSelectedId(id)}
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Desktop stage board */}
        <div className={`hidden items-start gap-4 md:grid ${stageFilter ? "grid-cols-1" : "md:grid-cols-2 xl:grid-cols-3"}`}>
            {STAGES.map((stage, index) => (!stageFilter || stageFilter === stage.key) && (
              <div key={stage.key} className="min-w-0">
                <WorkflowStageColumn
                  stage={stage}
                  index={index}
                  showConnector={false}
                  isLast={index === STAGES.length - 1}
                  items={itemsByStage.get(stage.key) ?? []}
                  loading={loading}
                  onSelect={(id) => setSelectedId(id)}
                />
              </div>
            ))}
        </div>
      </motion.div>}

      <AnimatePresence>
        {selectedId !== null && (
          <WorkflowDetailModal key={selectedId}
            workflowId={selectedId}
            isAdmin={isAdmin}
            onUpdated={fetchWorkflows}
            onClose={closeDetail}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
