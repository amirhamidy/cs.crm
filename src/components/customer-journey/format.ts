import type { JourneyResultStatus, JourneyStepState, JourneyEventType, JourneyCommentType } from "@/types/customerJourney";
import type { JourneyAttachment } from "@/types/customerJourney";
import { resolveMediaUrl } from "@/lib/media";

const FA_FULL = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" });
const FA_DAY = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" });
const FA_LONG_DAY = new Intl.DateTimeFormat("fa-IR", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
const FA_TIME = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" });
const FA_NUM = new Intl.NumberFormat("fa-IR");

const parse = (iso?: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** تاریخ و ساعت شمسی؛ برای مقدار خالی «—» */
export const faDate = (iso?: string | null) => {
  const d = parse(iso);
  return d ? FA_FULL.format(d) : "—";
};
export const faDay = (iso?: string | null) => {
  const d = parse(iso);
  return d ? FA_DAY.format(d) : "—";
};
export const faLongDay = (iso?: string | null) => {
  const d = parse(iso);
  return d ? FA_LONG_DAY.format(d) : "—";
};
export const faTime = (iso?: string | null) => {
  const d = parse(iso);
  return d ? FA_TIME.format(d) : "—";
};
/** کلید روز (برای گروه‌بندی تایم‌لاین) بر پایه‌ی زمان محلی */
export const dayKey = (iso?: string | null) => {
  const d = parse(iso);
  return d ? `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` : "unknown";
};
export const faNum = (n: number | string | null | undefined) => {
  if (n === null || n === undefined || n === "") return "—";
  const v = Number(n);
  return Number.isFinite(v) ? FA_NUM.format(v) : String(n);
};

/** ثانیه → «۳ روز و ۴ ساعت» */
export const faDuration = (seconds?: number | null) => {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return "—";
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return "کمتر از یک دقیقه";
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const parts: string[] = [];
  if (d) parts.push(`${faNum(d)} روز`);
  if (h) parts.push(`${faNum(h)} ساعت`);
  if (!d && m) parts.push(`${faNum(m)} دقیقه`);
  return parts.slice(0, 2).join(" و ") || "—";
};

export const fileUrl = (a: Pick<JourneyAttachment, "url">) => resolveMediaUrl(a.url);

/** رنگ‌ها: ثابت برای هر وضعیت نتیجه‌ی تسک */
export const RESULT_TONE: Record<JourneyResultStatus, { label: string; color: string; chip: string }> = {
  in_progress: { label: "در حال انجام", color: "#3b82f6", chip: "bg-blue-500/10 text-blue-600 dark:text-blue-300" },
  completed: { label: "تکمیل‌شده", color: "#10b981", chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" },
  sold: { label: "به فروش رسیده", color: "#8b5cf6", chip: "bg-violet-500/10 text-violet-600 dark:text-violet-300" },
  cancelled: { label: "لغو‌شده", color: "#ef4444", chip: "bg-red-500/10 text-red-600 dark:text-red-300" },
};

export const resultTone = (status?: string | null) =>
  RESULT_TONE[(status ?? "") as JourneyResultStatus] ?? {
    label: status || "نامشخص",
    color: "#94a3b8",
    chip: "bg-gray-500/10 text-gray-500 dark:text-gray-400",
  };

export const STEP_STATE_LABEL: Record<JourneyStepState, string> = {
  done: "انجام‌شده",
  current: "مرحله‌ی فعلی",
  pending: "در انتظار",
  not_reached: "نرسیده",
  skipped: "بدون اقدام",
  reverted: "بازگشت‌خورده",
  transferred: "منتقل‌شده",
  cancelled: "لغو",
  sold: "فروش",
};

export const COMMENT_TONE: Record<JourneyCommentType, { label: string; chip: string; color: string }> = {
  score_reason: { label: "دلیل امتیاز", chip: "bg-amber-500/10 text-amber-600 dark:text-amber-300", color: "#f59e0b" },
  step_note: { label: "یادداشت مرحله", chip: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300", color: "#6366f1" },
  order_note: { label: "یادداشت سفارش", chip: "bg-teal-500/10 text-teal-600 dark:text-teal-300", color: "#14b8a6" },
};

export const EVENT_COLOR: Record<JourneyEventType, string> = {
  customer_created: "#6366f1",
  customer_score: "#f59e0b",
  case_created: "#8b5cf6",
  task_created: "#3b82f6",
  step_advanced: "#10b981",
  step_reverted: "#f97316",
  step_transferred: "#a855f7",
  task_finished: "#14b8a6",
  order_task_created: "#0ea5e9",
};

const ACCENTS = ["#6366f1", "#ec4899", "#10b981", "#f59e0b", "#3b82f6", "#8b5cf6", "#ef4444", "#14b8a6", "#0ea5e9", "#f472b6"];
export const accentFor = (id: number) => ACCENTS[Math.abs(Math.trunc(Number(id) || 0)) % ACCENTS.length];

/** tasks_by_status هم به شکل آبجکت و هم آرایه پذیرفته می‌شود */
export const normalizeByStatus = (
  raw: unknown,
): { status: string; count: number }[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((r) => ({ status: String((r as any)?.status ?? ""), count: Number((r as any)?.count ?? 0) }))
      .filter((r) => r.status && r.count > 0);
  }
  if (typeof raw === "object") {
    return Object.entries(raw as Record<string, unknown>)
      .map(([status, count]) => ({ status, count: Number(count) || 0 }))
      .filter((r) => r.count > 0);
  }
  return [];
};

export const resourceTitles = (raw: unknown): string[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((r) => (typeof r === "string" ? r : (r as any)?.title ?? (r as any)?.name ?? ""))
    .filter(Boolean);
};

export const personNames = (raw: unknown): string[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((r) => (typeof r === "string" ? r : (r as any)?.full_name ?? (r as any)?.name ?? ""))
    .filter(Boolean);
};

export const nameOf = (v: unknown): string => {
  if (!v) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object") return String((v as any).name ?? (v as any).title ?? (v as any).full_name ?? "");
  return String(v);
};
