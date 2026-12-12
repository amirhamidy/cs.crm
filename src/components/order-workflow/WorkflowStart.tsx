"use client";

import { useState, type FormEvent } from "react";
import { ClipboardList, Store, X, Plus, Loader2 } from "lucide-react";
import { createPortal } from "react-dom";
import { useWorkflowDialog } from "./useWorkflowDialog";
import AsyncSelect, { type AsyncOption } from "@/components/ui/AsyncSelect";
import type { InfiniteFetcher } from "@/hooks/useInfiniteOptions";
import { customerPortalApi, orderWorkflowApi, tasksApi } from "@/lib/api";
import { apiMessage } from "@/lib/apiMessage";
import type { OrderWorkflowDetail } from "@/types/orderWorkflow";
import type { PortalOrder } from "@/types/portal";
import type { TaskItem } from "@/types/task";

type Source = "order" | "task";
type Choice = AsyncOption & { workflow?: number | null };
const pendingOrders: InfiniteFetcher<PortalOrder> = (params, signal) =>
  customerPortalApi.orders.page({ ...params, status: "pending" }, signal);
const orderOption = (row: PortalOrder): Choice => ({
  id: row.id,
  workflow: row.workflow_id,
  label: `${row.customer_name || row.company_name || "مشتری"} · سفارش ${row.id.toLocaleString("fa-IR")}`,
  sub: [
    row.company_name,
    `${Number(row.total_price).toLocaleString("fa-IR")} تومان`,
    row.workflow_id ? "دارای فرایند" : row.status_display,
  ]
    .filter(Boolean)
    .join(" · "),
});
const taskOption = (row: TaskItem): Choice => ({
  id: row.id,
  workflow: row.order_workflow_id,
  label: row.title || "تسک بدون عنوان",
  sub: [
    `تسک ${row.id.toLocaleString("fa-IR")}`,
    typeof row.department === "object" && row.department?.name,
    row.order_workflow_stage_display || (row.order_workflow_id ? "دارای فرایند" : "در حال انجام"),
  ]
    .filter(Boolean)
    .join(" · "),
});

export default function WorkflowStart({
  onStarted,
  onClose,
}: {
  onClose: () => void;
  onStarted: (row: OrderWorkflowDetail) => void;
}) {
  const panel = useWorkflowDialog();
  const [source, setSource] = useState<Source>("order");
  const [order, setOrder] = useState<Choice | null>(null);
  const [task, setTask] = useState<Choice | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const selected = source === "task" ? task : order;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !selected) return;
    setBusy(true);
    setError("");
    try {
      const row = selected.workflow
        ? await orderWorkflowApi.get(selected.workflow)
        : source === "task"
          ? await orderWorkflowApi.startForTask(selected.id)
          : await orderWorkflowApi.startForOrder(selected.id);
      if (source === "task") setTask(null);
      else setOrder(null);
      onStarted(row);
    } catch (err) {
      setError(apiMessage(err, "دریافت فرایند انجام نشد."));
    } finally {
      setBusy(false);
    }
  }
  return createPortal(
    <div
      dir="rtl"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm"
      onClick={(e) => {
        if (!busy && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="start-title"
        onKeyDown={(e) => {
          if (e.key === "Escape" && !busy) onClose();
        }}
        className="max-h-[94dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white text-[12px] text-gray-800 shadow-2xl outline-none dark:bg-gray-900 dark:text-gray-100"
      >
        <form onSubmit={submit} className="space-y-5 p-5 sm:p-6">
          <header className="flex items-center gap-3">
            <span className="rounded-2xl bg-indigo-500/10 p-3 text-indigo-600 dark:text-indigo-300">
              <Plus size={20} />
            </span>
            <div>
              <h2 id="start-title" className="text-[15px] font-extrabold">
                شروع فرایند سفارش
              </h2>
              <p className="mt-1 text-[11.5px] text-gray-500 dark:text-gray-400">
                سفارش پرتال یا تسک مرتبط را انتخاب کنید.
              </p>
            </div>
            <button
              type="button"
              aria-label="بستن"
              disabled={busy}
              onClick={onClose}
              className="ms-auto rounded-xl bg-gray-100 p-2 dark:bg-white/5"
            >
              <X size={17} />
            </button>
          </header>
          <div role="group" aria-label="منبع سفارش" className="grid grid-cols-2 gap-2">
            {(
              [
                ["order", "سفارش پرتال", Store],
                ["task", "تسک موجود", ClipboardList],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                disabled={busy}
                aria-pressed={source === key}
                onClick={() => {
                  setSource(key);
                  setError("");
                }}
                className={`flex flex-col items-center justify-center gap-2 rounded-2xl border py-4 font-bold transition ${source === key ? "border-indigo-500/50 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300" : "border-gray-200 text-gray-500 hover:border-indigo-400 dark:border-white/10 dark:text-gray-400"}`}
              >
                <Icon size={19} />
                {label}
              </button>
            ))}
          </div>
          <div className="[&_.absolute.z-50]:static">
            {source === "task" ? (
              <AsyncSelect<TaskItem>
                key="task"
                label="تسک در حال انجام"
                placeholder="انتخاب تسک یا جست‌وجوی عنوان…"
                emptyText="تسکی پیدا نشد"
                value={task?.id ?? null}
                selected={task}
                fetcher={tasksApi.page}
                toOption={taskOption}
                disabled={busy}
                onChange={(item) => {
                  setTask(item);
                  setError("");
                }}
              />
            ) : (
              <AsyncSelect<PortalOrder>
                key="order"
                label="سفارش پرتال"
                placeholder="انتخاب سفارش یا جست‌وجوی مشتری…"
                emptyText="سفارش در انتظار تأییدی پیدا نشد"
                value={order?.id ?? null}
                selected={order}
                fetcher={pendingOrders}
                toOption={orderOption}
                disabled={busy}
                onChange={(item) => {
                  setOrder(item);
                  setError("");
                }}
              />
            )}
          </div>
          {selected?.workflow ? (
            <p className="rounded-xl bg-indigo-500/10 p-3 text-indigo-700 dark:text-indigo-300">
              فرایند شمارهٔ {selected.workflow.toLocaleString("fa-IR")} قبلاً ایجاد شده است. می‌توانید همان فرایند را
              ادامه دهید.
            </p>
          ) : null}
          {error && (
            <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-rose-600 dark:text-rose-300">
              {error}
            </p>
          )}
          <footer className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4 dark:border-white/10">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="rounded-xl px-4 py-3 font-bold hover:bg-gray-100 dark:hover:bg-white/5"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={busy || !selected}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-bold text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              {busy && <Loader2 className="animate-spin" size={14} />}
              {busy ? "در حال دریافت…" : selected?.workflow ? "مشاهدهٔ فرایند موجود" : "شروع فرایند"}
            </button>
          </footer>
        </form>
      </div>
    </div>,
    document.body,
  );
}
