import { useCallback, useEffect, useState } from "react";
import { History as HistoryIcon, Search } from "lucide-react";
import { HISTORY_SIZE, scoreApi } from "@/lib/api/score";
import Pagination from "@/components/ui/Pagination";
import { range } from "./calendar";
import {
  fa,
  field,
  formatDateTime,
  panel,
  SignedAmount,
  Status,
  useScoreData,
} from "./shared";

const SIZES = [HISTORY_SIZE, 50, 100];
const COLUMNS = [
  "تاریخ",
  "نوع تغییر",
  "مقدار",
  "دلیل",
  "دوره تأخیر",
  "شناسه تسک",
  "شناسه مرحله",
  "شناسه تسک سفارش",
];

export default function History({
  id,
  year,
  month,
  revision,
}: {
  id: number;
  year: number;
  /** صفر یعنی همه‌ی ماه‌های سال */
  month: number;
  revision: number;
}) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [size, setSize] = useState(HISTORY_SIZE);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 400);
    return () => clearTimeout(timer);
  }, [query]);

  // با عوض شدن بازه، جستجو یا اندازه‌ی صفحه، به صفحه‌ی اول برمی‌گردیم
  const scope = `${id}|${year}|${month}|${revision}|${size}|${search}`;
  const [position, setPosition] = useState({ scope, page: 1 });
  const page = position.scope === scope ? position.page : 1;
  if (position.scope !== scope) setPosition({ scope, page: 1 });

  const load = useCallback(
    (signal: AbortSignal) =>
      scoreApi.history(
        id,
        {
          year,
          month: month || undefined,
          search: search || undefined,
          page,
          page_size: size,
        },
        signal,
      ),
    [id, year, month, search, page, size],
  );
  const logs = useScoreData(load, revision);
  const rows = logs.data?.results ?? [];
  const pages = Math.ceil((logs.data?.count ?? 0) / size);

  return (
    <section className={panel}>
      <h2 className="flex flex-wrap items-center gap-2 text-[13px] font-extrabold">
        <HistoryIcon size={17} className="text-indigo-500" />
        ریز تغییرات {range(year, month)}
        {logs.data && (
          <span className="text-[11px] font-bold text-gray-400">
            ({fa(logs.data.count)} مورد)
          </span>
        )}
      </h2>
      <p className="my-3 text-[11px] text-gray-500 dark:text-gray-400">
        ساعت به وقت تهران است. مبنای محاسبه ماه، زمان جهانی (UTC) است.
      </p>
      <div className="mb-3 flex flex-wrap gap-2">
        <label className="relative min-w-0 flex-1 basis-48">
          <Search className="absolute right-3 top-3 text-gray-400" size={14} />
          <input
            type="search"
            aria-label="جستجو در تغییرات"
            placeholder="جستجو در تغییرات…"
            className={`${field} w-full rounded-full pr-9`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="تعداد در هر صفحه"
          className={field}
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
        >
          {SIZES.map((value) => (
            <option key={value} value={value}>
              {fa(value)} مورد در صفحه
            </option>
          ))}
        </select>
      </div>
      <Status state={logs}>
        {!rows.length ? (
          <p className="py-8 text-center text-gray-500">
            {search
              ? "تغییری مطابق این جستجو پیدا نشد."
              : "تغییری در این بازه ثبت نشده است."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-right text-[11.5px]">
              <thead className="bg-gray-50 text-gray-500 dark:bg-white/5 dark:text-gray-400">
                <tr>
                  {COLUMNS.map((title) => (
                    <th className="p-3" key={title}>
                      {title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                {rows.map((r) => (
                  <tr key={r.id} className="[&>td]:p-3">
                    <td>{formatDateTime(r.created_at)}</td>
                    <td>{r.action === "add" ? "افزایش" : "کسر"}</td>
                    <td>
                      <SignedAmount action={r.action} amount={r.amount} />
                    </td>
                    <td className="max-w-xs whitespace-pre-line break-words">
                      {r.reason || "—"}
                    </td>
                    {[
                      r.overdue_period,
                      r.task,
                      r.department_step,
                      r.order_task,
                    ].map((v, i) => (
                      <td key={i}>{v == null ? "—" : fa(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Status>
      {pages > 1 && (
        <Pagination
          compact
          page={page}
          totalPages={pages}
          onChange={(next) => setPosition({ scope, page: next })}
        />
      )}
    </section>
  );
}
