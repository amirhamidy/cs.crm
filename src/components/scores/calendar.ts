// Keep API period boundaries intact. A single score period spans two Persian months.
const formatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    ...options,
    timeZone: "UTC",
  });
const full = formatter({ day: "numeric", month: "long", year: "numeric" });
const dayMonth = formatter({ day: "numeric", month: "long" });
const monthYear = formatter({ month: "long", year: "numeric" });
const yearName = formatter({ year: "numeric" });
const shortYear = (date: number) =>
  yearName.formatToParts(date).find((p) => p.type === "year")?.value ??
  yearName.format(date);

export function yearLabel(year: number) {
  return `${monthYear.format(Date.UTC(year, 0, 1))} تا ${monthYear.format(Date.UTC(year, 11, 31))}`;
}
export function monthLabel(year: number, month: number) {
  return `${dayMonth.format(Date.UTC(year, month - 1, 1))} تا ${dayMonth.format(Date.UTC(year, month, 0))}`;
}
export function range(year: number, month: number) {
  const start = Date.UTC(year, month ? month - 1 : 0, 1);
  const end = Date.UTC(year, month || 12, 0);
  const first = shortYear(start) === shortYear(end) ? dayMonth : full;
  return `${first.format(start)} تا ${full.format(end)}`;
}
export function readPeriod(
  params: { get: (key: string) => string | null },
  allowAll = false,
) {
  const now = new Date();
  const current = { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
  const year = Number(params.get("year"));
  const month = Number(params.get("month") ?? -1);
  if (
    !Number.isInteger(year) ||
    year < 2000 ||
    year > current.year ||
    !Number.isInteger(month) ||
    month < (allowAll ? 0 : 1) ||
    month > (year === current.year ? current.month : 12)
  )
    return current;
  return { year, month };
}
