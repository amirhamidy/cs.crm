const clock = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit", hour12: false });
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const record = (value: unknown): Record<string, unknown> => value && typeof value === "object" ? value as Record<string, unknown> : {};

export default function TaskCreationFooter({ task }: { task: unknown }) {
  const row = record(task);
  const stamp = text(row.task_created_at) || text(row.created_at);
  const date = stamp ? new Date(stamp) : null;
  return <div dir="rtl" className="relative col-span-full mt-2 flex w-full flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-200/70 pt-2 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
    <span>ساعت ایجاد: {date && Number.isFinite(date.getTime()) ? <time dateTime={stamp}>{clock.format(date)}</time> : "نامشخص"}</span>
  </div>;
}
