
"use client";

import { useState } from "react";
import WorkflowLink from "@/components/order-workflow/WorkflowLink";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { CheckCircle2, ShoppingCart, XCircle, X, Eye, RefreshCw, Loader, Package, Phone, Building2 } from "lucide-react";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import { customerPortalApi, customersApi } from "@/lib/api";
import type { PortalOrder, OrderStatus } from "@/types/portal";
import type { Customer } from "@/types/customer";
import AsyncSelect, { type AsyncOption } from "@/components/ui/AsyncSelect";
import Pagination from "@/components/ui/Pagination";
import { NiceSelect, type SelectOption } from "@/components/ui/NiceSelect";
import { FloatingTextarea } from "@/components/ui/FloatingField";
import { apiMessage } from "@/lib/apiMessage";
import { toast } from "@/components/notifications/toast";
import { Backdrop } from "@/components/ui/Backdrop";
import { panelMotion } from "@/lib/motion";

type Decision = "confirmed" | "rejected";
type Filters = { status?: OrderStatus; customer?: number };

const LABELS: Record<OrderStatus, string> = {
  pending: "در انتظار بررسی",
  in_process: "در حال بررسی (هماهنگی / حسابداری)",
  in_warehouse: "در انتظار تأیید انباردار",
  confirmed: "تأیید شد",
  partial: "تأیید جزئی",
  rejected: "رد شد / تأمین نشد",
  shipped: "ارسال شد",
  completed: "تکمیل و تسویه شد",
  cancelled: "لغو توسط مشتری",
};

const TONES: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  in_process: "bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300",
  in_warehouse: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300",
  confirmed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  partial: "bg-teal-100 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300",
  rejected: "bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
  shipped: "bg-purple-100 text-purple-700 dark:bg-purple-500/10 dark:text-purple-300",
  completed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
  cancelled: "bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300",
};

const STATUS_OPTIONS: (SelectOption & { value: OrderStatus | "all" })[] = [
  { id: 1, value: "pending", label: "در انتظار بررسی" },
  { id: 2, value: "in_process", label: "در حال بررسی" },
  { id: 3, value: "in_warehouse", label: "در انتظار انبار" },
  { id: 4, value: "confirmed", label: "تأیید شده" },
  { id: 5, value: "partial", label: "تأیید جزئی" },
  { id: 6, value: "shipped", label: "ارسال شده" },
  { id: 7, value: "completed", label: "تکمیل و تسویه شده" },
  { id: 8, value: "rejected", label: "رد شده" },
  { id: 9, value: "cancelled", label: "لغو شده" },
  { id: 10, value: "all", label: "همه وضعیت‌ها" },
];

const money = (n: number) => `${n.toLocaleString("fa-IR")} تومان`;

function StatusPill({
  order,
  size = "sm",
}: {
  order: PortalOrder;
  size?: "sm" | "md";
}) {
  const pad =
    size === "md" ? "px-3 py-1 text-xs" : "px-3 py-1 text-[10.5px]";

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border border-current/20 font-bold ${pad} ${TONES[order.status]}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full bg-current ${order.status === "pending" ? "animate-pulse" : ""}`} />
      {order.status_display || LABELS[order.status]}
    </span>
  );
}

function OrderDetailModal({
  order,
  onDecide,
  onClose,
}: {
  order: PortalOrder;
  onDecide: (d: Decision) => void;
  onClose: () => void;
}) {
  const reduced = useReducedMotion() ?? false;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <Backdrop onClick={onClose} />
      <m.div
        {...panelMotion(false, reduced)}
        className="relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-5 dark:bg-gray-900"
      >
        <div className="mb-4 flex justify-between">
          <div>
            <h2 className="font-black">سفارش #{order.id}</h2>
            <p className="mt-1 text-xs text-gray-500">
              {order.customer_name} · {order.company_name}
            </p>
          </div>

          <button onClick={onClose} aria-label="بستن">
            <X size={18} />
          </button>
        </div>

        <StatusPill order={order} size="md" />
        
        {order.proforma_number && (
          <div className="mt-3 rounded-xl bg-indigo-50 p-3 dark:bg-indigo-500/10">
            <p className="text-xs">
              <span className="font-bold text-indigo-700 dark:text-indigo-300">شماره پیش‌فاکتور:</span>{" "}
              <span className="font-mono text-indigo-900 dark:text-indigo-200">{order.proforma_number}</span>
            </p>
          </div>
        )}
        
        {order.workflow_id && <WorkflowLink id={order.workflow_id} stage={order.workflow_stage_display} />}
        {!!order.warehouse_tasks?.length && <section className="mt-3 rounded-xl border p-3 text-xs"><h3 className="font-bold">پیگیری آماده‌سازی در انبارها</h3>{order.warehouse_tasks.map(t => <p key={t.id}>{t.warehouse_name} · درخواست #{t.id} · {t.status_display}</p>)}</section>}

        <div className="my-4 space-y-2">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex justify-between border-b border-gray-100 py-2 text-sm dark:border-white/10"
            >
              <span>
                {item.product_name} × {item.quantity}
              </span>
              <b>{money(item.line_total)}</b>
            </div>
          ))}
        </div>

        {order.note && (
          <p className="mb-3 rounded-xl bg-gray-50 p-3 text-xs dark:bg-white/5">
            یادداشت مشتری: {order.note}
          </p>
        )}

        {order.staff_note && (
          <p className="mb-3 rounded-xl bg-indigo-50 p-3 text-xs dark:bg-indigo-500/10">
            یادداشت کارشناس: {order.staff_note}
          </p>
        )}

        <p className="mb-4 text-left font-black">
          {money(order.total_price)}
        </p>

        {!order.workflow_id && order.status === "pending" && (
          <div className="flex gap-2">
            <button
              onClick={() => onDecide("confirmed")}
              className="flex-1 rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white"
            >
              تأیید سفارش
            </button>

            <button
              onClick={() => onDecide("rejected")}
              className="flex-1 rounded-xl bg-rose-600 py-3 text-xs font-bold text-white"
            >
              رد سفارش
            </button>
          </div>
        )}

        <button
          onClick={onClose}
          className="mt-2 w-full rounded-xl bg-gray-100 py-3 text-xs font-bold dark:bg-white/10"
        >
          بستن
        </button>
      </m.div>
    </div>
  );
}

function DecisionModal({
  decision,
  busy,
  error,
  note,
  onNote,
  onSubmit,
  onClose,
}: {
  decision: Decision;
  busy: boolean;
  error: string | null;
  note: string;
  onNote: (v: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}) {
  const isReject = decision === "rejected";
  const reduced = useReducedMotion() ?? false;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <Backdrop onClick={() => !busy && onClose()} />
      <m.div
        {...panelMotion(false, reduced)}
        className="relative w-full max-w-md rounded-3xl bg-white p-6 dark:bg-gray-900"
      >
        <h3 className="font-black">
          {isReject ? "رد درخواست مشتری" : "تأیید درخواست مشتری"}
        </h3>

        <p className="mb-4 mt-2 text-xs text-gray-500">
          {isReject
            ? "دلیل رد سفارش را برای مشتری بنویسید. ثبت دلیل الزامی است."
            : "در صورت نیاز یادداشتی برای مشتری ثبت کنید."}
        </p>

        <FloatingTextarea
          id="decision-note"
          label="یادداشت کارشناس"
          value={note}
          onChange={(e) => onNote(e.target.value)}
          rows={4}
        />

        {error && (
          <p className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <button
            disabled={busy || (isReject && !note.trim())}
            onClick={onSubmit}
            className={`flex-1 rounded-xl py-3 text-xs font-bold text-white disabled:opacity-50 ${isReject ? "bg-rose-600" : "bg-emerald-600"
              }`}
          >
            {busy
              ? "در حال ثبت..."
              : isReject
                ? "ثبت رد درخواست"
                : "ثبت تأیید درخواست"}
          </button>

          <button
            disabled={busy}
            onClick={onClose}
            className="rounded-xl bg-gray-100 px-4 py-3 text-xs font-bold dark:bg-white/10"
          >
            انصراف
          </button>
        </div>
      </m.div>
    </div>
  );
}

export default function CustomerOrdersPage() {
  const [statusId, setStatusId] = useState(1);
  const [customer, setCustomer] = useState<AsyncOption | null>(null);
  const [selected, setSelected] = useState<PortalOrder | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const list = usePaginatedList<PortalOrder, Filters>(
    (params, signal) => customerPortalApi.orders.page(params, signal),
    { pageSize: 15, filters: { status: "pending" } }
  );

  const openDecision = (order: PortalOrder, value: Decision) => {
    setSelected(order);
    setDecision(value);
    setNote("");
    setDecisionError(null);
  };

  const closeDecision = () => {
    if (!busy) {
      setDecision(null);
      setDecisionError(null);
    }
  };

  const submitDecision = async () => {
    if (!selected || !decision || busy) return;
    if (decision === "rejected" && !note.trim()) {
      setDecisionError("دلیل رد سفارش الزامی است");
      return;
    }

    setBusy(true);
    setDecisionError(null);

    try {
      const updated =
        decision === "confirmed"
          ? await customerPortalApi.orders.approve(selected.id, note)
          : await customerPortalApi.orders.reject(selected.id, note);

      setSelected(updated);
      setDecision(null);
      setNote("");

      list.refetch();

      toast.success(
        decision === "confirmed"
          ? "درخواست مشتری با موفقیت تأیید شد"
          : "درخواست مشتری با موفقیت رد شد"
      );
    } catch (error) {
      setDecisionError(
        apiMessage(error, "تغییر وضعیت درخواست مشتری انجام نشد")
      );
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = (id: number) => {
    setStatusId(id);

    const value =
      STATUS_OPTIONS.find((option) => option.id === id)?.value ?? "all";

    list.setFilters({
      ...list.filters,
      status: value === "all" ? undefined : value,
    });
  };

  const changeCustomer = (option: AsyncOption | null) => {
    setCustomer(option);

    list.setFilters({
      ...list.filters,
      customer: option?.id,
    });
  };

  return (
    <section dir="rtl" className="flex flex-col gap-5 p-3 sm:p-4 md:p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/[.08] dark:bg-indigo-500/[.14]">
            <ShoppingCart size={18} className="text-indigo-500" />
          </div>
          <div>
            <h1 className="text-[15px] font-extrabold text-gray-900 dark:text-white">سفارش‌های مشتریان</h1>
            <p className="mt-0.5 text-[11.5px] text-gray-500 dark:text-gray-400">
              {list.loading ? "در حال بارگذاری..." : `${list.count} سفارش`}
            </p>
          </div>
        </div>
        <button onClick={list.refetch} disabled={list.loading} aria-label="به‌روزرسانی" className="flex h-10 w-10 items-center justify-center rounded-2xl bg-black/[.04] text-gray-500 transition-colors disabled:opacity-50 dark:bg-white/[.06] dark:text-gray-400">
          <RefreshCw size={15} className={list.loading ? "animate-spin" : ""} />
        </button>
      </div>

      <input
        type="search"
        value={list.search}
        onChange={(event) => list.setSearch(event.target.value)}
        placeholder="جستجوی مشتری، شرکت یا موبایل"
        className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-[12px] text-gray-700 outline-none transition-colors focus:border-indigo-400 dark:border-white/10 dark:bg-white/[0.03] dark:text-gray-200"
      />
      <div className="grid gap-2 md:grid-cols-[220px_220px]">
        <NiceSelect
          label="وضعیت"
          options={STATUS_OPTIONS}
          value={statusId}
          onChange={changeStatus}
        />

        <AsyncSelect<Customer>
          label="فیلتر مشتری"
          placeholder="انتخاب مشتری..."
          emptyText="مشتری پیدا نشد"
          value={customer?.id ?? null}
          selected={customer}
          fetcher={(params, signal) => customersApi.page(params, signal)}
          toOption={(item) => ({
            id: item.id,
            label: item.full_name,
            sub: item.company_name,
          })}
          onChange={changeCustomer}
        />
      </div>

      {customer && (
        <button
          onClick={() => changeCustomer(null)}
          className="mb-3 text-xs text-indigo-600"
        >
          حذف فیلتر مشتری ×
        </button>
      )}

      {list.loading ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16">
          <Loader size={24} className="animate-spin text-indigo-500" />
          <p className="text-[12.5px] text-gray-500 dark:text-gray-400">در حال دریافت لیست سفارش‌ها...</p>
        </div>
      ) : list.error ? (
        <div className="py-12 text-center text-sm text-rose-500">
          دریافت سفارش‌ها انجام نشد{" "}
          <button onClick={list.refetch} className="underline">
            تلاش مجدد
          </button>
        </div>
      ) : !list.data.length ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-[12.5px] text-gray-500 dark:text-gray-400">
          <ShoppingCart size={28} className="text-gray-300 dark:text-gray-700" />
          سفارشی با این فیلتر پیدا نشد
        </div>
      ) : (
        <m.div layout className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.data.map((order) => (
            <m.article
              key={order.id}
              initial="idle"
              whileHover="hover"
              className="relative flex min-h-[130px] min-w-0 flex-col gap-3 overflow-hidden rounded-2xl border border-black/[.06] bg-[#fafafa] p-4 shadow-[0_2px_16px_rgba(0,0,0,.04)] dark:border-white/[.06] dark:bg-white/[.02] dark:shadow-[0_2px_24px_rgba(0,0,0,.2)]"
            >
              <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
                <defs>
                  <linearGradient id={`order-border-${order.id}`}>
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                </defs>
                <m.rect x="1" y="1" width="calc(100% - 2px)" height="calc(100% - 2px)" rx="15" fill="none"
                  stroke={`url(#order-border-${order.id})`} strokeWidth="1.5"
                  variants={{ idle: { pathLength: 0, opacity: 0 }, hover: { pathLength: 1, opacity: 1 } }}
                  transition={{ duration: 0.55 }} />
              </svg>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <StatusPill order={order} />
                <div className="flex items-center gap-1.5">
                  <button onClick={() => setSelected(order)} title="مشاهده سفارش" className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
                    <Eye size={14} />
                  </button>

                {!order.workflow_id && order.status === "pending" && (
                  <>
                    <button
                      onClick={() => openDecision(order, "confirmed")}
                      aria-label="تأیید"
                      className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500"
                    >
                      <CheckCircle2 size={14} />
                    </button>

                    <button
                      onClick={() => openDecision(order, "rejected")}
                      aria-label="رد"
                      className="flex h-7 w-7 items-center justify-center rounded-xl bg-red-500/10 text-red-500"
                    >
                      <XCircle size={14} />
                    </button>
                  </>
                )}
                </div>
              </div>
              <button onClick={() => setSelected(order)} className="flex flex-col gap-1 break-words text-right">
                <span className="text-[13.5px] font-extrabold leading-tight text-gray-800 dark:text-gray-100">
                  #{order.id} · {order.customer_name}
                </span>
                <span className="text-[12px] leading-6 text-gray-500 dark:text-gray-400">{money(order.total_price)}</span>
              </button>
              {order.workflow_id != null && <WorkflowLink id={order.workflow_id} stage={order.workflow_stage_display} />}
              <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-black/5 pt-2.5 text-[10.5px] font-bold text-gray-500 dark:border-white/5 dark:text-gray-400 [&>span]:flex [&>span]:items-center [&>span]:gap-1.5 [&>span]:rounded-full [&>span]:border [&>span]:border-black/[.06] [&>span]:bg-black/[.03] [&>span]:px-2.5 [&>span]:py-1 dark:[&>span]:border-white/[.06] dark:[&>span]:bg-white/[.04]">
                {order.company_name && <span><Building2 size={11} />{order.company_name}</span>}
                {order.customer_phone && <span><Phone size={11} /><bdi>{order.customer_phone}</bdi></span>}
                <span><Package size={11} />{order.items.length} قلم</span>
              </div>
              <time dateTime={order.created_at} className="text-[10.5px] text-gray-400">
                {new Date(order.created_at).toLocaleString("fa-IR")}
              </time>
            </m.article>
          ))}
        </m.div>
      )}

      {list.totalPages > 1 && (
        <div className="mt-6">
          <Pagination
            page={list.page}
            totalPages={list.totalPages}
            onChange={list.setPage}
          />
        </div>
      )}

      <AnimatePresence>
        {selected && (
          <OrderDetailModal
            key="detail"
            order={selected}
            onDecide={(value) => openDecision(selected, value)}
            onClose={() => setSelected(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {decision && selected && (
          <DecisionModal
            key="decision"
            decision={decision}
            busy={busy}
            error={decisionError}
            note={note}
            onNote={setNote}
            onSubmit={() => void submitDecision()}
            onClose={closeDecision}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
