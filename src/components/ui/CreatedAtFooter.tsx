import { Clock } from "lucide-react";

const formatter = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export default function CreatedAtFooter({ value }: { value?: string | null }) {
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return <span dir="rtl" className="relative col-span-full mt-2 flex w-full items-center gap-1.5 border-t border-gray-100 px-2 py-1.5 text-[10.5px] font-medium text-gray-500 dark:border-white/10 dark:text-gray-400">
    <Clock size={12} aria-hidden="true" /> زمان ایجاد:
    <time dateTime={date.toISOString()}>{formatter.format(date)}</time>
  </span>;
}
