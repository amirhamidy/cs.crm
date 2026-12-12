"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  CircleDashed,
  ClipboardList,
  Layers,
  LayoutGrid,
  ListFilter,
  Plus,
  RotateCcw,
  XCircle,
  Zap,
} from "lucide-react";
import PageHeader, { HEADER_BTN_PRIMARY } from "@/components/ui/PageHeader";
import { NiceSelect } from "@/components/ui/NiceSelect";
import { toast } from "@/components/notifications/toast";
import { orderWorkflowApi } from "@/lib/api";
import { apiMessage } from "@/lib/apiMessage";
import type { OrderWorkflowListItem, WorkflowStage, WorkflowStatus } from "@/types/orderWorkflow";
import { WorkflowDetailModal } from "./WorkflowDetailModal";
import WorkflowInbox from "./WorkflowInbox";
import WorkflowStart from "./WorkflowStart";
import { STAGES } from "./stages";

export { STAGES };

const statuses = [
  ["all", "همه", ListFilter, "bg-indigo-600"],
  ["active", "در جریان", CircleDashed, "bg-blue-600"],
  ["completed", "تکمیل‌شده", CheckCircle2, "bg-emerald-700"],
  ["cancelled", "لغو یا رد شده", XCircle, "bg-rose-600"],
] as const;
const stageOptions = [{ id: 0, label: "همهٔ مراحل" }, ...STAGES.map((s, i) => ({ id: i + 1, label: s.label }))];
const normalize = (v: string) =>
  v
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776))
    .trim()
    .toLowerCase();

export default function OrderWorkflowPage({ isAdmin = false }: { isAdmin?: boolean }) {
  const [status, setStatus] = useState<WorkflowStatus | "all">("all");
  const [stage, setStage] = useState<WorkflowStage>();
  const [mine, setMine] = useState(false);
  const [starting, setStarting] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [items, setItems] = useState<OrderWorkflowListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [board, setBoard] = useState(false);
  const [query, setQuery] = useState("");
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((n) => n + 1), []);
  const clear = () => {
    setQuery("");
    setStatus("all");
    setStage(undefined);
    setMine(false);
  };
  const q = normalize(query);
  const searching = !!q;
  const index = useMemo(
    () =>
      searching
        ? items.map((row) =>
            normalize(
              [row.customer_name, row.task_title, row.department, row.id, row.customer_order, row.task].join(" "),
            ),
          )
        : null,
    [items, searching],
  );
  const rows = useMemo(() => (index ? items.filter((_, i) => index[i].includes(q)) : items), [index, items, q]);

  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get("workflow"));
    if (Number.isSafeInteger(id) && id > 0) setSelectedId(id);
  }, []);
  const closeDetail = useCallback(() => {
    setSelectedId(null);
    const url = new URL(window.location.href);
    if (url.searchParams.has("workflow")) {
      url.searchParams.delete("workflow");
      window.history.replaceState(window.history.state, "", url);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError(false);
    setItems([]);
    async function load() {
      const result: OrderWorkflowListItem[] = [];
      for (let page = 1; !signal.aborted; page++) {
        const res = await orderWorkflowApi.page(
          {
            page,
            page_size: 200,
            status: status === "all" ? undefined : status,
            stage,
            actionable: mine ? 1 : undefined,
          },
          signal,
        );
        result.push(...res.results);
        if (!res.next || !res.results.length) break;
      }
      if (!signal.aborted) setItems(result);
    }
    load()
      .catch((err) => {
        if (signal.aborted) return;
        setError(true);
        toast.error(apiMessage(err, "دریافت سفارش‌ها انجام نشد"));
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [status, stage, mine, revision]);

  return (
    <div dir="rtl" className="flex min-w-0 flex-col gap-5 text-[12px] font-medium text-gray-700 dark:text-gray-200">
      <PageHeader
        icon={ClipboardList}
        title="فرایند سفارش‌ها"
        subtitle="پیگیری سفارش از تأیید بازاریابی تا وصول مطالبات"
        search={{ value: query, onChange: setQuery, placeholder: "مشتری، عنوان یا شماره…" }}
        onRefresh={refresh}
        refreshing={loading}
      >
        {isAdmin && (
          <button type="button" aria-haspopup="dialog" className={HEADER_BTN_PRIMARY} onClick={() => setStarting(true)}>
            <Plus size={16} />
            شروع فرایند
          </button>
        )}
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-gray-100 bg-white p-3.5 dark:border-white/[.07] dark:bg-white/[.025]">
        <div role="group" aria-label="وضعیت سفارش" className="flex flex-wrap gap-1.5">
          {statuses.map(([key, label, Icon, tone]) => (
            <button
              key={key}
              type="button"
              aria-pressed={status === key}
              onClick={() => setStatus(key)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[11.5px] font-bold transition-colors ${status === key ? `${tone} text-white shadow-sm` : "bg-gray-50 text-gray-600 hover:bg-gray-100 dark:bg-white/5 dark:text-gray-300 dark:hover:bg-white/10"}`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>
        <div className="min-w-0 basis-full sm:ms-auto sm:max-w-xs sm:basis-64">
          <NiceSelect
            label="مرحلهٔ سفارش"
            options={stageOptions}
            value={STAGES.findIndex((s) => s.key === stage) + 1}
            onChange={(id) => setStage(STAGES[id - 1]?.key)}
          />
        </div>
        <button
          type="button"
          aria-pressed={mine}
          onClick={() => setMine((v) => !v)}
          className={`inline-flex h-10 items-center gap-2 rounded-2xl border px-3 text-[11.5px] font-bold transition-colors ${mine ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300" : "border-gray-200 text-gray-600 hover:border-amber-400 dark:border-white/10 dark:text-gray-300"}`}
        >
          <Zap size={14} className="text-amber-500" />
          نیازمند اقدام من
          <span
            className={`flex w-7 rounded-full p-0.5 ${mine ? "justify-end bg-amber-500" : "bg-gray-300 dark:bg-gray-600"}`}
          >
            <span className="size-3 rounded-full bg-white" />
          </span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[13.5px] font-extrabold text-gray-900 dark:text-white">
            {board ? "مراحل سفارش" : "سفارش‌ها"}
          </h2>
          {!loading && !error && (
            <span
              aria-live="polite"
              className="rounded-xl bg-indigo-500/10 px-2.5 py-1 font-bold text-indigo-600 dark:text-indigo-300"
            >
              {rows.length.toLocaleString("fa-IR")}
            </span>
          )}
          {(mine || stage || status !== "all" || q) && (
            <button
              type="button"
              onClick={clear}
              className="flex items-center gap-1 text-[11.5px] font-bold text-gray-500 hover:text-indigo-600 dark:text-gray-400"
            >
              <RotateCcw size={12} />
              پاک کردن فیلترها
            </button>
          )}
        </div>
        <div
          role="group"
          aria-label="نمای سفارش‌ها"
          className="flex gap-1 rounded-2xl bg-slate-900/5 p-1 dark:bg-white/5"
        >
          {(
            [
              [false, "کارت‌ها", LayoutGrid],
              [true, "مراحل", Layers],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={label}
              type="button"
              aria-pressed={board === key}
              onClick={() => setBoard(key)}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11.5px] font-bold ${board === key ? "bg-white text-indigo-600 shadow-sm dark:bg-gray-800 dark:text-indigo-300" : "text-gray-500 dark:text-gray-400"}`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>
      </div>
      {error ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-3xl border border-rose-500/20 bg-rose-500/5 py-12 font-bold text-rose-600 dark:text-rose-300"
        >
          <AlertCircle size={22} />
          سفارش‌ها دریافت نشدند.
          <button type="button" className="rounded-xl bg-rose-500/10 px-4 py-2" onClick={refresh}>
            تلاش دوباره
          </button>
        </div>
      ) : (
        <WorkflowInbox rows={rows} loading={loading} board={board} stage={stage} open={setSelectedId} />
      )}
      {isAdmin && starting && (
        <WorkflowStart
          onClose={() => setStarting(false)}
          onStarted={(row) => {
            setStarting(false);
            clear();
            setSelectedId(row.id);
            refresh();
            toast.success("فرایند سفارش در دسترس است");
          }}
        />
      )}
      <AnimatePresence>
        {selectedId !== null && (
          <WorkflowDetailModal
            key={selectedId}
            workflowId={selectedId}
            isAdmin={isAdmin}
            onUpdated={refresh}
            onClose={closeDetail}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
