"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    AlertTriangle,
    BarChart3,
    BrainCircuit,
    Info,
    RefreshCw,
    Send,
    Sparkles,
    UserRound,
    Warehouse,
    Factory,
    ClipboardList,
    ShoppingCart,
    type LucideIcon,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Spinner } from "@/components/ui/Spinner";
import MarkdownRenderer from "@/components/admin/ai-analysis/MarkdownRenderer";
import AnalysisDataView from "@/components/admin/ai-analysis/AnalysisDataView";
import {
    aiAnalysisService,
    AnalyzeError,
    type AnalyzeErrorKind,
} from "@/services/aiAnalysisService";
import type {
    AnalysisPeriod,
    AnalysisSection,
    AnalyzeResponse,
} from "@/types/aiAnalysis";

const SECTION_OPTIONS: { value: AnalysisSection; label: string; hint: string; icon: LucideIcon }[] = [
    { value: "sales", label: "فروش", hint: "روند فروش و لغوها", icon: BarChart3 },
    { value: "customers", label: "مشتریان", hint: "کارمندان، مشتریان فعال و منابع ورودی", icon: UserRound },
    { value: "warehouse", label: "انبار", hint: "کمبود موجودی و تراکنش‌ها", icon: Warehouse },
    { value: "production", label: "تولید", hint: "عملکرد ماشین‌ها و ضایعات", icon: Factory },
    { value: "orders", label: "سفارش‌ها", hint: "وضعیت مراحل و پرداخت‌ها", icon: ClipboardList },
    { value: "purchasing", label: "خرید", hint: "وظایف خرید و کنترل کیفی", icon: ShoppingCart },
];

const PERIOD_OPTIONS: { value: AnalysisPeriod; label: string }[] = [
    { value: "weekly", label: "هفتگی" },
    { value: "monthly", label: "ماهانه" },
    { value: "yearly", label: "سالانه" },
];

const SECTION_LABEL: Record<AnalysisSection, string> = {
    sales: "فروش",
    customers: "مشتریان",
    warehouse: "انبار",
    production: "تولید",
    orders: "سفارش‌ها",
    purchasing: "خرید",
};

const PERIOD_LABEL: Record<AnalysisPeriod, string> = {
    weekly: "هفتگی",
    monthly: "ماهانه",
    yearly: "سالانه",
};

const QUESTION_MAX = 500;

function fieldClass(hasError?: boolean) {
    return [
        "w-full rounded-2xl border bg-white px-3.5 py-2.5 text-[12.5px] text-gray-900 outline-none transition-colors",
        "placeholder:text-gray-400 dark:bg-white/[0.03] dark:text-gray-100 dark:placeholder:text-gray-500",
        hasError
            ? "border-rose-400 focus:border-rose-500 dark:border-rose-500/60"
            : "border-slate-200 focus:border-indigo-400 dark:border-white/10 dark:focus:border-indigo-400/60",
    ].join(" ");
}

function errorTone(kind?: AnalyzeErrorKind) {
    if (kind === "rate_limit" || kind === "unavailable") return "amber";
    return "rose";
}

export default function AiAnalysisPage() {
    const [section, setSection] = useState<AnalysisSection>("sales");
    const [period, setPeriod] = useState<AnalysisPeriod>("monthly");
    const [question, setQuestion] = useState("");

    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<AnalyzeResponse | null>(null);
    const [error, setError] = useState<AnalyzeError | null>(null);

    // شمارش معکوس سقف درخواست (Retry-After)
    const [retryAt, setRetryAt] = useState<number | null>(null);
    const [nowTick, setNowTick] = useState(() => Date.now());

    const requestIdRef = useRef(0);
    const resultRef = useRef<HTMLDivElement>(null);

    const remainingSeconds =
        retryAt !== null ? Math.max(0, Math.ceil((retryAt - nowTick) / 1000)) : 0;

    useEffect(() => {
        if (retryAt === null) return;
        setNowTick(Date.now());
        const timer = window.setInterval(() => {
            const current = Date.now();
            setNowTick(current);
            if (current >= retryAt) {
                window.clearInterval(timer);
                setRetryAt(null);
            }
        }, 1000);
        return () => window.clearInterval(timer);
    }, [retryAt]);

    const questionTrimmed = question.trim();
    const questionLength = question.length;

    const canSubmit = useMemo(
        () => !loading && remainingSeconds === 0,
        [loading, remainingSeconds],
    );

    const runAnalysis = useCallback(
        async (options?: { keepScroll?: boolean }) => {
            if (loading) return;
            if (remainingSeconds > 0) return;

            const requestId = requestIdRef.current + 1;
            requestIdRef.current = requestId;

            setLoading(true);
            setError(null);
            setRetryAt(null);

            try {
                const response = await aiAnalysisService.analyze({
                    section,
                    period,
                    question: questionTrimmed || undefined,
                });

                if (requestIdRef.current !== requestId) return;

                setResult(response);
                if (options?.keepScroll) {
                    window.requestAnimationFrame(() => {
                        resultRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                        });
                    });
                }
            } catch (err) {
                if (requestIdRef.current !== requestId) return;

                const analyzeError =
                    err instanceof AnalyzeError
                        ? err
                        : new AnalyzeError({
                              kind: "unknown",
                              message: "خطای نامشخص در انجام تحلیل.",
                          });

                setError(analyzeError);

                if (
                    analyzeError.kind === "rate_limit" &&
                    analyzeError.retryAfterSeconds &&
                    analyzeError.retryAfterSeconds > 0
                ) {
                    setRetryAt(Date.now() + analyzeError.retryAfterSeconds * 1000);
                }
            } finally {
                if (requestIdRef.current === requestId) {
                    setLoading(false);
                }
            }
        },
        [loading, period, questionTrimmed, remainingSeconds, section],
    );

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        void runAnalysis({ keepScroll: true });
    };

    const handleQuestionChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        const next = event.target.value;
        setQuestion(next.length > QUESTION_MAX ? next.slice(0, QUESTION_MAX) : next);
    };

    const fieldErrors = error?.fieldErrors;
    const showErrorBanner =
        !!error && !fieldErrors?.section && !fieldErrors?.period && !fieldErrors?.question;

    return (
        <div className="flex flex-col gap-5 p-3 sm:p-4 md:p-6" dir="rtl">
            <PageHeader
                icon={BrainCircuit}
                iconClassName="text-indigo-500"
                iconBoxClassName="bg-indigo-500/[0.08] dark:bg-indigo-500/[0.14]"
                title="تحلیل هوش مصنوعی"
                subtitle="گزارش تحلیلی هر بخش از داده‌های سیستم، تولیدشده با هوش مصنوعی"
            />

            <form
                onSubmit={handleSubmit}
                className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5"
                noValidate
            >
                {/* انتخاب بخش */}
                <div className="flex flex-col gap-2">
                    <span className="text-[12px] font-bold text-gray-700 dark:text-gray-200">
                        بخش مورد تحلیل
                    </span>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                        {SECTION_OPTIONS.map((option) => {
                            const Icon = option.icon;
                            const active = section === option.value;
                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => setSection(option.value)}
                                    disabled={loading}
                                    title={option.hint}
                                    className={[
                                        "flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-right transition-colors disabled:opacity-60",
                                        active
                                            ? "border-indigo-400 bg-indigo-500/[0.08] text-indigo-600 dark:border-indigo-400/60 dark:text-indigo-300"
                                            : "border-slate-200 bg-transparent text-gray-600 hover:bg-slate-900/[0.03] dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/[0.04]",
                                    ].join(" ")}
                                >
                                    <Icon size={16} className="shrink-0" />
                                    <span className="text-[12.5px] font-bold">{option.label}</span>
                                </button>
                            );
                        })}
                    </div>
                    {fieldErrors?.section && (
                        <p className="text-[11.5px] text-rose-500">{fieldErrors.section}</p>
                    )}
                </div>

                {/* بازه زمانی */}
                <div className="flex flex-col gap-2">
                    <span className="text-[12px] font-bold text-gray-700 dark:text-gray-200">
                        بازه زمانی
                    </span>
                    <div className="inline-flex w-full max-w-sm rounded-2xl bg-slate-900/5 p-1 dark:bg-white/5">
                        {PERIOD_OPTIONS.map((option) => {
                            const active = period === option.value;
                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => setPeriod(option.value)}
                                    disabled={loading}
                                    className={[
                                        "flex-1 rounded-xl px-3 py-2 text-[12px] font-bold transition-colors disabled:opacity-60",
                                        active
                                            ? "bg-white text-indigo-600 shadow-sm dark:bg-white/10 dark:text-indigo-300"
                                            : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200",
                                    ].join(" ")}
                                >
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>
                    {fieldErrors?.period && (
                        <p className="text-[11.5px] text-rose-500">{fieldErrors.period}</p>
                    )}
                </div>

                {/* سؤال اختیاری */}
                <div className="flex flex-col gap-2">
                    <label
                        htmlFor="ai-analysis-question"
                        className="flex items-center justify-between text-[12px] font-bold text-gray-700 dark:text-gray-200"
                    >
                        <span>سؤال اختیاری (اختیاری)</span>
                        <span
                            className={[
                                "text-[11px] font-medium tabular-nums",
                                questionLength > QUESTION_MAX - 50
                                    ? "text-amber-500"
                                    : "text-gray-400",
                            ].join(" ")}
                        >
                            {questionLength.toLocaleString("fa-IR")} / {QUESTION_MAX.toLocaleString("fa-IR")}
                        </span>
                    </label>
                    <textarea
                        id="ai-analysis-question"
                        value={question}
                        onChange={handleQuestionChange}
                        disabled={loading}
                        maxLength={QUESTION_MAX}
                        rows={3}
                        placeholder="مثلاً: دلایل افت فروش این ماه چیست و چه اقدامی پیشنهاد می‌شود؟"
                        className={`${fieldClass(!!fieldErrors?.question)} min-h-[90px] resize-y leading-6`}
                    />
                    {fieldErrors?.question && (
                        <p className="text-[11.5px] text-rose-500">{fieldErrors.question}</p>
                    )}
                </div>

                {showErrorBanner && error && (
                    <div
                        role="alert"
                        className={[
                            "flex items-start gap-2.5 rounded-2xl border p-3.5 text-[12px] leading-6",
                            errorTone(error.kind) === "amber"
                                ? "border-amber-300/60 bg-amber-500/[0.06] text-amber-700 dark:border-amber-400/30 dark:text-amber-300"
                                : "border-rose-300/60 bg-rose-500/[0.06] text-rose-700 dark:border-rose-400/30 dark:text-rose-300",
                        ].join(" ")}
                    >
                        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                            <p className="font-bold">{error.message}</p>
                            {remainingSeconds > 0 && (
                                <p className="mt-1 text-[11.5px] opacity-80">
                                    امکان تلاش دوباره تا{" "}
                                    <span className="font-bold tabular-nums">
                                        {remainingSeconds.toLocaleString("fa-IR")}
                                    </span>{" "}
                                    ثانیه دیگر
                                </p>
                            )}
                            {error.kind === "unavailable" && (
                                <p className="mt-1 text-[11.5px] opacity-80">
                                    سرویس فعال نیست؛ با مدیر سیستم تماس بگیرید.
                                </p>
                            )}
                        </div>
                        {remainingSeconds === 0 && !loading && (
                            <button
                                type="button"
                                onClick={() => void runAnalysis()}
                                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-white/70 px-2.5 py-1.5 text-[11.5px] font-bold hover:bg-white dark:bg-white/10 dark:hover:bg-white/15"
                            >
                                <RefreshCw size={13} />
                                تلاش دوباره
                            </button>
                        )}
                    </div>
                )}

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-[11.5px] text-gray-400">
                        تحلیل بر اساس داده‌های همین بازه زمانی انجام می‌شود و ممکن است چند ثانیه طول بکشد.
                    </p>
                    <button
                        type="submit"
                        disabled={!canSubmit}
                        className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 text-[12.5px] font-bold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? (
                            <>
                                <Spinner size={16} className="animate-spin" />
                                در حال تحلیل…
                            </>
                        ) : (
                            <>
                                <Send size={15} />
                                {result ? "تحلیل دوباره" : "شروع تحلیل"}
                            </>
                        )}
                    </button>
                </div>
            </form>

            {/* وضعیت بارگذاری اولیه */}
            {loading && !result && (
                <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-border bg-card p-10 text-center shadow-sm">
                    <Spinner size={26} className="animate-spin text-indigo-500" />
                    <p className="text-[12.5px] font-bold text-gray-700 dark:text-gray-200">
                        هوش مصنوعی در حال بررسی داده‌ها و نوشتن تحلیل است…
                    </p>
                    <p className="text-[11.5px] text-gray-400">
                        این فرآیند ممکن است تا حدود دو دقیقه طول بکشد؛ لطفاً صفحه را نبندید.
                    </p>
                </div>
            )}

            {result && (
                <div ref={resultRef} className="flex flex-col gap-4">
                    {/* هشدار ماهیت خروجی */}
                    <div className="flex items-start gap-2.5 rounded-2xl border border-blue-300/50 bg-blue-500/[0.05] p-3.5 text-[11.5px] leading-6 text-blue-700 dark:border-blue-400/20 dark:text-blue-300">
                        <Info size={16} className="mt-0.5 shrink-0" />
                        <p>
                            این متن توسط هوش مصنوعی تولید شده است و ممکن است حاوی خطا یا نادقیقی باشد.
                            تصمیم‌گیری نهایی باید بر اساس بررسی انسانی و داده‌های واقعی انجام شود.
                        </p>
                    </div>

                    {/* متن تحلیل */}
                    <section className="rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6">
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/[0.10] text-indigo-500 dark:bg-indigo-500/[0.18]">
                                <Sparkles size={16} />
                            </span>
                            <h2 className="text-[13.5px] font-extrabold text-gray-900 dark:text-white">
                                تحلیل هوش مصنوعی
                            </h2>
                            <span className="rounded-full bg-slate-900/5 px-2.5 py-1 text-[11px] font-bold text-gray-500 dark:bg-white/5 dark:text-gray-300">
                                {SECTION_LABEL[result.section] ?? result.section}
                            </span>
                            <span className="rounded-full bg-slate-900/5 px-2.5 py-1 text-[11px] font-bold text-gray-500 dark:bg-white/5 dark:text-gray-300">
                                {PERIOD_LABEL[result.period] ?? result.period}
                            </span>
                            {loading && (
                                <span className="flex items-center gap-1.5 text-[11px] text-indigo-500">
                                    <Spinner size={13} className="animate-spin" />
                                    در حال به‌روزرسانی…
                                </span>
                            )}
                        </div>

                        {result.analysis?.trim() ? (
                            <div className="relative">
                                <MarkdownRenderer content={result.analysis} />
                                {loading && (
                                    <div className="absolute inset-0 flex items-start justify-center rounded-2xl bg-card/70 pt-6 backdrop-blur-[1px]">
                                        <Spinner size={22} className="animate-spin text-indigo-500" />
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="text-[12.5px] text-gray-400">
                                متنی از سوی هوش مصنوعی دریافت نشد.
                            </p>
                        )}
                    </section>

                    {/* داده‌های پشتوانه */}
                    <AnalysisDataView section={result.section} data={result.data} />
                </div>
            )}
        </div>
    );
}
