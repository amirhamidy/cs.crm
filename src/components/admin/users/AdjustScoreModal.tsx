"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import {
    AlertTriangle,
    CheckCircle2,
    Loader2,
    Minus,
    Plus,
    SlidersHorizontal,
} from "lucide-react";
import { range } from "@/components/scores/calendar";
import {
    isOutcomeUnknown,
    scoreApi,
    scoreError,
    type ScoreAction,
} from "@/lib/api/score";

interface AdjustScoreModalProps {
    isOpen: boolean;
    employeeId: number;
    employeeName: string;
    currentScore?: number | null;
    initialAction?: ScoreAction;
    onClose: () => void;
    /** داده‌ی امتیاز روی سرور تغییر کرده (یا ممکن است تغییر کرده باشد) */
    onChanged?: () => void;
}

type Step = "form" | "confirm" | "done" | "unknown";

const MAX_AMOUNT = 2147483647;
const SMS_REASON_LENGTH = 100;

const inputClass =
    "w-full rounded-2xl border border-slate-900/10 bg-slate-900/[0.04] px-3.5 py-2.5 text-[13px] text-gray-900 outline-none focus:border-indigo-400 dark:border-white/10 dark:bg-white/5 dark:text-white";
const labelClass =
    "mb-1 block text-[11.5px] font-bold text-gray-600 dark:text-gray-400";
const secondaryButton =
    "flex-1 rounded-2xl bg-slate-900/5 py-2.5 text-[12.5px] font-bold text-slate-600 disabled:opacity-50 dark:bg-white/5 dark:text-slate-300";
const primaryButton =
    "flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-2.5 text-[12.5px] font-bold text-white disabled:opacity-60";

export default function AdjustScoreModal({
    isOpen,
    employeeId,
    employeeName,
    currentScore = null,
    initialAction = "add",
    onClose,
    onChanged,
}: AdjustScoreModalProps) {
    const [step, setStep] = useState<Step>("form");
    const [action, setAction] = useState<ScoreAction>(initialAction);
    const [amount, setAmount] = useState("");
    const [reason, setReason] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    // state برای جلوگیری از دو کلیک پشت سر هم دیر به‌روز می‌شود
    const sending = useRef(false);

    useEffect(() => {
        if (!isOpen) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !sending.current) onClose();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [isOpen, onClose]);

    if (!isOpen || typeof document === "undefined") return null;

    const now = new Date();
    const isAdd = action === "add";
    const accent = isAdd ? "#10b981" : "#ef4444";
    const actionLabel = isAdd ? "افزایش امتیاز" : "کسر امتیاز";
    const reasonText = reason.trim();
    const reasonChars = Array.from(reasonText);

    const handleClose = () => {
        if (sending.current) return;
        onClose();
    };

    const handleReview = (event: FormEvent) => {
        event.preventDefault();
        setError("");

        const numeric = Number(amount);
        if (!/^\d+$/.test(amount) || numeric <= 0) {
            setError("مقدار امتیاز باید یک عدد صحیح بزرگ‌تر از صفر باشد.");
            return;
        }
        if (numeric > MAX_AMOUNT) {
            setError("مقدار واردشده بیش از حد مجاز است.");
            return;
        }
        if (!reasonText) {
            setError("دلیل تغییر امتیاز را بنویسید.");
            return;
        }
        setStep("confirm");
    };

    const handleSubmit = async () => {
        if (sending.current) return;
        sending.current = true;
        setLoading(true);
        setError("");

        try {
            const result = await scoreApi.adjust(employeeId, {
                action,
                amount: Number(amount),
                reason: reasonText,
            });
            setMessage(result?.message || "امتیاز کارمند با موفقیت تغییر کرد.");
            setStep("done");
            onChanged?.();
        } catch (err) {
            if (isOutcomeUnknown(err)) {
                setStep("unknown");
                onChanged?.();
            } else {
                setError(scoreError(err));
                setStep("form");
            }
        } finally {
            sending.current = false;
            setLoading(false);
        }
    };

    return createPortal(
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                onClick={(e) => e.stopPropagation()}
                className="max-h-[90dvh] w-full max-w-[400px] overflow-y-auto rounded-[2rem] border border-slate-900/[0.08] bg-white p-5 shadow-2xl dark:border-white/[0.08] dark:bg-[#0f172a]"
                role="dialog"
                aria-modal="true"
                aria-label="تغییر امتیاز ماه جاری"
                dir="rtl"
            >
                <div className="mb-4 flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-500/10">
                        <SlidersHorizontal size={16} className="text-indigo-500" />
                    </div>
                    <div className="min-w-0">
                        <h3 className="text-[14px] font-extrabold text-gray-900 dark:text-white">
                            تغییر امتیاز ماه جاری
                        </h3>
                        <p className="truncate text-[11px] text-gray-500 dark:text-gray-400">
                            {employeeName}
                            {step === "form" && currentScore !== null
                                ? ` (امتیاز فعلی: ${currentScore.toLocaleString("fa-IR")})`
                                : ""}
                        </p>
                    </div>
                </div>

                {step === "form" && (
                    <form key="form" onSubmit={handleReview} noValidate>
                        <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
                            بازه ثبت تغییر: {range(now.getUTCFullYear(), now.getUTCMonth() + 1)}
                        </p>

                        <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-900/[0.04] p-1 dark:bg-white/5">
                            {(
                                [
                                    { key: "add", label: "افزایش امتیاز", icon: <Plus size={14} />, color: "#10b981" },
                                    { key: "deduct", label: "کسر امتیاز", icon: <Minus size={14} />, color: "#ef4444" },
                                ] as const
                            ).map((opt) => {
                                const selected = action === opt.key;
                                return (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        aria-pressed={selected}
                                        onClick={() => setAction(opt.key)}
                                        className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-bold transition-all ${selected ? "text-white" : "text-slate-500 dark:text-slate-400"}`}
                                        style={selected ? { background: opt.color } : undefined}
                                    >
                                        {opt.icon}
                                        {opt.label}
                                    </button>
                                );
                            })}
                        </div>

                        <label className={labelClass} htmlFor="score-amount">
                            مقدار امتیاز
                        </label>
                        <input
                            id="score-amount"
                            type="text"
                            inputMode="numeric"
                            autoFocus
                            value={amount}
                            onChange={(e) => {
                                setAmount(e.target.value.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15)));
                                setError("");
                            }}
                            placeholder="مثلاً 5"
                            dir="ltr"
                            className={`${inputClass} mb-3`}
                        />

                        <label className={labelClass} htmlFor="score-reason">
                            دلیل
                        </label>
                        <textarea
                            id="score-reason"
                            value={reason}
                            onChange={(e) => {
                                setReason(e.target.value);
                                setError("");
                            }}
                            rows={3}
                            placeholder="دلیل تغییر امتیاز را بنویسید…"
                            className={`${inputClass} resize-none`}
                        />
                        <p
                            className={`mt-1 text-[10.5px] ${reasonChars.length > SMS_REASON_LENGTH ? "text-amber-600 dark:text-amber-400" : "text-gray-400"}`}
                        >
                            {reasonChars.length.toLocaleString("fa-IR")} نویسه. در پیامک تا ۱۰۰ نویسه‌ی اول نمایش داده می‌شود.
                        </p>

                        {error && (
                            <p role="alert" className="mt-3 text-[11.5px] font-semibold text-red-500">
                                {error}
                            </p>
                        )}

                        <div className="mt-5 flex gap-2">
                            <button type="button" onClick={handleClose} className={secondaryButton}>
                                انصراف
                            </button>
                            <button type="submit" className={`${primaryButton} bg-indigo-600`}>
                                ادامه
                            </button>
                        </div>
                    </form>
                )}

                {step === "confirm" && (
                    <div key="confirm">
                        <dl className="space-y-3 rounded-2xl bg-slate-900/[0.04] p-4 text-[12px] text-gray-900 dark:bg-white/5 dark:text-white">
                            <div className="flex justify-between gap-3">
                                <dt className="text-gray-500 dark:text-gray-400">نوع تغییر</dt>
                                <dd className="font-bold" style={{ color: accent }}>{actionLabel}</dd>
                            </div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-gray-500 dark:text-gray-400">مقدار</dt>
                                <dd className="font-bold">{Number(amount).toLocaleString("fa-IR")}</dd>
                            </div>
                            <div>
                                <dt className="text-gray-500 dark:text-gray-400">دلیل</dt>
                                <dd className="mt-1 max-h-32 overflow-y-auto whitespace-pre-line break-words leading-6">
                                    {reasonText}
                                </dd>
                            </div>
                            {reasonChars.length > SMS_REASON_LENGTH && (
                                <div>
                                    <dt className="text-gray-500 dark:text-gray-400">بخشی از دلیل که در پیامک می‌آید</dt>
                                    <dd className="mt-1 break-words leading-6">
                                        {reasonChars.slice(0, SMS_REASON_LENGTH).join("")}
                                    </dd>
                                </div>
                            )}
                        </dl>
                        <p className="mt-3 text-[11.5px] leading-6 text-gray-500 dark:text-gray-400">
                            با تأیید، امتیاز تغییر می‌کند و برای کارمند پیامک ارسال می‌شود.
                        </p>

                        <div className="mt-4 flex gap-2">
                            <button
                                type="button"
                                autoFocus
                                disabled={loading}
                                onClick={() => setStep("form")}
                                className={secondaryButton}
                            >
                                ویرایش
                            </button>
                            <button
                                type="button"
                                disabled={loading}
                                onClick={(e) => {
                                    // کلیک دومِ دابل‌کلیک روی «ادامه» نباید تأیید حساب شود
                                    if (e.detail > 1) return;
                                    void handleSubmit();
                                }}
                                className={primaryButton}
                                style={{ background: accent }}
                            >
                                {loading && <Loader2 size={15} className="animate-spin" />}
                                {loading ? "در حال ثبت…" : "تأیید و ثبت"}
                            </button>
                        </div>
                    </div>
                )}

                {(step === "done" || step === "unknown") && (
                    <div key="result" className="text-center">
                        <div role="status" className="flex flex-col items-center gap-3 py-3">
                            {step === "done" ? (
                                <CheckCircle2 size={36} className="text-emerald-500" />
                            ) : (
                                <AlertTriangle size={36} className="text-amber-500" />
                            )}
                            <p className="text-[12.5px] font-bold leading-7 text-gray-900 dark:text-white">
                                {step === "done"
                                    ? message
                                    : "پاسخی از سرور نرسید و معلوم نیست تغییر ثبت شده یا نه. ممکن است پیامک هم ارسال شده باشد. پیش از ثبت دوباره، تاریخچه‌ی امتیاز کارمند را بررسی کنید."}
                            </p>
                        </div>
                        <div className="mt-3 flex">
                            <button type="button" onClick={handleClose} className={secondaryButton}>
                                بستن
                            </button>
                        </div>
                    </div>
                )}
            </motion.div>
        </motion.div>,
        document.body,
    );
}
