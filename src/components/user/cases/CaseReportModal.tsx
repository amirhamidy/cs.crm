"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useTheme } from "next-themes";
import {
    AlertCircle,
    Boxes,
    Briefcase,
    Building2,
    CheckCircle2,
    Clock,
    ListTodo,
    Loader2,
    Package,
    Paperclip,
    Phone,
    Route,
    Star,
    User,
    Users,
    Wallet,
    X,
} from "lucide-react";
import { casesApi } from "@/lib/api/cases";
import type { CaseReport } from "@/types/caseReport";

interface Props {
    caseId: number | null;
    onClose: () => void;
}

type Tab = "overview" | "tasks" | "orders" | "timeline";

const STATUS_COLORS: Record<string, string> = {
    in_progress: "#f59e0b",
    completed: "#0ea5e9",
    cancelled: "#f43f5e",
    sold: "#10b981",
    pending: "#94a3b8",
};
const STATUS_LABELS: Record<string, string> = {
    in_progress: "در حال انجام",
    completed: "انجام شده",
    cancelled: "لغو شده",
    sold: "فروش",
};
const EVENT_META: Record<string, { color: string; icon: React.ReactNode }> = {
    case_created: { color: "#6366f1", icon: <Briefcase size={13} /> },
    task_created: { color: "#8b5cf6", icon: <ListTodo size={13} /> },
    order_task_created: { color: "#0ea5e9", icon: <Package size={13} /> },
};

const fmtDate = (v?: string | null) => {
    if (!v) return "—";
    const d = new Date(v);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleString("fa-IR", { dateStyle: "medium", timeStyle: "short" });
};
const fmtNum = (n?: number | null) => (n ?? 0).toLocaleString("fa-IR");
const fmtDuration = (sec?: number | null) => {
    const s = Math.max(0, Math.floor(sec ?? 0));
    if (s < 60) return `${fmtNum(s)} ثانیه`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${fmtNum(m)} دقیقه`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${fmtNum(h)} ساعت و ${fmtNum(m % 60)} دقیقه`;
    return `${fmtNum(Math.floor(h / 24))} روز و ${fmtNum(h % 24)} ساعت`;
};

export default function CaseReportModal({ caseId, onClose }: Props) {
    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";
    const [data, setData] = useState<CaseReport | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [tab, setTab] = useState<Tab>("overview");

    useEffect(() => {
        if (caseId == null) return;
        const ctrl = new AbortController();
        setData(null);
        setError("");
        setTab("overview");
        setLoading(true);
        casesApi
            .report(caseId, ctrl.signal)
            .then(setData)
            .catch((e) => {
                if (ctrl.signal.aborted || e?.code === "ERR_CANCELED") return;
                setError("خطا در دریافت گزارش پرونده");
            })
            .finally(() => {
                if (!ctrl.signal.aborted) setLoading(false);
            });
        return () => ctrl.abort();
    }, [caseId]);

    const border = isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)";
    const soft = isDark ? "rgba(255,255,255,0.04)" : "#f8fafc";
    const text = isDark ? "#f1f5f9" : "#1e293b";
    const muted = isDark ? "#94a3b8" : "#64748b";

    const tabs: { key: Tab; label: string; count?: number }[] = useMemo(
        () => [
            { key: "overview", label: "نمای کلی" },
            { key: "tasks", label: "وظایف", count: data?.tasks.length },
            { key: "orders", label: "سفارش انبار", count: data?.order_tasks.length },
            { key: "timeline", label: "مسیر پرونده", count: data?.timeline.length },
        ],
        [data],
    );

    const Chip = ({ status, label }: { status: string; label?: string }) => {
        const c = STATUS_COLORS[status] ?? "#94a3b8";
        return (
            <span
                className="rounded-full px-2.5 py-0.5 text-[10.5px] font-bold"
                style={{ color: c, background: `${c}1a`, border: `1px solid ${c}33` }}
            >
                {label || STATUS_LABELS[status] || status}
            </span>
        );
    };

    const Stat = ({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) => (
        <div className="rounded-2xl p-3" style={{ background: soft, border: `1px solid ${border}` }}>
            <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl" style={{ background: `${color}1a`, color }}>
                {icon}
            </div>
            <p className="text-[15px] font-extrabold" style={{ color: text }}>{value}</p>
            <p className="mt-0.5 text-[10.5px] font-semibold" style={{ color: muted }}>{label}</p>
        </div>
    );

    const Box = ({ children, title, icon }: { children: React.ReactNode; title?: string; icon?: React.ReactNode }) => (
        <div className="rounded-2xl p-4" style={{ background: soft, border: `1px solid ${border}` }}>
            {title && (
                <div className="mb-3 flex items-center gap-2 text-[12px] font-extrabold" style={{ color: text }}>
                    <span style={{ color: "#6366f1" }}>{icon}</span>
                    {title}
                </div>
            )}
            {children}
        </div>
    );

    const Row = ({ label, value }: { label: string; value?: React.ReactNode }) => (
        <div className="flex items-start justify-between gap-3 py-1.5 text-[11.5px]">
            <span className="shrink-0 font-semibold" style={{ color: muted }}>{label}</span>
            <span className="min-w-0 break-words text-left font-bold" style={{ color: text }}>{value || "—"}</span>
        </div>
    );

    const renderOverview = (r: CaseReport) => {
        const s = r.summary;
        return (
            <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <Stat icon={<ListTodo size={16} />} label="تعداد وظایف" value={fmtNum(s.tasks_count)} color="#6366f1" />
                    <Stat icon={<Package size={16} />} label="سفارش انبار" value={fmtNum(s.order_tasks_count)} color="#0ea5e9" />
                    <Stat icon={<Clock size={16} />} label="مدت کل" value={fmtDuration(s.total_duration_seconds)} color="#f59e0b" />
                    <Stat icon={<Wallet size={16} />} label="مبلغ سفارش‌ها" value={fmtNum(s.total_order_amount)} color="#10b981" />
                </div>

                {r.case.description && (
                    <Box title="توضیحات پرونده" icon={<Briefcase size={14} />}>
                        <p className="whitespace-pre-wrap break-words text-[12px] leading-6" style={{ color: muted }}>
                            {r.case.description}
                        </p>
                    </Box>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                    <Box title="مشتری" icon={<User size={14} />}>
                        <Row label="نام" value={r.customer.full_name} />
                        <Row label="وضعیت" value={r.customer.status_display} />
                        <Row label="شماره تماس" value={<span dir="ltr">{r.customer.phone_number}</span>} />
                        <Row label="شرکت" value={r.customer.company_name} />
                        <Row label="شغل" value={r.customer.job_title} />
                        <Row label="آدرس" value={r.customer.address} />
                    </Box>

                    <Box title="وضعیت و عملیات" icon={<CheckCircle2 size={14} />}>
                        <div className="mb-2 flex flex-wrap gap-1.5">
                            {Object.entries(s.tasks_by_status).map(([k, v]) => (
                                <span key={k} className="flex items-center gap-1.5">
                                    <Chip status={k} />
                                    <span className="text-[11px] font-extrabold" style={{ color: text }}>{fmtNum(v)}</span>
                                </span>
                            ))}
                        </div>
                        <Row label="پیشروی مرحله" value={fmtNum(s.step_actions.advanced)} />
                        <Row label="برگشت مرحله" value={fmtNum(s.step_actions.reverted)} />
                        <Row label="انتقال" value={fmtNum(s.step_actions.transferred)} />
                        <Row label="پیوست‌ها" value={fmtNum(s.attachments_count)} />
                        <Row label="مرحله‌های دیرکرد" value={fmtNum(s.overdue_steps)} />
                    </Box>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <Box title="امتیاز مشتری" icon={<Star size={14} />}>
                        {r.customer.scores.count === 0 ? (
                            <p className="text-[11.5px]" style={{ color: muted }}>امتیازی ثبت نشده است</p>
                        ) : (
                            <>
                                <Row label="میانگین" value={`${fmtNum(r.customer.scores.average)} (${fmtNum(r.customer.scores.count)} مورد)`} />
                                {r.customer.scores.items.map((it, i) => (
                                    <div key={i} className="mt-2 rounded-xl p-2.5 text-[11px]" style={{ background: isDark ? "rgba(255,255,255,0.04)" : "#fff", border: `1px solid ${border}` }}>
                                        <div className="flex justify-between font-bold" style={{ color: text }}>
                                            <span>{fmtNum(it.score)} از ۵</span>
                                            <span style={{ color: muted }}>{it.by}</span>
                                        </div>
                                        {it.reason && <p className="mt-1 leading-5" style={{ color: muted }}>{it.reason}</p>}
                                    </div>
                                ))}
                            </>
                        )}
                    </Box>

                    <Box title="امتیاز وظایف و افراد" icon={<Users size={14} />}>
                        <Row label="کسر شده" value={fmtNum(s.scores.deducted)} />
                        <Row label="اضافه شده" value={fmtNum(s.scores.added)} />
                        <Row label="خالص" value={fmtNum(s.scores.net)} />
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            {s.involved_employees.length === 0 ? (
                                <span className="text-[11.5px]" style={{ color: muted }}>کارمندی درگیر نشده است</span>
                            ) : (
                                s.involved_employees.map((e) => (
                                    <span key={e.id} className="rounded-full px-2.5 py-1 text-[10.5px] font-bold" style={{ background: "#6366f11a", color: "#6366f1" }}>
                                        {e.full_name}
                                    </span>
                                ))
                            )}
                        </div>
                    </Box>
                </div>
            </div>
        );
    };

    const renderTasks = (r: CaseReport) =>
        r.tasks.length === 0 ? (
            <Empty text="وظیفه‌ای برای این پرونده ثبت نشده است" />
        ) : (
            <div className="space-y-3">
                {r.tasks.map((t) => (
                    <Box key={t.id}>
                        <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                                <p className="break-words text-[13px] font-extrabold" style={{ color: text }}>{t.title}</p>
                                <p className="mt-0.5 text-[10.5px]" style={{ color: muted }}>#{fmtNum(t.id)} • ایجاد: {t.created_by}</p>
                            </div>
                            <Chip status={t.status} label={t.status_display} />
                        </div>
                        {t.description && (
                            <p className="mt-2 whitespace-pre-wrap break-words text-[12px] leading-6" style={{ color: muted }}>{t.description}</p>
                        )}
                        <div className="mt-2 border-t pt-2" style={{ borderColor: border }}>
                            <Row label="دپارتمان" value={t.department?.name} />
                            <Row label="مرحله فعلی" value={t.current_step?.name} />
                            <Row label="مسئولان" value={t.assigned_employees.map((e) => e.full_name).join("، ")} />
                            <Row label="تاریخ ایجاد" value={fmtDate(t.created_at)} />
                            <Row label="تاریخ اتمام" value={fmtDate(t.completed_at)} />
                            <Row label="مدت" value={fmtDuration(t.duration_seconds)} />
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[10.5px] font-bold" style={{ color: muted }}>
                            <Mini>پیشروی {fmtNum(t.counts.advanced)}</Mini>
                            <Mini>برگشت {fmtNum(t.counts.reverted)}</Mini>
                            <Mini>انتقال {fmtNum(t.counts.transferred)}</Mini>
                            <Mini><Paperclip size={10} /> {fmtNum(t.counts.attachments)}</Mini>
                            <Mini>دیرکرد {fmtNum(t.counts.overdue_steps)}</Mini>
                        </div>
                    </Box>
                ))}
            </div>
        );

    const Mini = ({ children }: { children: React.ReactNode }) => (
        <span className="flex items-center gap-1 rounded-full px-2 py-0.5" style={{ background: isDark ? "rgba(255,255,255,0.05)" : "#fff", border: `1px solid ${border}` }}>
            {children}
        </span>
    );

    const Empty = ({ text: t }: { text: string }) => (
        <div className="flex flex-col items-center gap-2 py-12 text-[12px] font-semibold" style={{ color: muted }}>
            <Boxes size={28} />
            {t}
        </div>
    );

    const renderOrders = (r: CaseReport) =>
        r.order_tasks.length === 0 ? (
            <Empty text="سفارش انبار ثبت نشده است" />
        ) : (
            <div className="space-y-3">
                {r.order_tasks.map((o) => (
                    <Box key={o.id}>
                        <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                                <p className="break-words text-[13px] font-extrabold" style={{ color: text }}>{o.title}</p>
                                <p className="mt-0.5 flex items-center gap-1 text-[10.5px]" style={{ color: muted }}>
                                    <Building2 size={11} /> {o.warehouse?.name || "—"}
                                </p>
                            </div>
                            <Chip status={o.status} label={o.status_display} />
                        </div>
                        {o.note && (
                            <p className="mt-2 whitespace-pre-wrap break-words text-[12px] leading-6" style={{ color: muted }}>{o.note}</p>
                        )}
                        <div className="mt-2 border-t pt-2" style={{ borderColor: border }}>
                            <Row label="مرحله فعلی" value={o.current_step} />
                            <Row label="انجام‌دهنده" value={o.performed_by} />
                            <Row label="مهلت" value={o.deadline?.deadline ? fmtDate(o.deadline.deadline) : "تعیین نشده"} />
                            {o.deadline?.is_overdue && (
                                <p className="flex items-center gap-1 pt-1 text-[11px] font-bold text-rose-500">
                                    <AlertCircle size={12} /> مهلت گذشته است
                                </p>
                            )}
                            <Row label="مبلغ کل" value={fmtNum(o.total_amount)} />
                        </div>
                        <div className="mt-2 space-y-1.5">
                            {o.items.map((it) => (
                                <div key={it.id} className="rounded-xl p-2.5" style={{ background: isDark ? "rgba(255,255,255,0.04)" : "#fff", border: `1px solid ${border}` }}>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="min-w-0 break-words text-[12px] font-bold" style={{ color: text }}>{it.product_name}</span>
                                        <Chip status={it.status} label={it.status_display} />
                                    </div>
                                    <div className="mt-1 flex flex-wrap gap-x-4 text-[11px]" style={{ color: muted }}>
                                        <span>تعداد: {fmtNum(it.quantity)}</span>
                                        <span>انجام‌شده: {fmtNum(it.completed_quantity)}</span>
                                        {it.line_total != null && <span>جمع: {fmtNum(it.line_total)}</span>}
                                    </div>
                                    {it.error_message && <p className="mt-1 text-[11px] font-semibold text-rose-500">{it.error_message}</p>}
                                </div>
                            ))}
                        </div>
                    </Box>
                ))}
            </div>
        );

    const renderTimeline = (r: CaseReport) => {
        if (r.timeline.length === 0) return <Empty text="رویدادی ثبت نشده است" />;
        return (
            <div className="relative pr-1">
                {r.timeline.map((ev, i) => {
                    const meta = EVENT_META[ev.type] ?? { color: "#64748b", icon: <Route size={13} /> };
                    const last = i === r.timeline.length - 1;
                    return (
                        <div key={i} className="relative flex gap-3 pb-4">
                            {!last && (
                                <span className="absolute right-[15px] top-8 bottom-0 w-px" style={{ background: border }} />
                            )}
                            <div className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: `${meta.color}1a`, color: meta.color, border: `1px solid ${meta.color}33` }}>
                                {meta.icon}
                            </div>
                            <div className="min-w-0 flex-1 rounded-2xl p-3" style={{ background: soft, border: `1px solid ${border}` }}>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-[12.5px] font-extrabold" style={{ color: text }}>{ev.title}</p>
                                    <span className="text-[10.5px] font-semibold" style={{ color: muted }}>{fmtDate(ev.at)}</span>
                                </div>
                                {ev.detail && <p className="mt-1 break-words text-[11.5px] leading-5" style={{ color: muted }}>{ev.detail}</p>}
                                {ev.note && <p className="mt-1 whitespace-pre-wrap break-words text-[11.5px] leading-5" style={{ color: text }}>{ev.note}</p>}
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <AnimatePresence>
            {caseId != null && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6" dir="rtl">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                        onClick={onClose}
                    />
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.97 }}
                        transition={{ type: "spring", damping: 26, stiffness: 320 }}
                        className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl shadow-2xl"
                        style={{ background: isDark ? "#12141c" : "#ffffff", border: `1px solid ${border}` }}
                    >
                        <div className="flex items-center justify-between gap-3 border-b px-5 py-4" style={{ borderColor: border }}>
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: "#6366f11a", color: "#6366f1" }}>
                                    <Route size={18} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[11px] font-bold" style={{ color: muted }}>گزارش پرونده</p>
                                    <h2 className="break-words text-[14px] font-extrabold" style={{ color: text }}>
                                        {data?.case.title ?? `پرونده #${fmtNum(caseId)}`}
                                    </h2>
                                </div>
                            </div>
                            <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: soft, color: muted }}>
                                <X size={16} />
                            </button>
                        </div>

                        <div className="flex gap-1.5 overflow-x-auto border-b px-4 py-2.5" style={{ borderColor: border }}>
                            {tabs.map((t) => (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => setTab(t.key)}
                                    className="flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition-colors"
                                    style={
                                        tab === t.key
                                            ? { background: "#6366f1", color: "#fff" }
                                            : { background: soft, color: muted }
                                    }
                                >
                                    {t.label}
                                    {t.count != null && <span className="opacity-80">({fmtNum(t.count)})</span>}
                                </button>
                            ))}
                        </div>

                        <div className="min-h-[240px] flex-1 overflow-y-auto p-4 sm:p-5">
                            {loading && (
                                <div className="flex items-center justify-center gap-2 py-16 text-[12px] font-bold" style={{ color: muted }}>
                                    <Loader2 size={16} className="animate-spin" /> در حال دریافت گزارش…
                                </div>
                            )}
                            {error && (
                                <div className="flex items-center justify-center gap-2 py-16 text-[12px] font-bold text-rose-500">
                                    <AlertCircle size={16} /> {error}
                                </div>
                            )}
                            {data && !loading && (
                                <>
                                    {tab === "overview" && renderOverview(data)}
                                    {tab === "tasks" && renderTasks(data)}
                                    {tab === "orders" && renderOrders(data)}
                                    {tab === "timeline" && renderTimeline(data)}
                                </>
                            )}
                        </div>

                        {data && (
                            <div className="flex items-center justify-between border-t px-5 py-2.5 text-[10.5px] font-semibold" style={{ borderColor: border, color: muted }}>
                                <span className="flex items-center gap-1"><Phone size={10} /> ایجاد: {data.case.created_by} • {fmtDate(data.case.created_at)}</span>
                                <span>تهیه گزارش: {fmtDate(data.generated_at)}</span>
                            </div>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
