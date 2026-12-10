"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Archive,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  ImageIcon,
  Info,
  Loader2,
  Package,
  RefreshCw,
  Truck,
  User,
  X,
  XCircle,
  ZoomIn,
} from "lucide-react";
import { orderWorkflowApi } from "@/lib/api/orderWorkflow";
import { apiMessage } from "@/lib/apiMessage";
import { toast } from "@/components/notifications/toast";
import type {
  ApproveWorkflowPayload,
  PaymentWorkflowPayload,
  ShipWorkflowPayload,
  OrderWorkflowDetail,
  WorkflowAction,
  WorkflowEvent,
  WorkflowPayment,
} from "@/types/orderWorkflow";
import { STAGES } from "./stages";
import WorkflowOrderInput from "./WorkflowOrderInput";

type FormAction = Exclude<WorkflowAction, "sync">;

const ACTION_CONFIG: Record<
  FormAction,
  { icon: typeof Check; label: string; tone: string; description: string; submit: string }
> = {
  approve: {
    icon: CheckCircle2,
    label: "تأیید",
    tone: "bg-green-500 text-white hover:bg-green-600",
    description: "این مرحله را تأیید کنید تا سفارش به مرحلهٔ بعد برود.",
    submit: "تأیید و ارسال به مرحلهٔ بعد",
  },
  reject: {
    icon: XCircle,
    label: "رد سفارش",
    tone: "bg-red-500 text-white hover:bg-red-600",
    description: "با رد کردن، فرایند سفارش لغو می‌شود و تسک‌های انبار آن هم لغو می‌شوند.",
    submit: "رد سفارش",
  },
  ship: {
    icon: Truck,
    label: "ثبت ارسال",
    tone: "bg-blue-500 text-white hover:bg-blue-600",
    description: "اطلاعات ارسال محموله را ثبت کنید.",
    submit: "ثبت ارسال",
  },
  add_payment: {
    icon: DollarSign,
    label: "ثبت وصولی",
    tone: "bg-indigo-500 text-white hover:bg-indigo-600",
    description: "دریافت وجه از مشتری را ثبت کنید. با وصول کامل، فرایند بسته می‌شود.",
    submit: "ثبت وصولی",
  },
  close: {
    icon: Archive,
    label: "بستن دستی وصول",
    tone: "bg-gray-700 text-white hover:bg-gray-800",
    description: "وصول مطالبات را بدون دریافت کامل مبلغ ببندید. دلیل بستن الزامی است.",
    submit: "بستن سفارش",
  },
};

const PAYMENT_METHOD_OPTIONS = [
  { value: "", label: "مشخص نشده" },
  { value: "cash", label: "نقد" },
  { value: "check", label: "چک" },
  { value: "card", label: "کارت به کارت" },
  { value: "transfer", label: "واریز بانکی" },
  { value: "pos", label: "دستگاه کارتخوان" },
  { value: "credit", label: "اعتبار" },
  { value: "other", label: "سایر" },
];

const inputCls =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white";

const toDigits = (v: string) =>
  v.replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632)).replace(/\D/g, "");

const money = (val: string | number | null | undefined) => {
  if (val == null || val === "") return "—";
  const n = Number(val);
  return Number.isFinite(n) ? `${Math.round(n).toLocaleString("fa-IR")} تومان` : "—";
};

const fmtDateTime = (iso?: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("fa-IR", { dateStyle: "short", timeStyle: "short" });
};

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300">
        {label}
        {required && <span className="mr-1 text-red-500">*</span>}
      </span>
      {children}
      {hint && <span className="text-[10.5px] text-gray-500 dark:text-gray-400">{hint}</span>}
    </label>
  );
}

function ActionForm({
  action,
  detail,
  submitting,
  onSubmit,
  onCancel,
}: {
  action: FormAction;
  detail: OrderWorkflowDetail;
  submitting: boolean;
  onSubmit: (payload: Record<string, unknown>) => void;
  onCancel: () => void;
}) {
  const remaining = Math.round(Number(detail.remaining_amount) || 0);
  const noteRequired = Boolean(detail.note_required) && (action === "approve" || action === "ship");
  const isCredit = action === "approve" && detail.stage === "accounting_credit";
  const needsAmount = isCredit && detail.mode === "photo";

  const [note, setNote] = useState("");
  const [proformaNumber, setProformaNumber] = useState("");
  const [proformaAmount, setProformaAmount] = useState("");
  const [reason, setReason] = useState("");
  const [tracking, setTracking] = useState("");
  const [when, setWhen] = useState("");
  const [amount, setAmount] = useState(action === "add_payment" && remaining > 0 ? String(remaining) : "");
  const [method, setMethod] = useState("");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");

  const iso = (local: string) => (local ? new Date(local).toISOString() : undefined);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const text = note.trim();
    switch (action) {
      case "approve": {
        if (noteRequired && !text) return setError("در سفارش عکسی، نوشتن توضیحات الزامی است");
        const payload: Record<string, unknown> = { note: text || undefined };
        if (isCredit) payload.proforma_number = proformaNumber.trim() || undefined;
        if (needsAmount) {
          const n = Number(proformaAmount);
          if (!n || n <= 0) return setError("مبلغ پیش‌فاکتور الزامی است و باید بیشتر از صفر باشد");
          payload.proforma_amount = n;
        }
        return onSubmit(payload);
      }
      case "reject":
        if (!reason.trim()) return setError("دلیل رد الزامی است");
        return onSubmit({ reason: reason.trim() });
      case "ship":
        if (noteRequired && !text) return setError("در سفارش عکسی، توضیحات ارسال الزامی است");
        return onSubmit({
          tracking_code: tracking.trim() || undefined,
          shipping_note: text || undefined,
          shipped_at: iso(when),
        });
      case "add_payment": {
        const n = Number(amount);
        if (!n || n <= 0) return setError("مبلغ باید بیشتر از صفر باشد");
        if (n > remaining) return setError(`مبلغ بیشتر از مانده (${money(remaining)}) است`);
        return onSubmit({
          amount: n,
          method: method || undefined,
          reference: reference.trim() || undefined,
          paid_at: iso(when),
          note: text || undefined,
        });
      }
      case "close":
        if (!text) return setError("دلیل بستن الزامی است");
        return onSubmit({ note: text });
    }
  }

  const noteField = (label: string, required: boolean, placeholder = "توضیحات") => (
    <Field label={label} required={required}>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className={`${inputCls} resize-none`} placeholder={placeholder} />
    </Field>
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {action === "approve" && (
        <>
          {isCredit && (
            <Field label="شمارهٔ پیش‌فاکتور">
              <input value={proformaNumber} onChange={(e) => setProformaNumber(e.target.value)} className={inputCls} placeholder="اختیاری" />
            </Field>
          )}
          {needsAmount && (
            <Field label="مبلغ پیش‌فاکتور (تومان)" required hint={proformaAmount ? money(proformaAmount) : "این مبلغ، مبلغ قابل وصول سفارش می‌شود"}>
              <input inputMode="numeric" value={proformaAmount} onChange={(e) => setProformaAmount(toDigits(e.target.value))} className={inputCls} placeholder="مثلاً ۱۵۰۰۰۰۰" />
            </Field>
          )}
          {noteField("توضیحات", noteRequired, noteRequired ? "توضیحات الزامی است" : "اختیاری")}
        </>
      )}

      {action === "reject" && (
        <Field label="دلیل رد" required>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} className={`${inputCls} resize-none`} placeholder="دلیل رد این سفارش را بنویسید…" />
        </Field>
      )}

      {action === "ship" && (
        <>
          <Field label="کد رهگیری / بارنامه">
            <input value={tracking} onChange={(e) => setTracking(e.target.value)} className={inputCls} placeholder="اختیاری" />
          </Field>
          <Field label="زمان ارسال" hint="اگر خالی بماند، زمان فعلی ثبت می‌شود">
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={inputCls} />
          </Field>
          {noteField("توضیحات ارسال", noteRequired, noteRequired ? "توضیحات الزامی است" : "اختیاری")}
        </>
      )}

      {action === "add_payment" && (
        <>
          <div className="rounded-lg bg-indigo-50 p-3 text-xs text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-300">
            <span className="font-bold">مانده قابل دریافت:</span> {money(remaining)}
            {remaining > 0 && (
              <button type="button" onClick={() => setAmount(String(remaining))} className="mr-2 underline">
                وصول کامل
              </button>
            )}
          </div>
          <Field label="مبلغ دریافتی (تومان)" required hint={amount ? money(amount) : undefined}>
            <input inputMode="numeric" value={amount} onChange={(e) => setAmount(toDigits(e.target.value))} className={inputCls} />
          </Field>
          <Field label="نحوهٔ پرداخت">
            <select value={method} onChange={(e) => setMethod(e.target.value)} className={inputCls}>
              {PAYMENT_METHOD_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="شمارهٔ مرجع / پیگیری">
            <input value={reference} onChange={(e) => setReference(e.target.value)} className={inputCls} placeholder="شماره چک، کد پیگیری…" />
          </Field>
          <Field label="زمان پرداخت" hint="اگر خالی بماند، زمان فعلی ثبت می‌شود">
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={inputCls} />
          </Field>
          {noteField("یادداشت", false, "اختیاری")}
        </>
      )}

      {action === "close" && (
        <>
          <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            با بستن دستی، سفارش نهایی می‌شود و دیگر قابل تغییر نیست.
          </div>
          {noteField("دلیل بستن", true, "دلیل بستن وصول را بنویسید…")}
        </>
      )}

      {error && (
        <p role="alert" className="flex items-center gap-1.5 text-[11.5px] font-medium text-red-600 dark:text-red-400">
          <AlertCircle size={13} />
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={submitting} className="rounded-lg px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:text-gray-300 dark:hover:bg-white/5">
          انصراف
        </button>
        <button type="submit" disabled={submitting} className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold disabled:opacity-50 ${ACTION_CONFIG[action].tone}`}>
          {submitting && <Loader2 size={14} className="animate-spin" />}
          {ACTION_CONFIG[action].submit}
        </button>
      </div>
    </form>
  );
}

function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400">{label}</p>
      <p className={`mt-1 break-words text-sm font-bold ${tone ?? "text-gray-900 dark:text-white"}`}>{value}</p>
    </div>
  );
}

function Card({ title, icon: Icon, children }: { title: string; icon: typeof Clock; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200 p-4 dark:border-white/10">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-white">
        <Icon size={16} />
        {title}
      </h3>
      {children}
    </section>
  );
}

function Lightbox({ src, onClose }: { src: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4" onClick={onClose} role="dialog" aria-label="عکس سفارش">
      <button type="button" aria-label="بستن" onClick={onClose} className="absolute left-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20">
        <X size={20} />
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="عکس سفارش" className="max-h-full max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
    </div>
  );
}

function StageStepper({ detail }: { detail: OrderWorkflowDetail }) {
  const current = STAGES.findIndex((s) => s.key === detail.stage);
  const done = detail.status === "completed";
  const cancelled = detail.status === "cancelled";
  return (
    <ol className="scrollbar-none flex gap-1.5 overflow-x-auto pb-1" aria-label="مراحل فرایند">
      {STAGES.map((s, i) => {
        const passed = done || i < current;
        const active = i === current && !done && !cancelled;
        const stopped = i === current && cancelled;
        return (
          <li
            key={s.key}
            aria-current={active ? "step" : undefined}
            className={`flex min-w-[96px] flex-1 flex-col items-center gap-1 rounded-xl border px-2 py-2 text-center ${
              active ? "shadow-sm" : "border-gray-200 dark:border-white/10"
            } ${stopped ? "border-red-300 bg-red-50 dark:border-red-500/40 dark:bg-red-500/10" : ""}`}
            style={active ? { borderColor: `${s.color}66`, backgroundColor: `${s.color}14` } : undefined}
          >
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
              style={{ backgroundColor: passed || active ? s.color : stopped ? "#ef4444" : "#9ca3af" }}
            >
              {passed ? <Check size={12} /> : stopped ? <X size={12} /> : (i + 1).toLocaleString("fa-IR")}
            </span>
            <span className={`text-[10px] font-bold ${active || passed ? "text-gray-800 dark:text-gray-100" : "text-gray-400"}`}>{s.short}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function WorkflowDetailModal({
  workflowId,
  isAdmin,
  onUpdated,
  onClose,
}: {
  workflowId: number;
  isAdmin: boolean;
  onUpdated: () => void;
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<OrderWorkflowDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeAction, setActiveAction] = useState<FormAction | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [zoom, setZoom] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setDetail(await orderWorkflowApi.get(workflowId));
    } catch (err) {
      setError(true);
      toast.error(apiMessage(err, "خطا در دریافت جزئیات"));
    } finally {
      setLoading(false);
    }
  }, [workflowId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !submitting && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, submitting]);

  const afterChange = useCallback(
    (data: OrderWorkflowDetail) => {
      setDetail(data);
      setActiveAction(null);
      onUpdated();
    },
    [onUpdated],
  );

  const runAction = useCallback(
    async (action: FormAction, payload: Record<string, unknown>) => {
      setSubmitting(true);
      try {
        let data: OrderWorkflowDetail;
        switch (action) {
          case "approve":
            data = await orderWorkflowApi.approve(workflowId, payload as ApproveWorkflowPayload);
            toast.success(data.status === "active" ? `تأیید شد؛ سفارش در «${data.stage_display}» است` : "تأیید شد");
            break;
          case "reject":
            data = await orderWorkflowApi.reject(workflowId, payload as { reason: string });
            toast.success("سفارش رد شد");
            break;
          case "ship":
            data = await orderWorkflowApi.ship(workflowId, payload as ShipWorkflowPayload);
            toast.success("ارسال ثبت شد");
            break;
          case "add_payment":
            data = await orderWorkflowApi.addPayment(workflowId, payload as unknown as PaymentWorkflowPayload);
            toast.success(data.status === "completed" ? "وصول کامل شد و فرایند بسته شد" : "وصولی ثبت شد");
            break;
          case "close":
            data = await orderWorkflowApi.close(workflowId, payload as { note: string });
            toast.success("وصول بسته شد");
            break;
        }
        afterChange(data);
      } catch (err) {
        toast.error(apiMessage(err, "خطا در انجام عملیات"));
      } finally {
        setSubmitting(false);
      }
    },
    [workflowId, afterChange],
  );

  const runSync = useCallback(async () => {
    setSubmitting(true);
    try {
      const data = await orderWorkflowApi.sync(workflowId);
      toast.success(`بررسی مجدد انجام شد؛ مرحلهٔ فعلی: ${data.stage_display}`);
      afterChange(data);
    } catch (err) {
      toast.error(apiMessage(err, "بررسی مجدد انجام نشد"));
    } finally {
      setSubmitting(false);
    }
  }, [workflowId, afterChange]);

  const actions = (detail?.available_actions ?? []).filter((a): a is FormAction => a !== "sync" && a in ACTION_CONFIG);
  const active = detail?.status === "active";
  const isPhoto = detail?.mode === "photo";
  const isTask = detail ? detail.customer_order == null : false;
  const needsContent = Boolean(detail && active && isTask && detail.stage === "marketing_review" && !detail.mode);
  const collected = Number(detail?.collected_amount) || 0;
  const receivable = Number(detail?.receivable_amount) || 0;
  const percent = receivable > 0 ? Math.min(100, Math.round((collected / receivable) * 100)) : 0;

  let waiting: string | null = null;
  if (detail && active && actions.length === 0) {
    waiting =
      detail.stage === "warehouse" && !isPhoto
        ? "این سفارش منتظر تأیید انباردار است. با پایان همهٔ تسک‌های انبار، خودکار به مرحلهٔ بعد می‌رود."
        : `در انتظار اقدام ${detail.department ? `«${detail.department}»` : "دپارتمان مسئول"}. در این مرحله کاری برای شما نیست.`;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={() => !submitting && onClose()}
    >
      <motion.div
        initial={{ scale: 0.95, y: 10 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`جزئیات فرایند سفارش ${workflowId}`}
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-gray-900"
        dir="rtl"
      >
        <div className="flex items-center justify-between border-b border-gray-200 p-5 dark:border-white/10">
          <div className="flex min-w-0 items-center gap-3">
            <Package className="shrink-0 text-indigo-600 dark:text-indigo-400" size={24} />
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-gray-900 dark:text-white">فرایند سفارش #{workflowId.toLocaleString("fa-IR")}</h2>
              {detail && <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">{detail.task_title}</p>}
            </div>
          </div>
          <button onClick={onClose} aria-label="بستن" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading && !detail ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin text-indigo-600" size={32} />
            </div>
          ) : error || !detail ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12">
              <AlertCircle className="text-red-500" size={32} />
              <p className="text-sm text-gray-600 dark:text-gray-400">خطا در بارگذاری اطلاعات</p>
              <button onClick={loadDetail} className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-600">
                تلاش دوباره
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <StageStepper detail={detail} />

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-gray-50 p-4 dark:bg-white/5">
                <Stat label="مرحلهٔ فعلی" value={detail.stage_display} />
                <Stat
                  label="وضعیت"
                  value={detail.status_display}
                  tone={detail.status === "completed" ? "text-emerald-600" : detail.status === "cancelled" ? "text-rose-600" : "text-sky-600"}
                />
                {detail.department && <Stat label="دپارتمان فعلی" value={detail.department} />}
                {detail.mode && <Stat label="نوع سفارش" value={detail.mode_display || (isPhoto ? "عکس" : "اقلام")} />}
              </div>

              {detail.status === "cancelled" && detail.cancel_reason && (
                <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  <XCircle size={16} className="mt-0.5 shrink-0" />
                  <div>
                    <p className="font-extrabold">علت لغو / رد</p>
                    <p className="mt-1 whitespace-pre-wrap">{detail.cancel_reason}</p>
                  </div>
                </div>
              )}

              {(actions.length > 0 || waiting || needsContent || (isAdmin && active && detail.stage === "warehouse")) && (
                <section className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
                  {activeAction ? (
                    <>
                      <h3 className="mb-1 flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-white">
                        {(() => {
                          const Icon = ACTION_CONFIG[activeAction].icon;
                          return <Icon size={16} />;
                        })()}
                        {ACTION_CONFIG[activeAction].label}
                      </h3>
                      <p className="mb-4 text-xs text-gray-600 dark:text-gray-400">{ACTION_CONFIG[activeAction].description}</p>
                      <ActionForm
                        key={activeAction}
                        action={activeAction}
                        detail={detail}
                        submitting={submitting}
                        onSubmit={(p) => runAction(activeAction, p)}
                        onCancel={() => setActiveAction(null)}
                      />
                    </>
                  ) : (
                    <>
                      <h3 className="mb-3 text-sm font-extrabold text-gray-900 dark:text-white">اقدام شما</h3>
                      {needsContent && (
                        <p className="mb-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-[11.5px] text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                          <Info size={14} className="mt-0.5 shrink-0" />
                          قبل از تأیید بازاریابی باید اقلام یا عکس سفارش ثبت شود.
                        </p>
                      )}
                      {waiting && <p className="mb-3 text-xs text-gray-600 dark:text-gray-400">{waiting}</p>}
                      <div className="flex flex-wrap gap-2">
                        {actions.map((a) => {
                          const cfg = ACTION_CONFIG[a];
                          const Icon = cfg.icon;
                          return (
                            <button key={a} onClick={() => setActiveAction(a)} className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-all ${cfg.tone}`}>
                              <Icon size={16} />
                              {cfg.label}
                            </button>
                          );
                        })}
                        {isAdmin && active && detail.stage === "warehouse" && (
                          <button onClick={runSync} disabled={submitting} className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-gray-200">
                            <RefreshCw size={15} className={submitting ? "animate-spin" : ""} />
                            بررسی مجدد پیشروی خودکار
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </section>
              )}

              {detail.can_edit_order && (
                <WorkflowOrderInput key={`${detail.mode ?? "none"}-${detail.items?.length ?? 0}-${detail.order_image ?? ""}`} detail={detail} onSaved={afterChange} />
              )}

              <Card title="مشخصات سفارش" icon={Package}>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Stat label="مشتری" value={detail.customer_name || "—"} />
                  <Stat label="مرجع" value={detail.customer_order ? `سفارش پرتال ${detail.customer_order.toLocaleString("fa-IR")}` : `تسک ${detail.task.toLocaleString("fa-IR")}`} />
                  <Stat label="مبلغ قابل وصول" value={receivable > 0 ? money(receivable) : "هنوز تعیین نشده"} />
                  <Stat label="وصول‌شده" value={money(collected)} tone="text-emerald-600 dark:text-emerald-400" />
                  <Stat label="مانده" value={money(detail.remaining_amount)} tone="text-amber-600 dark:text-amber-400" />
                  {detail.proforma_number && <Stat label="شمارهٔ پیش‌فاکتور" value={detail.proforma_number} />}
                  {detail.credit_note && <Stat label="توضیح حسابداری" value={detail.credit_note} />}
                  {detail.credit_checked_at && <Stat label="زمان بررسی اعتبار" value={fmtDateTime(detail.credit_checked_at)} />}
                  {detail.tracking_code && <Stat label="کد رهگیری" value={detail.tracking_code} />}
                  {detail.shipped_at && <Stat label="زمان ارسال" value={fmtDateTime(detail.shipped_at)} />}
                  {detail.shipping_note && <Stat label="توضیحات ارسال" value={detail.shipping_note} />}
                </div>
                {receivable > 0 && (
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-[10.5px] text-gray-500">
                      <span>پیشرفت وصول</span>
                      <span>{percent.toLocaleString("fa-IR")}٪</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
                      <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                )}
              </Card>

              {detail.items && detail.items.length > 0 && (
                <Card title="اقلام سفارش" icon={Package}>
                  <ul className="divide-y divide-gray-100 dark:divide-white/10">
                    {detail.items.map((it) => (
                      <li key={it.id} className="flex items-center justify-between py-2 text-xs">
                        <span className="font-bold text-gray-800 dark:text-gray-100">{it.product_name}</span>
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 font-bold dark:bg-white/10">{Number(it.quantity).toLocaleString("fa-IR")}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              {isPhoto && detail.order_image && (
                <Card title="عکس سفارش" icon={ImageIcon}>
                  <button type="button" onClick={() => setZoom(true)} className="group relative block w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-50 dark:border-white/10 dark:bg-white/5" aria-label="بزرگ‌نمایی عکس سفارش">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={detail.order_image} alt="عکس سفارش" className="mx-auto max-h-[420px] w-auto object-contain" />
                    <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10px] font-bold text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                      <ZoomIn size={12} />
                      بزرگ‌نمایی
                    </span>
                  </button>
                  {(detail.order_image_uploaded_by_name || detail.order_image_uploaded_at) && (
                    <p className="mt-2 text-[10.5px] text-gray-500 dark:text-gray-400">
                      بارگذاری توسط {detail.order_image_uploaded_by_name || "—"} · {fmtDateTime(detail.order_image_uploaded_at)}
                    </p>
                  )}
                  {detail.stage === "warehouse" && actions.includes("approve") && (
                    <p className="mt-3 flex items-start gap-2 rounded-xl bg-purple-50 p-3 text-[11.5px] text-purple-800 dark:bg-purple-500/10 dark:text-purple-300">
                      <Info size={14} className="mt-0.5 shrink-0" />
                      عکس را با موجودی انبار تطبیق دهید و بعد با نوشتن توضیحات، مرحلهٔ انبار را تأیید کنید.
                    </p>
                  )}
                </Card>
              )}

              {detail.payments.length > 0 && (
                <Card title="وصولی‌ها" icon={CreditCard}>
                  <div className="flex flex-col gap-2">
                    {detail.payments.map((p: WorkflowPayment) => (
                      <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 p-3 dark:bg-white/5">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-gray-900 dark:text-white">{money(p.amount)}</p>
                          <p className="mt-0.5 text-[10.5px] text-gray-500 dark:text-gray-400">
                            {[p.method_display || p.method, p.reference && `مرجع: ${p.reference}`, p.note].filter(Boolean).join(" · ") || "—"}
                          </p>
                        </div>
                        <p className="shrink-0 text-[10.5px] text-gray-500 dark:text-gray-400">{fmtDateTime(p.paid_at ?? p.created_at)}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {detail.events.length > 0 && (
                <Card title="تاریخچهٔ رویدادها" icon={Clock}>
                  <ol className="relative flex flex-col gap-3 border-r-2 border-gray-100 pr-4 dark:border-white/10">
                    {detail.events.map((ev: WorkflowEvent) => (
                      <li key={ev.id} className="relative">
                        <span className="absolute -right-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-white dark:ring-gray-900" />
                        <p className="text-xs font-bold text-gray-900 dark:text-white">
                          {ev.action_display}
                          {ev.to_stage_display && ev.to_stage !== ev.from_stage && (
                            <span className="mr-2 font-medium text-gray-500">← {ev.to_stage_display}</span>
                          )}
                        </p>
                        {ev.note && <p className="mt-1 whitespace-pre-wrap text-[11.5px] text-gray-600 dark:text-gray-400">{ev.note}</p>}
                        <p className="mt-1 flex items-center gap-1.5 text-[10.5px] text-gray-500 dark:text-gray-400">
                          <User size={10} />
                          {ev.actor_name || "سیستم"}
                          <span>·</span>
                          {fmtDateTime(ev.created_at)}
                        </p>
                      </li>
                    ))}
                  </ol>
                </Card>
              )}
            </div>
          )}
        </div>
      </motion.div>
      <AnimatePresence>{zoom && detail?.order_image && <Lightbox src={detail.order_image} onClose={() => setZoom(false)} />}</AnimatePresence>
    </motion.div>
  );
}
