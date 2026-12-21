import type {
  CustomerJourney, JourneyHistory, JourneyPerson, JourneyResult, JourneyStep, JourneyTask,
} from "./journeyView";

/* ───────────── formatters ───────────── */

const parse = (value?: string | null) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const toTime = (value?: string | null) => parse(value)?.getTime() ?? 0;

export const fmtDate = (value?: string | null) => {
  const d = parse(value);
  return d ? new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(d) : "—";
};

export const fmtTime = (value?: string | null) => {
  const d = parse(value);
  return d ? new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(d) : "";
};

export const fmtDateTime = (value?: string | null) => {
  const d = parse(value);
  return d ? new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(d) : "—";
};

export const fmtDayLong = (value?: string | null) => {
  const d = parse(value);
  return d ? new Intl.DateTimeFormat("fa-IR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d) : "تاریخ نامشخص";
};

export const dayKey = (value?: string | null) => {
  const d = parse(value);
  return d ? `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` : "unknown";
};

export const fmtNum = (n?: number | null) => (n === undefined || n === null ? "—" : n.toLocaleString("fa-IR"));

export const fmtRelative = (value?: string | null) => {
  const d = parse(value);
  if (!d) return "";
  const diff = d.getTime() - Date.now();
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat("fa", { numeric: "auto" });
  const min = 60_000, hour = 3_600_000, day = 86_400_000;
  if (abs < min) return "همین الان";
  if (abs < hour) return rtf.format(Math.round(diff / min), "minute");
  if (abs < day) return rtf.format(Math.round(diff / hour), "hour");
  if (abs < day * 30) return rtf.format(Math.round(diff / day), "day");
  if (abs < day * 365) return rtf.format(Math.round(diff / (day * 30)), "month");
  return rtf.format(Math.round(diff / (day * 365)), "year");
};

/** مدت بین دو تاریخ به‌صورت متن فارسی («۳ روز و ۴ ساعت») */
export const fmtDuration = (from?: string | null, to?: string | null) => {
  const a = parse(from);
  if (!a) return "";
  const b = parse(to) ?? new Date();
  let minutes = Math.max(0, Math.round((b.getTime() - a.getTime()) / 60_000));
  const days = Math.floor(minutes / 1440); minutes -= days * 1440;
  const hours = Math.floor(minutes / 60); minutes -= hours * 60;
  const parts: string[] = [];
  if (days) parts.push(`${fmtNum(days)} روز`);
  if (hours && parts.length < 2) parts.push(`${fmtNum(hours)} ساعت`);
  if (!parts.length) parts.push(minutes ? `${fmtNum(minutes)} دقیقه` : "کمتر از یک دقیقه");
  return parts.join(" و ");
};

export const fmtSize = (size?: number) => {
  if (!size) return "حجم نامشخص";
  if (size < 1024) return `${fmtNum(size)} بایت`;
  if (size < 1024 * 1024) return `${fmtNum(Math.round(size / 1024))} کیلوبایت`;
  return `${(size / (1024 * 1024)).toLocaleString("fa-IR", { maximumFractionDigits: 1 })} مگابایت`;
};

export const personText = (p?: JourneyPerson | (JourneyPerson | string)[] | string | number | null) => {
  if (p === undefined || p === null || p === "") return "نامشخص";
  if (Array.isArray(p)) return p.map((x) => typeof x === "string" ? x : x?.full_name).filter(Boolean).join("، ") || "نامشخص";
  if (typeof p === "string") return p;
  if (typeof p === "number") return `کاربر ${fmtNum(p)}`;
  return p.full_name || "نامشخص";
};

export const initial = (name?: string) => (name?.trim().charAt(0) || "؟");

/* ───────────── status ───────────── */

export type StatusKey = "in_progress" | "completed" | "cancelled" | "sold";

export const STATUS: Record<StatusKey, { label: string; short: string; dot: string; text: string; chip: string; hex: string }> = {
  sold: { label: "به فروش رسیده", short: "فروش", dot: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400", chip: "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", hex: "#10b981" },
  completed: { label: "تکمیل‌شده", short: "تکمیل", dot: "bg-blue-500", text: "text-blue-600 dark:text-blue-400", chip: "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400", hex: "#3b82f6" },
  in_progress: { label: "در حال انجام", short: "در حال انجام", dot: "bg-amber-500", text: "text-amber-600 dark:text-amber-400", chip: "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400", hex: "#f59e0b" },
  cancelled: { label: "لغوشده", short: "لغو", dot: "bg-red-500", text: "text-red-600 dark:text-red-400", chip: "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400", hex: "#ef4444" },
};

export const statusKey = (raw?: string): StatusKey => {
  const v = (raw || "").toLowerCase();
  if (v === "canceled") return "cancelled";
  return (v in STATUS ? v : "in_progress") as StatusKey;
};

export const taskStatus = (t: { status?: string; result?: JourneyResult }) => statusKey(t.result?.status || t.status);

/* ───────────── accents ───────────── */

const PALETTE = ["#6366f1", "#ec4899", "#10b981", "#f59e0b", "#3b82f6", "#8b5cf6", "#ef4444", "#14b8a6", "#f472b6", "#0ea5e9"];

export const accentFor = (seed?: number | string) => {
  if (typeof seed === "number") return PALETTE[Math.abs(Math.trunc(seed)) % PALETTE.length];
  const s = seed || "";
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
};

export const deptName = (d?: { name?: string } | string | null) => (typeof d === "string" ? d : d?.name) || "دپارتمان نامشخص";
export const deptAccent = (d?: { id?: number; name?: string } | string | null) =>
  typeof d === "object" && d?.id !== undefined ? accentFor(d.id) : accentFor(deptName(d));
export const stepName = (s?: { name?: string } | string | null) => (typeof s === "string" ? s : s?.name) || "";

/* ───────────── steps / history ───────────── */

export const STEP_STATE: Record<string, { label: string; color: string }> = {
  done: { label: "انجام‌شده", color: "#10b981" },
  current: { label: "مرحله فعلی", color: "#6366f1" },
  final: { label: "مرحله پایانی", color: "#8b5cf6" },
  upcoming: { label: "در انتظار", color: "#9ca3af" },
};

export const stepProgress = (steps?: JourneyStep[]) => {
  if (!steps?.length) return 0;
  const done = steps.filter((s) => s.state === "done" || s.state === "sold" || s.state === "transferred").length;
  const cur = steps.some((s) => s.state === "current") ? 0.5 : 0;
  return Math.min(100, Math.round(((done + cur) / steps.length) * 100));
};

export const HISTORY_ACTION: Record<string, { label: string; color: string }> = {
  advanced: { label: "پیشروی به مرحله بعد", color: "#6366f1" },
  forward: { label: "پیشروی به مرحله بعد", color: "#6366f1" },
  reverted: { label: "بازگشت به مرحله قبل", color: "#f59e0b" },
  backward: { label: "بازگشت به مرحله قبل", color: "#f59e0b" },
  transferred: { label: "انتقال به دپارتمان دیگر", color: "#8b5cf6" },
  transfer: { label: "انتقال به دپارتمان دیگر", color: "#8b5cf6" },
  sold: { label: "فروش نهایی", color: "#10b981" },
  completed: { label: "تکمیل وظیفه", color: "#3b82f6" },
  cancelled: { label: "لغو وظیفه", color: "#ef4444" },
  canceled: { label: "لغو وظیفه", color: "#ef4444" },
  created: { label: "ایجاد وظیفه", color: "#14b8a6" },
};

export const historyMeta = (h: JourneyHistory) => {
  const key = (h.action || "").toLowerCase();
  const base = HISTORY_ACTION[key];
  return {
    label: h.action_display || base?.label || h.step_name || "تغییر مرحله",
    color: base?.color || "#6366f1",
  };
};

/* ───────────── unified timeline ───────────── */

export type EventKind = "customer" | "case" | "task" | "step" | "final" | "comment" | "file" | "score";

export interface TimelineEvent {
  key: string;
  kind: EventKind;
  at: string;
  title: string;
  body?: string | null;
  meta: string[];
  color: string;
  taskId?: number;
  caseId?: number;
  score?: number;
  fileUrl?: string;
}

export const EVENT_KIND: Record<EventKind, { label: string; color: string }> = {
  customer: { label: "مشتری", color: "#6366f1" },
  case: { label: "پرونده", color: "#0ea5e9" },
  task: { label: "وظیفه", color: "#14b8a6" },
  step: { label: "تغییر مرحله", color: "#8b5cf6" },
  final: { label: "نتیجه نهایی", color: "#10b981" },
  comment: { label: "نظر", color: "#ec4899" },
  file: { label: "فایل", color: "#3b82f6" },
  score: { label: "امتیاز", color: "#f59e0b" },
};

export function buildTimeline(data: CustomerJourney): TimelineEvent[] {
  const out: TimelineEvent[] = [];
  const c = data.customer;

  if (c?.created_at) {
    out.push({ key: "customer", kind: "customer", at: c.created_at, title: "مشتری ثبت شد", meta: [`ثبت‌کننده: ${personText(c.created_by)}`], color: EVENT_KIND.customer.color });
  }

  (data.cases || []).forEach((cs) => {
    if (cs.created_at) {
      out.push({ key: `case-${cs.id}`, kind: "case", at: cs.created_at, title: `پرونده «${cs.title}» ایجاد شد`, body: cs.description, meta: [`ثبت‌کننده: ${cs.created_by || "نامشخص"}`], color: EVENT_KIND.case.color, caseId: cs.id });
    }
    (cs.order_tasks || []).forEach(o => {
      if (o.created_at) out.push({ key: `order-${o.id}`, kind: "task", at: o.created_at,
        title: `سفارش انبار «${o.title}» ایجاد شد`, meta: [cs.title, personText(o.created_by)],
        color: EVENT_KIND.task.color, caseId: cs.id });
    });
    (cs.tasks || []).forEach((t) => {
      const accent = deptAccent(t.department);
      if (t.created_at) {
        out.push({ key: `task-${t.id}`, kind: "task", at: t.created_at, title: `وظیفه «${t.title}» ساخته شد`, body: t.description, meta: [deptName(t.department), `ثبت‌کننده: ${t.created_by || "نامشخص"}`, `مسئول: ${personText(t.assigned_employees)}`], color: accent, taskId: t.id, caseId: cs.id });
      }
      (t.path?.history || []).forEach((h, i) => {
        if (!h.created_at) return;
        const meta = historyMeta(h);
        const isFinal = ["sold", "completed", "cancelled", "canceled"].includes(h.action.toLowerCase());
        out.push({
          key: `hist-${t.id}-${h.id ?? i}`, kind: isFinal ? "final" : "step", at: h.created_at,
          title: `${meta.label} — ${t.title}`, body: h.note,
          meta: [personText(h.employees), h.step_name || ""].filter(Boolean), color: meta.color, taskId: t.id, caseId: cs.id,
        });
      });
    });
  });

  (data.comments || []).forEach((cm) => {
    if (!cm.created_at) return;
    out.push({ key: `cm-${cm.id}`, kind: "comment", at: cm.created_at, title: `${personText(cm.by)} نظر داد`, body: cm.text, meta: [cm.task_title || "", cm.department_name || "", cm.step_name || ""].filter(Boolean), color: EVENT_KIND.comment.color, taskId: cm.task_id, caseId: cm.case_id });
  });

  (data.files || []).forEach((f) => {
    if (!f.uploaded_at) return;
    out.push({ key: `file-${f.id}`, kind: "file", at: f.uploaded_at, title: `فایل «${f.name || `#${f.id}`}» بارگذاری شد`, meta: [`توسط ${personText(f.uploaded_by)}`, f.kind_display, f.case_title, f.task_title || "", f.step_name || ""].filter(Boolean), color: EVENT_KIND.file.color, taskId: f.task_id ?? undefined, caseId: f.case_id, fileUrl: f.url });
  });

  (data.scores?.items || []).forEach((s) => {
    if (!s.created_at) return;
    out.push({ key: `sc-${s.id}`, kind: "score", at: s.created_at, title: `${personText(s.by)} امتیاز ${fmtNum(s.score)} ثبت کرد`, body: s.reason, meta: [], color: EVENT_KIND.score.color, score: s.score });
  });

  return out.sort((a, b) => toTime(b.at) - toTime(a.at));
}

export function groupByDay<T extends { at: string }>(items: T[]) {
  const groups: { key: string; label: string; items: T[] }[] = [];
  items.forEach((item) => {
    const key = dayKey(item.at);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(item);
    else groups.push({ key, label: fmtDayLong(item.at), items: [item] });
  });
  return groups;
}

/* ───────────── per-task helpers ───────────── */

export const flattenTasks = (data: CustomerJourney): JourneyTask[] => (data.cases || []).flatMap((c) => c.tasks || []);

export const scoreDistribution = (items: { score?: number }[] = []) => {
  const buckets = [5, 4, 3, 2, 1].map((n) => ({ n, count: items.filter((i) => Math.round(i.score || 0) === n).length }));
  const max = Math.max(1, ...buckets.map((b) => b.count));
  return { buckets, max };
};

export const fileKind = (ext?: string, isImage?: boolean) => {
  const e = (ext || "").replace(".", "").toLowerCase();
  if (isImage || ["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(e)) return { label: "تصویر", color: "#ec4899" };
  if (e === "pdf") return { label: "PDF", color: "#ef4444" };
  if (["doc", "docx"].includes(e)) return { label: "Word", color: "#3b82f6" };
  if (["xls", "xlsx", "csv"].includes(e)) return { label: "اکسل", color: "#10b981" };
  if (["ppt", "pptx"].includes(e)) return { label: "ارائه", color: "#f59e0b" };
  if (["zip", "rar", "7z"].includes(e)) return { label: "فشرده", color: "#8b5cf6" };
  return { label: e ? e.toUpperCase() : "فایل", color: "#6b7280" };
};
