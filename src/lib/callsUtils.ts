const TZ = "Asia/Tehran";

/**
 * «امروز» به وقت تهران، به شکل YYYY-MM-DD (برای پارامتر date)
 */
export const todayTehran = (): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());

export const fmtTimeTehran = (iso: string): string =>
  new Date(iso).toLocaleTimeString("fa-IR", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
  });

export const fmtDateJalali = (iso: string): string =>
  new Date(iso).toLocaleDateString("fa-IR-u-ca-persian", { timeZone: TZ });

/**
 * مدت مکالمه: 125 → "۲:۰۵"
 */
export const fmtDuration = (s: number): string =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`.replace(
    /\d/g,
    (d) => "۰۱۲۳۴۵۶۷۸۹"[+d],
  );

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]);
}
