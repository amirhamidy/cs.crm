"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  CheckCircle2,
  XCircle,
  Truck,
  DollarSign,
  Archive,
  Clock,
  User,
  Package,
  Calendar,
  CreditCard,
  FileText,
  AlertCircle,
  Loader2,
  Warehouse,
  ImageIcon,
} from "lucide-react";
import { orderWorkflowApi } from "@/lib/api/orderWorkflow";
import { apiMessage } from "@/lib/apiMessage";
import { toast } from "@/components/notifications/toast";
import {
  OrderWorkflowDetail,
  WorkflowAction,
  WorkflowEvent,
  WorkflowPayment,
  WorkflowStage,
} from "@/types/orderWorkflow";
import { STAGES } from "./OrderWorkflowPage";
import OrderEntryEditor from "./OrderEntryEditor";

const ACTION_CONFIG: Record<
  Exclude<WorkflowAction, 'sync'>,
  {
    icon: any;
    label: string;
    tone: string;
    description: string;
  }
> = {
  approve: {
    icon: CheckCircle2,
    label: "تأیید و ارسال به مرحلهٔ بعد",
    tone: "bg-green-500 text-white hover:bg-green-600",
    description: "این سفارش را تأیید کنید و به مرحلهٔ بعدی ارسال کنید",
  },
  reject: {
    icon: XCircle,
    label: "رد و برگشت",
    tone: "bg-red-500 text-white hover:bg-red-600",
    description: "این سفارش را رد کنید و به مرحلهٔ قبل برگردانید",
  },
  ship: {
    icon: Truck,
    label: "ثبت ارسال",
    tone: "bg-blue-500 text-white hover:bg-blue-600",
    description: "اطلاعات ارسال محموله را ثبت کنید",
  },
  add_payment: {
    icon: DollarSign,
    label: "ثبت پرداخت",
    tone: "bg-indigo-500 text-white hover:bg-indigo-600",
    description: "دریافت وجه از مشتری را ثبت کنید",
  },
  close: {
    icon: Archive,
    label: "بستن و نهایی‌سازی",
    tone: "bg-gray-700 text-white hover:bg-gray-800",
    description: "سفارش را نهایی و بسته‌شده علامت بزنید",
  },
};

const PAYMENT_METHOD_OPTIONS = [
  { value: "cash", label: "نقد" },
  { value: "check", label: "چک" },
  { value: "card", label: "کارت به کارت" },
  { value: "transfer", label: "واریز بانکی" },
  { value: "pos", label: "دستگاه کارتخوان" },
  { value: "credit", label: "اعتبار" },
  { value: "other", label: "سایر" },
];

function money(val: string | number | null | undefined): string {
  if (val == null) return "—";
  const n = typeof val === "string" ? parseFloat(val) : val;
  if (!isFinite(n)) return "—";
  return new Intl.NumberFormat("fa-IR").format(Math.round(n)) + " ریال";
}

function FormField({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-bold text-gray-700 dark:text-gray-300">
        {label}
        {required && <span className="text-red-500 mr-1">*</span>}
      </label>
      {children}
      {error && (
        <p className="text-[10px] text-red-600 dark:text-red-400 flex items-center gap-1">
          <AlertCircle size={10} />
          {error}
        </p>
      )}
    </div>
  );
}

function ActionFormApprove({
  onSubmit,
  onCancel,
  submitting,
  noteRequired = false,
  proformaAmountRequired = false,
}: {
  onSubmit: (data: { note?: string; proforma_number?: string; proforma_amount?: number }) => void;
  onCancel: () => void;
  submitting: boolean;
  noteRequired?: boolean;
  proformaAmountRequired?: boolean;
}) {
  const [note, setNote] = useState("");
  const [proformaNumber, setProformaNumber] = useState("");
  const [proformaAmount, setProformaAmount] = useState("");
  const [formError, setFormError] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (noteRequired && !note.trim()) {
          setFormError("ثبت توضیحات برای این مرحله الزامی است");
          return;
        }
        const amount = Number(proformaAmount.replace(/,/g, ""));
        if (proformaAmountRequired && (!Number.isInteger(amount) || amount <= 0)) {
          setFormError("مبلغ پیش‌فاکتور باید عدد صحیح بزرگ‌تر از صفر باشد");
          return;
        }
        setFormError("");
        onSubmit({
          note: note.trim() || undefined,
          proforma_number: proformaNumber.trim() || undefined,
          proforma_amount: proformaAmountRequired ? amount : undefined,
        });
      }}
      className="flex flex-col gap-4"
    >
      <FormField label="شماره پیش‌فاکتور">
        <input
          type="text"
          value={proformaNumber}
          onChange={(e) => setProformaNumber(e.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white"
          placeholder="اختیاری"
        />
      </FormField>

      {proformaAmountRequired && (
        <FormField label="مبلغ پیش‌فاکتور (ریال)" required>
          <input
            type="text"
            inputMode="numeric"
            value={proformaAmount}
            onChange={(e) => setProformaAmount(e.target.value.replace(/[^0-9]/g, ""))}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white"
            placeholder="مبلغ را به ریال وارد کنید"
          />
        </FormField>
      )}

      <FormField label="یادداشت" required={noteRequired}>
        <textarea
          value={note}
          rows={3}
          required={noteRequired}
          onChange={(e) => { setNote(e.target.value); setFormError(""); }}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white resize-none"
          placeholder={noteRequired ? "توضیحات این مرحله را وارد کنید" : "توضیحات اختیاری"}
        />
      </FormField>
      {formError && <p className="text-xs font-semibold text-red-600">{formError}</p>}

      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-lg px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5 disabled:opacity-50"
        >
          لغو
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-green-500 px-4 py-2 text-sm font-bold text-white hover:bg-green-600 disabled:opacity-50 flex items-center gap-2"
        >
          {submitting && <Loader2 size={14} className="animate-spin" />}
          تأیید و ارسال
        </button>
      </div>
    </form>
  );
}

function ActionFormReject({
  onSubmit,
  onCancel,
  submitting,
}: {
  onSubmit: (data: { reason: string }) => void;
  onCancel: () => void;
  submitting: boolean;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!reason.trim()) {
          setError("دلیل رد الزامی است");
          return;
        }
        onSubmit({ reason: reason.trim() });
      }}
      className="flex flex-col gap-4"
    >
      <FormField label="دلیل رد" required error={error}>
        <textarea
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError("");
          }}
          rows={4}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white resize-none"
          placeholder="دلیل رد این سفارش را بنویسید..."
          required
        />
      </FormField>

      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-lg px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5 disabled:opacity-50"
        >
          لغو
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-red-500 px-4 py-2 text-sm font-bold text-white hover:bg-red-600 disabled:opacity-50 flex items-center gap-2"
        >
          {submitting && <Loader2 size={14} className="animate-spin" />}
          رد و برگشت
        </button>
      </div>
    </form>
  );
}

function ActionFormShip({
  onSubmit,
  onCancel,
  submitting,
  noteRequired = false,
}: {
  onSubmit: (data: {
    tracking_code?: string;
    shipping_note?: string;
    shipped_at?: string;
  }) => void;
  onCancel: () => void;
  submitting: boolean;
  noteRequired?: boolean;
}) {
  const [trackingNumber, setTrackingNumber] = useState("");
  const [shippingNote, setShippingNote] = useState("");
  const [shippingDate, setShippingDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (noteRequired && !shippingNote.trim()) return;
        onSubmit({
          tracking_code: trackingNumber.trim() || undefined,
          shipping_note: shippingNote.trim() || undefined,
          shipped_at: shippingDate ? new Date(`${shippingDate}T00:00:00`).toISOString() : undefined,
        });
      }}
      className="flex flex-col gap-4"
    >
      <FormField label="کد رهگیری / بارنامه">
        <input
          type="text"
          value={trackingNumber}
          onChange={(e) => setTrackingNumber(e.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white"
          placeholder="شماره پیگیری محموله"
        />
      </FormField>

      <FormField label="تاریخ ارسال">
        <input
          type="date"
          value={shippingDate}
          onChange={(e) => setShippingDate(e.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white"
        />
      </FormField>

      <FormField label="توضیحات ارسال" required={noteRequired}>
        <textarea
          value={shippingNote}
          onChange={(e) => setShippingNote(e.target.value)}
          rows={3}
          required={noteRequired}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white resize-none"
          placeholder={noteRequired ? "توضیحات ارسال الزامی است" : "توضیحات اختیاری"}
        />
      </FormField>

      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-lg px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5 disabled:opacity-50"
        >
          لغو
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-bold text-white hover:bg-blue-600 disabled:opacity-50 flex items-center gap-2"
        >
          {submitting && <Loader2 size={14} className="animate-spin" />}
          ثبت ارسال
        </button>
      </div>
    </form>
  );
}

function ActionFormPayment({
  onSubmit,
  onCancel,
  submitting,
  remainingAmount,
}: {
  onSubmit: (data: {
    amount: string;
    method: string;
    reference?: string;
    paid_at?: string;
    note?: string;
  }) => void;
  onCancel: () => void;
  submitting: boolean;
  remainingAmount: string;
}) {
  const [amount, setAmount] = useState(remainingAmount);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const newErrors: Record<string, string> = {};
        
        const amountNum = Number(amount.replace(/,/g, ""));
        if (!amount || !Number.isInteger(amountNum) || amountNum <= 0) {
          newErrors.amount = "مبلغ باید عدد صحیح بزرگ‌تر از صفر باشد";
        } else if (amountNum > Number(remainingAmount)) {
          newErrors.amount = "مبلغ واردشده از مانده قابل دریافت بیشتر است";
        }

        if (Object.keys(newErrors).length > 0) {
          setErrors(newErrors);
          return;
        }

        onSubmit({
          amount: amount.replace(/,/g, ""),
          method: paymentMethod,
          reference: referenceNumber.trim() || undefined,
          paid_at: paymentDate ? new Date(`${paymentDate}T00:00:00`).toISOString() : undefined,
          note: notes.trim() || undefined,
        });
      }}
      className="flex flex-col gap-4"
    >
      <div className="rounded-lg bg-indigo-50 p-3 dark:bg-indigo-500/10">
        <p className="text-xs text-indigo-800 dark:text-indigo-300">
          <span className="font-bold">مانده قابل دریافت:</span>{" "}
          {money(remainingAmount)}
        </p>
      </div>

      <FormField label="مبلغ دریافتی (ریال)" required error={errors.amount}>
        <input
          type="text"
          inputMode="numeric"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setErrors({ ...errors, amount: "" });
          }}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white"
          placeholder="مبلغ را وارد کنید"
          required
        />
      </FormField>

      <FormField label="نحوهٔ پرداخت" required>
        <select
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white"
          required
        >
          {PAYMENT_METHOD_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="شماره مرجع / شمارهٔ پیگیری">
        <input
          type="text"
          value={referenceNumber}
          onChange={(e) => setReferenceNumber(e.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white"
          placeholder="شماره چک، کد پیگیری و غیره"
        />
      </FormField>

      <FormField label="تاریخ پرداخت">
        <input
          type="date"
          value={paymentDate}
          onChange={(e) => setPaymentDate(e.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white"
        />
      </FormField>

      <FormField label="یادداشت">
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white resize-none"
          placeholder="توضیحات اختیاری"
        />
      </FormField>

      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-lg px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5 disabled:opacity-50"
        >
          لغو
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-600 disabled:opacity-50 flex items-center gap-2"
        >
          {submitting && <Loader2 size={14} className="animate-spin" />}
          ثبت پرداخت
        </button>
      </div>
    </form>
  );
}

function ActionFormClose({
  onSubmit,
  onCancel,
  submitting,
}: {
  onSubmit: (data: { note?: string }) => void;
  onCancel: () => void;
  submitting: boolean;
}) {
  const [note, setNote] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!note.trim()) return;
        onSubmit({ note: note.trim() });
      }}
      className="flex flex-col gap-4"
    >
      <div className="rounded-lg bg-amber-50 p-3 dark:bg-amber-500/10">
        <p className="text-xs text-amber-800 dark:text-amber-300">
          این عملیات سفارش را نهایی می‌کند. پس از بستن، امکان تغییر وجود ندارد.
        </p>
      </div>

      <FormField label="یادداشت پایانی" required>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          required
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white resize-none"
          placeholder="یادداشت پایانی را وارد کنید"
        />
      </FormField>

      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-lg px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5 disabled:opacity-50"
        >
          لغو
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-gray-700 px-4 py-2 text-sm font-bold text-white hover:bg-gray-800 disabled:opacity-50 flex items-center gap-2"
        >
          {submitting && <Loader2 size={14} className="animate-spin" />}
          بستن سفارش
        </button>
      </div>
    </form>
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
  const [activeAction, setActiveAction] = useState<WorkflowAction | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [imageExpanded, setImageExpanded] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await orderWorkflowApi.get(workflowId);
      setDetail(data);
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

  const handleAction = useCallback(
    async (action: WorkflowAction, data: any) => {
      setSubmitting(true);
      try {
        switch (action) {
          case "approve":
            await orderWorkflowApi.approve(workflowId, data);
            toast.success("سفارش تأیید شد");
            break;
          case "reject":
            await orderWorkflowApi.reject(workflowId, data);
            toast.success("سفارش رد شد");
            break;
          case "ship":
            await orderWorkflowApi.ship(workflowId, data);
            toast.success("ارسال ثبت شد");
            break;
          case "add_payment":
            await orderWorkflowApi.addPayment(workflowId, data);
            toast.success("پرداخت ثبت شد");
            break;
          case "close":
            await orderWorkflowApi.close(workflowId, data);
            toast.success("سفارش بسته شد");
            break;
        }
        setActiveAction(null);
        await loadDetail();
        onUpdated();
      } catch (err) {
        toast.error(apiMessage(err, "خطا در انجام عملیات"));
      } finally {
        setSubmitting(false);
      }
    },
    [workflowId, loadDetail, onUpdated]
  );

  const currentStage = STAGES.find((s: { key: WorkflowStage; label: string; short: string; color: string }) => s.key === detail?.stage);
  const isManualTaskOrder = detail?.customer_order == null;
  const manualEntryReady = detail?.mode === "photo"
    ? Boolean(detail.order_image)
    : detail?.mode === "items" && Boolean(detail.items?.length);
  const availableActions = (detail?.available_actions ?? []).filter((action) =>
    !(action === "approve" && detail?.stage === "marketing_review" && isManualTaskOrder && !manualEntryReady)
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, y: 10 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-gray-900"
        dir="rtl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 p-5 dark:border-white/10">
          <div className="flex items-center gap-3">
            <Package className="text-indigo-600 dark:text-indigo-400" size={24} />
            <div>
              <h2 className="text-base font-extrabold text-gray-900 dark:text-white">
                جزئیات سفارش #{workflowId}
              </h2>
              {detail && (
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  {detail.task_title}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin text-indigo-600" size={32} />
            </div>
          ) : error || !detail ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12">
              <AlertCircle className="text-red-500" size={32} />
              <p className="text-sm text-gray-600 dark:text-gray-400">
                خطا در بارگذاری اطلاعات
              </p>
              <button
                onClick={loadDetail}
                className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-600"
              >
                تلاش دوباره
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {/* Status Bar */}
              <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-gray-50 p-4 dark:bg-white/5">
                <div className="flex items-center gap-2">
                  <div
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-xs font-extrabold text-white"
                    style={{ backgroundColor: currentStage?.color }}
                  >
                    {STAGES.findIndex((s: { key: WorkflowStage; label: string; short: string; color: string }) => s.key === detail.stage) + 1}
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400">
                      مرحلهٔ فعلی
                    </p>
                    <p className="text-xs font-bold text-gray-900 dark:text-white">
                      {detail.stage_display}
                    </p>
                  </div>
                </div>
                <div className="h-8 w-px bg-gray-300 dark:bg-white/10" />
                <div>
                  <p className="text-[10px] text-gray-500 dark:text-gray-400">وضعیت</p>
                  <p className="text-xs font-bold text-gray-900 dark:text-white">
                    {detail.status_display}
                  </p>
                </div>
                {detail.department && (
                  <>
                    <div className="h-8 w-px bg-gray-300 dark:bg-white/10" />
                    <div>
                      <p className="text-[10px] text-gray-500 dark:text-gray-400">
                        واحد
                      </p>
                      <p className="text-xs font-bold text-gray-900 dark:text-white">
                        {detail.department}
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Order Info */}
              <div className="grid gap-3 rounded-2xl border border-gray-200 p-4 dark:border-white/10 md:grid-cols-2">
                <div>
                  <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                    مشتری
                  </p>
                  <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
                    {detail.customer_name || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                    شماره سفارش مشتری
                  </p>
                  <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
                    {detail.customer_order || "—"}
                  </p>
                </div>
                {detail.mode && (
                  <div>
                    <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                      نوع سفارش
                    </p>
                    <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
                      {detail.mode_display || detail.mode}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                    مبلغ کل
                  </p>
                  <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
                    {money(detail.receivable_amount)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-gray-500 dark:text-gray-400">
                    مانده قابل دریافت
                  </p>
                  <p className="mt-1 text-sm font-bold text-green-600 dark:text-green-400">
                    {money(detail.remaining_amount)}
                  </p>
                </div>
              </div>

              <OrderEntryEditor
                detail={detail}
                onUpdated={(updated) => {
                  setDetail(updated);
                  onUpdated();
                }}
              />

              {detail.stage === "marketing_review" && isManualTaskOrder && !manualEntryReady && !detail.can_edit_order && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/[0.06]">
                  <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-300" />
                  <div>
                    <p className="text-xs font-extrabold text-amber-900 dark:text-amber-200">اطلاعات سفارش هنوز ثبت نشده است</p>
                    <p className="mt-1 text-[11px] leading-6 text-amber-800 dark:text-amber-200/80">
                      ثبت اقلام یا تصویر سفارش باید توسط ثبت‌کننده سفارش، مسئول بازاریابی یا ادمین انجام شود. تا آن زمان امکان تأیید بازاریابی نمایش داده نمی‌شود.
                    </p>
                  </div>
                </div>
              )}

              {detail.mode === "items" && Boolean(detail.items?.length) && (
                <section className="rounded-2xl border border-gray-200 p-4 dark:border-white/10">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-white">
                    <Package size={16} /> اقلام ثبت‌شده سفارش
                  </h3>
                  <div className="divide-y divide-gray-100 dark:divide-white/10">
                    {detail.items?.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                        <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">{item.product_name}</span>
                        <span className="shrink-0 rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-bold text-gray-700 dark:bg-white/10 dark:text-gray-200">
                          مقدار: {item.quantity.toLocaleString("fa-IR")}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Order Image for Photo Mode */}
              {detail.mode === "photo" && detail.order_image && (
                <div className="rounded-2xl border border-gray-200 p-4 dark:border-white/10">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-white">
                    <FileText size={16} />
                    تصویر سفارش
                  </h3>
                  <button
                    type="button"
                    onClick={() => setImageExpanded(true)}
                    className="block w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-50 text-center dark:border-white/10 dark:bg-black/20"
                    aria-label="بزرگ‌نمایی تصویر سفارش"
                  >
                    <img
                      src={detail.order_image}
                      alt="تصویر سفارش"
                      className="max-h-[420px] w-full cursor-zoom-in object-contain"
                    />
                  </button>
                  {(detail.order_image_uploaded_by_name || detail.order_image_uploaded_at) && (
                    <p className="mt-2 text-[10px] text-gray-500 dark:text-gray-400">
                      {detail.order_image_uploaded_by_name ? `بارگذاری توسط ${detail.order_image_uploaded_by_name}` : ""}
                      {detail.order_image_uploaded_at ? ` · ${new Date(detail.order_image_uploaded_at).toLocaleString("fa-IR")}` : ""}
                    </p>
                  )}
                </div>
              )}

              {/* Warehouse Photo Approval Guidance */}
              {detail.mode === "photo" && detail.stage === "warehouse" && detail.order_image && (
                <div className="rounded-2xl border border-purple-200 bg-purple-50/50 p-4 dark:border-purple-500/30 dark:bg-purple-500/10">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-white">
                    <Warehouse size={16} className="text-purple-600 dark:text-purple-400" />
                    راهنمای تأیید انبار (سفارش عکسی)
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3 rounded-lg bg-white p-3 dark:bg-white/5">
                      <ImageIcon size={16} className="mt-0.5 flex-shrink-0 text-purple-600 dark:text-purple-400" />
                      <div className="flex-1">
                        <p className="text-xs font-bold text-gray-900 dark:text-white">
                          بررسی تصویر سفارش
                        </p>
                        <p className="mt-1 text-[11px] text-gray-600 dark:text-gray-400">
                          تصویر سفارش مشتری را با موجودی انبار مقایسه کنید و مطمئن شوید که تمام اقلام درخواستی موجود و قابل تأمین است.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 rounded-lg bg-white p-3 dark:bg-white/5">
                      <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0 text-green-600 dark:text-green-400" />
                      <div className="flex-1">
                        <p className="text-xs font-bold text-gray-900 dark:text-white">
                          تأیید کامل
                        </p>
                        <p className="mt-1 text-[11px] text-gray-600 dark:text-gray-400">
                          در صورتی که تمام اقلام موجود است، با کلیک بر روی «تأیید و ارسال به مرحلهٔ بعد» سفارش را تأیید کنید.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 rounded-lg bg-white p-3 dark:bg-white/5">
                      <XCircle size={16} className="mt-0.5 flex-shrink-0 text-red-600 dark:text-red-400" />
                      <div className="flex-1">
                        <p className="text-xs font-bold text-gray-900 dark:text-white">
                          رد یا بازگشت
                        </p>
                        <p className="mt-1 text-[11px] text-gray-600 dark:text-gray-400">
                          در صورت عدم موجودی یا مشکل در تأمین اقلام، سفارش را رد کنید و با یادداشت مربوطه دلیل را توضیح دهید.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Payments */}
              {detail.payments && detail.payments.length > 0 && (
                <div className="rounded-2xl border border-gray-200 p-4 dark:border-white/10">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-white">
                    <CreditCard size={16} />
                    پرداخت‌ها
                  </h3>
                  <div className="flex flex-col gap-2">
                    {detail.payments.map((payment: WorkflowPayment, idx: number) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-lg bg-gray-50 p-3 dark:bg-white/5"
                      >
                        <div>
                          <p className="text-sm font-bold text-gray-900 dark:text-white">
                            {money(payment.amount)}
                          </p>
                          <p className="mt-0.5 text-[10px] text-gray-500 dark:text-gray-400">
                            {payment.method_display || payment.method}
                            {payment.reference &&
                              ` · مرجع: ${payment.reference}`}
                          </p>
                        </div>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400">
                          {payment.paid_at ? new Date(payment.paid_at).toLocaleDateString(
                            "fa-IR"
                          ) : "—"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Events History */}
              {detail.events && detail.events.length > 0 && (
                <div className="rounded-2xl border border-gray-200 p-4 dark:border-white/10">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-white">
                    <Clock size={16} />
                    تاریخچهٔ رویدادها
                  </h3>
                  <div className="flex flex-col gap-2">
                    {detail.events.map((event: WorkflowEvent, idx: number) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3 rounded-lg bg-gray-50 p-3 dark:bg-white/5"
                      >
                        <div className="flex-1">
                          <p className="text-xs font-bold text-gray-900 dark:text-white">
                            {event.action_display}
                          </p>
                          {event.note && (
                            <p className="mt-1 text-[11px] text-gray-600 dark:text-gray-400">
                              {event.note}
                            </p>
                          )}
                          <div className="mt-2 flex items-center gap-2 text-[10px] text-gray-500 dark:text-gray-400">
                            <User size={10} />
                            {event.actor_name || "سیستم"}
                            <span>·</span>
                            {new Date(event.created_at).toLocaleString("fa-IR")}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Forms */}
              {activeAction && (
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-white">
                    {(() => {
                      const config = ACTION_CONFIG[activeAction as Exclude<WorkflowAction, 'sync'>];
                      if (!config) return null;
                      const Icon = config.icon;
                      return <Icon size={16} />;
                    })()}
                    {ACTION_CONFIG[activeAction as Exclude<WorkflowAction, 'sync'>]?.label}
                  </h3>
                  <p className="mb-4 text-xs text-gray-600 dark:text-gray-400">
                    {ACTION_CONFIG[activeAction as Exclude<WorkflowAction, 'sync'>]?.description}
                  </p>

                  {activeAction === "approve" && (
                    <ActionFormApprove
                      onSubmit={(data) => handleAction("approve", data)}
                      onCancel={() => setActiveAction(null)}
                      submitting={submitting}
                      noteRequired={detail.note_required === true}
                      proformaAmountRequired={detail.mode === "photo" && detail.stage === "accounting_credit"}
                    />
                  )}
                  {activeAction === "reject" && (
                    <ActionFormReject
                      onSubmit={(data) => handleAction("reject", data)}
                      onCancel={() => setActiveAction(null)}
                      submitting={submitting}
                    />
                  )}
                  {activeAction === "ship" && (
                    <ActionFormShip
                      onSubmit={(data) => handleAction("ship", data)}
                      onCancel={() => setActiveAction(null)}
                      submitting={submitting}
                      noteRequired={detail.note_required === true}
                    />
                  )}
                  {activeAction === "add_payment" && (
                    <ActionFormPayment
                      onSubmit={(data) => handleAction("add_payment", data)}
                      onCancel={() => setActiveAction(null)}
                      submitting={submitting}
                      remainingAmount={detail.remaining_amount}
                    />
                  )}
                  {activeAction === "close" && (
                    <ActionFormClose
                      onSubmit={(data) => handleAction("close", data)}
                      onCancel={() => setActiveAction(null)}
                      submitting={submitting}
                    />
                  )}
                </div>
              )}

              {detail.stage === "marketing_review" && isManualTaskOrder && !manualEntryReady && (
                <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold leading-6 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                  برای فعال‌شدن تأیید بازاریابی، ابتدا اقلام سفارش یا عکس سفارش دستی را ثبت کنید.
                </p>
              )}

              {/* Action Buttons */}
              {!activeAction && availableActions.length > 0 && (
                <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-white/10 dark:bg-white/5">
                  <h3 className="mb-3 text-sm font-extrabold text-gray-900 dark:text-white">
                    اقدام‌های قابل انجام
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {availableActions
                      .filter((action: WorkflowAction) => action !== 'sync')
                      .map((action: WorkflowAction) => {
                      const config = ACTION_CONFIG[action as Exclude<WorkflowAction, 'sync'>];
                      if (!config) return null;
                      const Icon = config.icon;
                      return (
                        <button
                          key={action}
                          onClick={() => setActiveAction(action)}
                          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-all ${config.tone}`}
                        >
                          <Icon size={16} />
                          {config.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        {imageExpanded && detail?.order_image && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4"
            onClick={() => setImageExpanded(false)}
            role="presentation"
          >
            <button
              type="button"
              onClick={() => setImageExpanded(false)}
              className="absolute left-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
              aria-label="بستن تصویر"
            >
              <X size={22} />
            </button>
            <img
              src={detail.order_image}
              alt="نمای بزرگ تصویر سفارش"
              className="max-h-full max-w-full object-contain"
            />
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
