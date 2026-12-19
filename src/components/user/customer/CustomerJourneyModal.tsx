"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, AlertCircle, ArrowDownToLine, Building2, Check,
  CheckCircle2, ChevronDown, ChevronLeft, Circle, FileText, History,
  MessageSquareText, RefreshCw, Star, UserRound, Users, X,
  Route, TrendingUp,
} from "lucide-react";
import { customersApi } from "@/lib/api";
import { resolveMediaUrl } from "@/lib/media";
import type { CustomerJourney, JourneyCase, JourneyTask, JourneyStep, JourneyPerson } from "@/types/customerJourney";

type Props = { customerId: number; customerName: string; isOpen: boolean; onClose: () => void };
type Tab = "overview" | "scores" | "roadmap" | "cases" | "activity" | "files";

const dateText = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(date);
};
const personText = (person?: JourneyPerson | JourneyPerson[] | string) => {
  if (!person) return "نامشخص";
  if (Array.isArray(person)) return person.map(p => p?.full_name).filter(Boolean).join("، ") || "نامشخص";
  if (typeof person === "string") return person;
  return person.full_name || "نامشخص";
};
const fileSize = (size?: number) => {
  if (!size) return "حجم نامشخص";
  if (size < 1024) return `${size} بایت`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} کیلوبایت`;
  return `${(size / (1024 * 1024)).toFixed(1)} مگابایت`;
};
const statusLabel = (status: string) => ({
  in_progress: "در حال انجام",
  completed: "تکمیل‌شده",
  cancelled: "لغوشده",
  canceled: "لغوشده",
  sold: "فروخته‌شده",
}[status] || status);

const historyActionLabel = (value?: string) => ({
  advanced: "پیشروی به مرحله بعد",
  reverted: "بازگشت به مرحله قبل",
  transferred: "انتقال به دپارتمان دیگر",
  sold: "فروش نهایی",
  completed: "تکمیل وظیفه",
  cancelled: "لغو وظیفه",
  created: "ایجاد وظیفه",
}[value || ""] || value || "تغییر مرحله");

const statusTone = (status?: string) => {
  const value = (status || "").toLowerCase();
  if (["sold", "completed", "done"].includes(value)) return "text-emerald-600 bg-emerald-500/10 border-emerald-500/20";
  if (["cancelled", "canceled"].includes(value)) return "text-rose-600 bg-rose-500/10 border-rose-500/20";
  return "text-indigo-600 bg-indigo-500/10 border-indigo-500/20";
};
const panel = "border border-gray-200/80 bg-white dark:border-white/[0.07] dark:bg-[#171923]";
const muted = "text-gray-500 dark:text-gray-400";

function Metric({ label, value, icon: Icon, tone }: { label: string; value: string | number; icon: typeof Activity; tone: string }) {
  return <div className={`${panel} flex min-w-0 items-center gap-3 rounded-2xl p-3`}>
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={17} /></span>
    <div className="min-w-0"><div className={`text-[10px] ${muted}`}>{label}</div><div className="mt-0.5 truncate text-lg font-black tabular-nums text-gray-900 dark:text-white">{value}</div></div>
  </div>;
}

function TaskJourney({ task }: { task: JourneyTask }) {
  const [expanded, setExpanded] = useState(false);
  const steps = task.path?.steps || [];
  const history = task.path?.history || [];
  return <div className="rounded-2xl border border-gray-200/80 bg-gray-50/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]">
    <button type="button" onClick={() => setExpanded(v => !v)} className="flex w-full items-start gap-3 text-right">
      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${statusTone(task.result?.status || task.status)}`}><Activity size={15} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-extrabold text-gray-800 dark:text-gray-100">{task.title || `وظیفه #${task.id}`}</span>
        <span className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] ${muted}`}>
          {task.department?.name && <span>{task.department.name}</span>}
          {task.current_step?.name && <><span>•</span><span>{task.current_step.name}</span></>}
          <span>•</span><span>{task.result?.status_display || task.status_display || "در جریان"}</span>
        </span>
      </span>
      <ChevronDown size={16} className={`mt-1 shrink-0 text-gray-400 transition-transform ${expanded ? "rotate-180" : ""}`} />
    </button>
    {expanded && <div className="mt-3 border-t border-gray-200 pt-3 dark:border-white/[0.07]">
      {task.description && <p className="mb-3 whitespace-pre-wrap text-[11px] leading-6 text-gray-600 dark:text-gray-300">{task.description}</p>}
      <div className="mb-3 flex flex-wrap gap-2 text-[10px]">
        <span className="rounded-lg bg-white px-2 py-1 text-gray-500 dark:bg-white/[0.05]">ثبت‌کننده: {task.created_by || "نامشخص"}</span>
        <span className="rounded-lg bg-white px-2 py-1 text-gray-500 dark:bg-white/[0.05]">مسئول: {personText(task.assigned_employees)}</span>
        <span className="rounded-lg bg-white px-2 py-1 text-gray-500 dark:bg-white/[0.05]">پرونده: {task.case_title || `#${task.case_id ?? "—"}`}</span>
        <span className="rounded-lg bg-white px-2 py-1 text-gray-500 dark:bg-white/[0.05]">ایجاد: {dateText(task.created_at)}</span>
        {task.completed_at && <span className="rounded-lg bg-white px-2 py-1 text-gray-500 dark:bg-white/[0.05]">اتمام: {dateText(task.completed_at)}</span>}
        <span className="rounded-lg bg-white px-2 py-1 text-gray-500 dark:bg-white/[0.05]">پیوست: {task.attachments_count ?? 0}</span>
      </div>
      {steps.length > 0 && <div className="mb-3">
        <div className="mb-2 text-[10px] font-extrabold text-gray-500">مسیر مراحل دپارتمان</div>
        <div className="flex flex-wrap items-center gap-1.5">
          {steps.map((step, index) => <div key={`${step.id ?? step.name}-${index}`} className="flex items-center gap-1.5">
            <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-bold ${
              step.state === "done" ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600" :
              step.state === "current" ? "border-indigo-500/25 bg-indigo-500/10 text-indigo-600" :
              step.state === "final" ? "border-violet-500/25 bg-violet-500/10 text-violet-600" :
              "border-gray-200 bg-white text-gray-400 dark:border-white/10 dark:bg-white/[0.03]"
            }`}>
              {step.state === "done" ? <Check size={11} /> : step.state === "current" || step.state === "final" ? <Circle size={9} fill="currentColor" /> : null}
              {step.name || "مرحله"}
            </span>
            {index < steps.length - 1 && <ChevronLeft size={12} className="text-gray-300" />}
          </div>)}
        </div>
      </div>}
      {task.result && <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/[0.05] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400">نتیجه نهایی وظیفه</span>
          <span className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${statusTone(task.result.status)}`}>{task.result.final_action_display || task.result.status_display || "در حال انجام"}</span>
        </div>
        {task.result.note && <p className="mt-2 text-[11px] leading-6 text-gray-600 dark:text-gray-300">{task.result.note}</p>}
        {task.result.final_action && <div className={`mt-2 text-[9px] ${muted}`}>اقدام نهایی: {task.result.final_action_display || task.result.final_action}</div>}
        <div className={`mt-2 text-[10px] ${muted}`}>ثبت توسط: {personText(task.result.by)} {task.result.finished_at ? `• ${dateText(task.result.finished_at)}` : ""}</div>
      </div>}
      {history.length > 0 && <div className="mt-3">
        <div className="mb-2 text-[10px] font-extrabold text-gray-500">تاریخچه تغییر مراحل</div>
        <div className="relative mr-1 space-y-3 border-r border-gray-200 pr-4 dark:border-white/10">
          {history.map((item, index) => <div key={item.id ?? index} className="relative">
            <span className="absolute -right-[21px] top-1 h-2 w-2 rounded-full bg-indigo-400 ring-4 ring-gray-50 dark:ring-[#171923]" />
            <div className="text-[10px] font-bold text-gray-700 dark:text-gray-200">{item.action_display || historyActionLabel(item.action || item.type) || item.step_name || "تغییر مرحله"}</div>
            {item.note || item.description ? <p className="mt-1 text-[10px] leading-5 text-gray-500">{item.note || item.description}</p> : null}
            <div className={`mt-1 text-[9px] ${muted}`}>{personText(item.by || item.employee)} • {dateText(item.created_at)}</div>
          </div>)}
        </div>
      </div>}
    </div>}
  </div>;
}

export default function CustomerJourneyModal({ customerId, customerName, isOpen, onClose }: Props) {
  const [data, setData] = useState<CustomerJourney | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [openCases, setOpenCases] = useState<number[]>([]);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setData(await customersApi.journey(customerId)); }
    catch { setError("دریافت گردش مشتری با خطا مواجه شد. اتصال و دسترسی خود را بررسی و دوباره تلاش کنید."); }
    finally { setLoading(false); }
  }, [customerId]);
  useEffect(() => { if (isOpen) { setTab("overview"); setOpenCases([]); load(); } }, [isOpen, load]);
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);
  const cases = data?.cases || [];
  const tasks = useMemo(() => cases.flatMap(c => c.tasks || []), [cases]);
  const tabs: { id: Tab; label: string; count?: number; icon: typeof Activity }[] = [
    { id: "overview", label: "نمای کلی", icon: Activity },
    { id: "scores", label: "امتیازها", count: data?.scores?.items?.length ?? 0, icon: Star },
    { id: "roadmap", label: "نقشه مسیر", count: data?.roadmap?.length ?? 0, icon: Route },
    { id: "cases", label: "پرونده‌ها و وظایف", count: cases.length, icon: Building2 },
    { id: "activity", label: "تعاملات", count: (data?.comments || []).length, icon: MessageSquareText },
    { id: "files", label: "فایل‌ها", count: (data?.files || []).length, icon: FileText },
  ];
  if (!isOpen) return null;
  return <AnimatePresence>
    <motion.div className="fixed inset-0 z-[120] flex items-end justify-center bg-gray-950/65 p-0 backdrop-blur-sm sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <motion.section dir="rtl" initial={{ y: 28, opacity: 0, scale: .985 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 18, opacity: 0 }} transition={{ type: "spring", stiffness: 280, damping: 28 }} className="flex max-h-[96dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[26px] border border-white/10 bg-[#f7f8fc] shadow-2xl dark:bg-[#10121a] sm:max-h-[92dvh] sm:rounded-[26px]">
        <header className="relative overflow-hidden border-b border-gray-200 bg-white px-4 pb-4 pt-4 dark:border-white/[0.07] dark:bg-[#151722] sm:px-6">
          <div className="pointer-events-none absolute -left-12 -top-20 h-48 w-48 rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500"><Activity size={21} /></div>
              <div className="min-w-0"><div className="text-[10px] font-bold tracking-wide text-indigo-500">CUSTOMER JOURNEY</div><h2 className="mt-0.5 truncate text-[15px] font-black text-gray-900 dark:text-white">گردش کامل {customerName}</h2><p className={`mt-1 text-[10px] ${muted}`}>نمای یکپارچه امتیازها، پرونده‌ها، مسیر وظایف و تعاملات مشتری</p></div>
            </div>
            <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-500 transition hover:bg-gray-200 dark:bg-white/[0.06] dark:text-gray-300 dark:hover:bg-white/10" aria-label="بستن"><X size={17} /></button>
          </div>
          <div className="relative mt-4 flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1 dark:bg-white/[0.045]">
            {tabs.map(item => { const Icon = item.icon; return <button key={item.id} type="button" onClick={() => setTab(item.id)} className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[10.5px] font-extrabold transition ${tab === item.id ? "bg-white text-indigo-600 shadow-sm dark:bg-[#252838] dark:text-indigo-300" : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"}`}><Icon size={14} />{item.label}{item.count !== undefined && <span className="rounded-md bg-gray-200/70 px-1.5 py-0.5 text-[9px] dark:bg-white/10">{item.count}</span>}</button>; })}
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {loading && <div className="flex min-h-64 flex-col items-center justify-center gap-3"><span className="h-9 w-9 animate-spin rounded-full border-[3px] border-indigo-500/20 border-t-indigo-500" /><span className={`text-xs ${muted}`}>در حال دریافت مسیر مشتری…</span></div>}
          {!loading && error && <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-center"><AlertCircle size={30} className="text-rose-500" /><p className="max-w-sm text-xs leading-6 text-gray-600 dark:text-gray-300">{error}</p><button type="button" onClick={load} className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white"><RefreshCw size={14} /> تلاش مجدد</button></div>}
          {!loading && !error && data && <>
            {tab === "overview" && <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
                <Metric label="پرونده‌ها" value={data.summary?.cases ?? cases.length} icon={Building2} tone="bg-blue-500/10 text-blue-500" />
                <Metric label="پرونده‌های فعال" value={data.summary?.active_cases ?? cases.filter(c => c.active).length} icon={Activity} tone="bg-emerald-500/10 text-emerald-500" />
                <Metric label="وظایف" value={data.summary?.tasks ?? tasks.length} icon={CheckCircle2} tone="bg-violet-500/10 text-violet-500" />
                <Metric label="میانگین امتیاز" value={data.scores?.average ?? "—"} icon={Star} tone="bg-amber-500/10 text-amber-500" />
              </div>
              <div className="grid gap-3 lg:grid-cols-[1.05fr_.95fr]">
                <section className={`${panel} rounded-2xl p-4`}>
                  <div className="mb-3 flex items-center gap-2 text-xs font-black text-gray-800 dark:text-white"><UserRound size={15} className="text-indigo-500" /> شناسنامه مشتری</div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                    {[["نام", data.customer?.full_name || customerName],["سمت",data.customer?.job_title],["شرکت",data.customer?.company_name],["شماره تماس",data.customer?.phone_number],["آدرس",data.customer?.address],["ثبت‌کننده",typeof data.customer?.created_by === "string" ? data.customer.created_by : typeof data.customer?.created_by === "number" ? `کاربر ${data.customer.created_by}` : data.customer?.created_by?.full_name],["ثبت مشتری",dateText(data.customer?.created_at)]].map(([label,value]) => <div key={label} className="min-w-0"><div className={`text-[9px] ${muted}`}>{label}</div><div className="mt-1 break-words text-[11px] font-bold text-gray-800 dark:text-gray-200">{value || "—"}</div></div>)}
                  </div>
                  {data.customer?.description && <p className="mt-3 border-t border-gray-100 pt-3 text-[10.5px] leading-6 text-gray-600 dark:border-white/[0.06] dark:text-gray-300">{data.customer.description}</p>}
                </section>
                <section className={`${panel} rounded-2xl p-4`}>
                  <div className="mb-3 flex items-center gap-2 text-xs font-black text-gray-800 dark:text-white"><Users size={15} className="text-violet-500" /> دسته‌بندی و امتیاز</div>
                  <div className="flex flex-wrap gap-2">
                    <span className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-bold ${data.classification?.is_potential ? "border-amber-500/20 bg-amber-500/10 text-amber-600" : "border-emerald-500/20 bg-emerald-500/10 text-emerald-600"}`}>{data.classification?.status_display || "وضعیت نامشخص"}</span>
                    <span className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-[10px] text-gray-500 dark:border-white/10 dark:text-gray-300">منبع: {data.classification?.source || "نامشخص"}</span>
                  </div>
                  <div className="mt-4 flex items-end gap-2"><span className="text-3xl font-black text-amber-500">{data.scores?.average ?? "—"}</span><span className={`pb-1 text-[10px] ${muted}`}>از ۵ • {data.scores?.count ?? 0} امتیاز ثبت‌شده</span></div>
                  <div className="mt-3 space-y-2">
                    {(data.scores?.items || []).slice(0, 2).map(score => <div key={score.id} className="rounded-xl bg-gray-50 p-2.5 dark:bg-white/[0.035]"><div className="flex items-center justify-between"><span className="text-[10px] font-bold text-gray-700 dark:text-gray-200">{score.by?.full_name || "کارمند"}</span><span className="text-[10px] font-black text-amber-500">★ {score.score ?? "—"}</span></div>{score.reason && <p className="mt-1 text-[10px] text-gray-500">{score.reason}</p>}<div className={`mt-1 text-[9px] ${muted}`}>{dateText(score.created_at)}</div></div>)}
                    {(data.scores?.items?.length || 0) > 2 && <button type="button" onClick={() => setTab("scores")} className="w-full rounded-xl border border-dashed border-amber-500/25 py-2 text-[10px] font-bold text-amber-600 transition hover:bg-amber-500/5">مشاهده تمام {data.scores?.items?.length} امتیاز</button>}
                    {!data.scores?.items?.length && <div className="py-3 text-center text-[10px] text-gray-400">هنوز امتیازی ثبت نشده است.</div>}
                  </div>
                </section>
              </div>
              <section className={`${panel} rounded-2xl p-4`}>
                <div className="mb-3 flex items-center gap-2 text-xs font-black text-gray-800 dark:text-white"><TrendingUp size={15} className="text-emerald-500" /> وضعیت وظایف</div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {Object.entries(data.summary?.tasks_by_status || {}).map(([key, count]) => <div key={key} className="rounded-xl bg-gray-50 p-3 dark:bg-white/[0.035]"><div className="text-[9px] text-gray-500">{statusLabel(key)}</div><div className="mt-1 text-lg font-black tabular-nums text-gray-900 dark:text-white">{count}</div></div>)}
                  {!Object.keys(data.summary?.tasks_by_status || {}).length && <div className="col-span-full py-3 text-center text-[10px] text-gray-400">آمار تفکیکی وضعیت وظایف در دسترس نیست.</div>}
                </div>
              </section>
              <section className={`${panel} rounded-2xl p-4`}>
                <div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2 text-xs font-black text-gray-800 dark:text-white"><History size={15} className="text-indigo-500" /> آخرین پرونده‌ها</div><button type="button" onClick={() => setTab("cases")} className="text-[10px] font-bold text-indigo-500">مشاهده همه</button></div>
                {cases.length ? <div className="grid gap-2 md:grid-cols-2">{cases.slice(-4).reverse().map(c => <CaseCard key={c.id} item={c} open={openCases.includes(c.id)} onToggle={() => setOpenCases(v => v.includes(c.id) ? v.filter(id => id !== c.id) : [...v,c.id])} />)}</div> : <Empty text="هنوز پرونده‌ای برای این مشتری ثبت نشده است." />}
              </section>
            </div>}
            {tab === "scores" && <section className={`${panel} rounded-2xl p-4`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div><h3 className="text-sm font-black text-gray-900 dark:text-white">سوابق امتیازدهی مشتری</h3><p className={`mt-1 text-[10px] ${muted}`}>تمام امتیازها به ترتیب جدیدترین ثبت</p></div>
                <div className="flex items-center gap-2 rounded-xl bg-amber-500/10 px-3 py-2"><Star size={16} className="text-amber-500" /><strong className="text-lg text-amber-600">{data.scores?.average ?? "—"}</strong><span className="text-[9px] text-amber-700/70">میانگین از ۵</span></div>
              </div>
              <div className="mb-3 grid grid-cols-2 gap-2"><Metric label="تعداد امتیازها" value={data.scores?.count ?? data.scores?.items?.length ?? 0} icon={Star} tone="bg-amber-500/10 text-amber-500" /><Metric label="میانگین امتیاز" value={data.scores?.average ?? "—"} icon={TrendingUp} tone="bg-indigo-500/10 text-indigo-500" /></div>
              {data.scores?.items?.length ? <div className="space-y-2">{data.scores.items.map(score => <article key={score.id} className="rounded-xl border border-gray-200/70 bg-gray-50/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/10 text-amber-600"><Star size={14} /></span><div><div className="text-[11px] font-extrabold text-gray-800 dark:text-gray-100">{score.by?.full_name || "کارمند نامشخص"}</div><div className={`mt-0.5 text-[9px] ${muted}`}>{dateText(score.created_at)}</div></div></div><div className="rounded-lg bg-amber-500/10 px-3 py-1.5 text-sm font-black text-amber-600">★ {score.score ?? "—"} <span className="text-[9px] font-medium">از ۵</span></div></div>{score.reason && <p className="mt-3 border-t border-gray-200/70 pt-2 text-[11px] leading-6 text-gray-600 dark:border-white/[0.06] dark:text-gray-300">{score.reason}</p>}</article>)}</div> : <Empty text="امتیازی برای این مشتری ثبت نشده است." />}
            </section>}
            {tab === "roadmap" && <section className={`${panel} rounded-2xl p-4`}>
              <div className="mb-4"><h3 className="text-sm font-black text-gray-900 dark:text-white">نقشه جامع مسیر مشتری</h3><p className={`mt-1 text-[10px] ${muted}`}>وظایف از قدیمی‌ترین تا جدیدترین، همراه با وضعیت عبور از مراحل دپارتمان</p></div>
              {data.roadmap?.length ? <div className="space-y-4">{data.roadmap.map((item,index) => <article key={item.task_id} className="relative rounded-2xl border border-gray-200/70 bg-gray-50/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]"><div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500"><Route size={16} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-[12px] font-extrabold text-gray-900 dark:text-white">{item.title || `وظیفه #${item.task_id}`}</h4><span className={`rounded-lg border px-2 py-1 text-[9px] font-bold ${statusTone(item.result?.status)}`}>{item.result?.status_display || (item.result?.is_final ? "پایان‌یافته" : "در جریان")}</span></div><div className={`mt-1 flex flex-wrap gap-x-2 gap-y-1 text-[9px] ${muted}`}><span>{item.case_title || `پرونده #${item.case_id ?? "—"}`}</span><span>•</span><span>{typeof item.department === "string" ? item.department : item.department?.name || "دپارتمان نامشخص"}</span><span>•</span><span>{dateText(item.started_at)}</span></div></div></div>
                {item.steps?.length ? <div className="mt-4 overflow-x-auto pb-1"><div className="flex min-w-max items-start">{item.steps.map((step,i) => <div key={step.id ?? `${item.task_id}-${i}`} className="flex items-start"><div className="flex w-28 flex-col items-center text-center"><span className={`flex h-7 w-7 items-center justify-center rounded-full border-2 ${step.state === "done" ? "border-emerald-500 bg-emerald-500 text-white" : step.state === "current" ? "border-indigo-500 bg-indigo-500/10 text-indigo-600" : step.state === "final" ? "border-violet-500 bg-violet-500 text-white" : "border-gray-300 bg-white text-gray-400 dark:border-white/15 dark:bg-white/[0.04]"}`}>{step.state === "done" ? <Check size={13} /> : step.state === "current" ? <Circle size={8} fill="currentColor" /> : step.state === "final" ? <CheckCircle2 size={13} /> : <span className="text-[9px]">{i+1}</span>}</span><span className={`mt-2 text-[9px] font-bold ${step.state === "done" ? "text-emerald-600" : step.state === "current" ? "text-indigo-600" : step.state === "final" ? "text-violet-600" : muted}`}>{step.name || "مرحله"}</span><span className={`mt-0.5 text-[8px] ${muted}`}>{step.state === "done" ? "انجام‌شده" : step.state === "current" ? "مرحله فعلی" : step.state === "final" ? "مرحله پایانی" : "در انتظار"}</span></div>{i < (item.steps?.length || 0)-1 && <span className={`mt-3 h-0.5 w-8 shrink-0 ${step.state === "done" ? "bg-emerald-400" : "bg-gray-200 dark:bg-white/10"}`} />}</div>)}</div></div> : <div className={`mt-3 text-[10px] ${muted}`}>جزئیات مراحل برای این وظیفه موجود نیست.</div>}
                {item.result?.note && <div className="mt-3 rounded-xl border border-emerald-500/15 bg-emerald-500/[0.05] p-3 text-[10px] leading-6 text-gray-600 dark:text-gray-300"><strong className="text-emerald-600">نتیجه: </strong>{item.result.note}</div>}
              </article>)}</div> : <Empty text="نقشه مسیری برای این مشتری ثبت نشده است." />}
            </section>}
            {tab === "cases" && <div className="space-y-3">
              <div className="flex items-center justify-between"><div className="text-xs font-black text-gray-800 dark:text-white">پرونده‌ها و وظایف مرتبط</div><span className={`text-[10px] ${muted}`}>{cases.length} پرونده</span></div>
              {cases.length ? cases.slice().reverse().map(c => <CaseCard key={c.id} item={c} open={openCases.includes(c.id)} onToggle={() => setOpenCases(v => v.includes(c.id) ? v.filter(id => id !== c.id) : [...v,c.id])} />) : <Empty text="پرونده‌ای برای نمایش وجود ندارد." />}
              {data.roadmap?.length ? <section className={`${panel} rounded-2xl p-4`}><h3 className="mb-4 text-xs font-black text-gray-800 dark:text-white">نقشه مسیر کلی مشتری</h3><div className="space-y-3 border-r border-indigo-200 pr-4 dark:border-indigo-500/20">{data.roadmap.map((item,index) => <div key={item.task_id} className="relative"><span className="absolute -right-[21px] top-1 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-white dark:ring-[#171923]" /><div className="text-[11px] font-extrabold text-gray-800 dark:text-gray-100">{item.title || `وظیفه #${item.task_id}`}</div><div className={`mt-1 text-[9px] ${muted}`}>{typeof item.department === "string" ? item.department : item.department?.name} • {typeof item.current_step === "string" ? item.current_step : item.current_step?.name} • {dateText(item.started_at)}</div><div className="mt-2 flex flex-wrap gap-1">{(item.steps || []).map((step: JourneyStep, i: number) => <span key={step.id ?? i} className={`rounded-md px-2 py-1 text-[9px] ${step.state === "done" ? "bg-emerald-500/10 text-emerald-600" : step.state === "current" || step.state === "final" ? "bg-indigo-500/10 text-indigo-600" : "bg-gray-100 text-gray-400 dark:bg-white/5"}`}>{step.name}</span>)}</div></div>)}</div></section> : null}
            </div>}
            {tab === "activity" && <div className="space-y-3">
              <section className={`${panel} rounded-2xl p-4`}><h3 className="mb-3 text-xs font-black text-gray-800 dark:text-white">نظرات و تعاملات ثبت‌شده</h3>{data.comments?.length ? <div className="space-y-3">{data.comments.map(comment => <div key={comment.id} className="rounded-xl bg-gray-50 p-3 dark:bg-white/[0.035]"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[10.5px] font-extrabold text-gray-800 dark:text-gray-200">{personText(comment.by)}</span><span className={`text-[9px] ${muted}`}>{dateText(comment.created_at)}</span></div><p className="mt-2 whitespace-pre-wrap text-[11px] leading-6 text-gray-600 dark:text-gray-300">{comment.text || "—"}</p><div className={`mt-2 flex flex-wrap gap-x-2 text-[9px] ${muted}`}><span>{comment.task_title || `وظیفه #${comment.task_id || "—"}`}</span>{comment.case_id && <span>• پرونده #{comment.case_id}</span>}{comment.department_name && <span>• {comment.department_name}</span>}{comment.step_name && <span>• {comment.step_name}</span>}</div></div>)}</div> : <Empty text="نظری برای این مشتری ثبت نشده است." />}</section>
            </div>}
            {tab === "files" && <section className={`${panel} rounded-2xl p-4`}><h3 className="mb-3 text-xs font-black text-gray-800 dark:text-white">فایل‌ها و پیوست‌های مشتری</h3>{data.files?.length ? <div className="space-y-2">{data.files.map(file => <div key={file.id} className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/[0.06]"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500"><FileText size={17} /></span><div className="min-w-0 flex-1"><div className="truncate text-[11px] font-extrabold text-gray-800 dark:text-gray-100">{file.name || `فایل #${file.id}`}</div><div className={`mt-1 text-[9px] ${muted}`}>{file.task_title || "وظیفه نامشخص"} • {fileSize(file.size)} • {dateText(file.created_at)}</div><div className={`mt-1 text-[9px] ${muted}`}>بارگذاری توسط {personText(file.uploaded_by)}{file.step_name ? ` • ${file.step_name}` : ""} • {file.origin === "step_log" ? "پیوست مرحله" : "پیوست وظیفه"}</div></div>{file.download_url ? <a href={resolveMediaUrl(file.download_url)} target="_blank" rel="noopener noreferrer" download className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 transition hover:bg-indigo-500 hover:text-white" title="دریافت فایل"><ArrowDownToLine size={16} /></a> : <span className="text-[9px] text-gray-400">بدون لینک</span>}</div>)}</div> : <Empty text="فایلی برای این مشتری ثبت نشده است." />}</section>}
            <div className={`pt-2 text-center text-[9px] ${muted}`}>آخرین به‌روزرسانی داده‌ها: {dateText(data.generated_at)}</div>
          </>}
        </main>
        <footer className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 dark:border-white/[0.07] dark:bg-[#151722] sm:px-6"><span className={`text-[9px] ${muted}`}>اطلاعات بر اساس دسترسی حساب کاربری نمایش داده می‌شود.</span><button type="button" onClick={onClose} className="rounded-xl bg-gray-100 px-4 py-2 text-[10px] font-bold text-gray-600 transition hover:bg-gray-200 dark:bg-white/[0.06] dark:text-gray-200 dark:hover:bg-white/10">بستن پنجره</button></footer>
      </motion.section>
    </motion.div>
  </AnimatePresence>;
}

function CaseCard({ item, open, onToggle }: { item: JourneyCase; open: boolean; onToggle: () => void }) {
  return <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white dark:border-white/[0.07] dark:bg-[#171923]">
    <button type="button" onClick={onToggle} className="flex w-full items-center gap-3 p-3 text-right">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.active ? "bg-emerald-500/10 text-emerald-500" : "bg-gray-100 text-gray-400 dark:bg-white/5"}`}><Building2 size={16} /></span>
      <span className="min-w-0 flex-1"><span className="block truncate text-[11px] font-extrabold text-gray-800 dark:text-gray-100">{item.title || `پرونده #${item.id}`}</span><span className="mt-1 block text-[9px] text-gray-500">{item.created_by || "ثبت‌کننده نامشخص"} • {dateText(item.created_at)} • {item.tasks_count ?? item.tasks?.length ?? 0} وظیفه</span></span>
      <span className={`rounded-lg px-2 py-1 text-[9px] font-bold ${item.active ? "bg-emerald-500/10 text-emerald-600" : "bg-gray-100 text-gray-500 dark:bg-white/5"}`}>{item.active ? "فعال" : "بسته"}</span>
      <ChevronDown size={15} className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
    {open && <div className="space-y-2 border-t border-gray-100 p-3 dark:border-white/[0.06]">{item.description && <p className="mb-2 text-[10px] leading-6 text-gray-500">{item.description}</p>}{item.resources?.length ? <div className="flex flex-wrap gap-1">{item.resources.map(resource => <span key={resource.id ?? resource.title} className="rounded-md bg-indigo-500/10 px-2 py-1 text-[9px] text-indigo-600">{resource.title}</span>)}</div> : null}{item.tasks?.length ? item.tasks.map(task => <TaskJourney key={task.id} task={task} />) : <div className="py-3 text-center text-[10px] text-gray-400">وظیفه‌ای در این پرونده ثبت نشده است.</div>}</div>}
  </div>;
}
function Empty({ text }: { text: string }) { return <div className="flex flex-col items-center gap-2 py-10 text-center"><FileText size={23} className="text-gray-300 dark:text-gray-600" /><p className="text-[10.5px] text-gray-500">{text}</p></div>; }
