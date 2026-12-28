"use client";
import { Suspense, useCallback, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useSearchParams } from "next/navigation";
import { scoreApi } from "@/lib/api/score";
import { button, Status, useScoreData } from "./shared";
import { readPeriod } from "./calendar";
import ScoreDetail from "./ScoreDetail";

export default function ScoreDetailPage() {
  const { id } = useParams<{ id: string }>();
  const base = usePathname()
    .replace(/\/$/, "")
    .split("/")
    .slice(0, -1)
    .join("/");
  return (
    <div
      dir="rtl"
      className="flex min-w-0 flex-col gap-5 p-3 text-xs text-gray-900 sm:p-4 md:p-6 dark:text-white"
    >
      <Suspense fallback={<p>در حال دریافت اطلاعات کارمند…</p>}>
        {/^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) ? (
          <EmployeePage key={id} id={Number(id)} base={base} />
        ) : (
          <>
            <p>شناسه کارمند معتبر نیست.</p>
            <Link className={button} href={base}>
              بازگشت به گزارش
            </Link>
          </>
        )}
      </Suspense>
    </div>
  );
}
function EmployeePage({ id, base }: { id: number; base: string }) {
  const params = useSearchParams();
  // Preserve the entry period for the return link when browsing other months.
  const [{ year, month }] = useState(() => readPeriod(params, true));
  const entryMonth =
    month ||
    (year === new Date().getUTCFullYear() ? new Date().getUTCMonth() + 1 : 12);
  const backHref = `${base}?year=${year}&month=${entryMonth}`;
  // Verify management access before loading employee-specific endpoints, even on direct links.
  const load = useCallback(
    (signal: AbortSignal) => scoreApi.report(year, entryMonth, id, signal),
    [year, entryMonth, id],
  );
  const report = useScoreData(load, 0);
  const employee = report.data?.find((row) => row.employee === id);
  return (
    <>
      {!employee && (
        <Link className={`${button} self-start`} href={backHref}>
          بازگشت به گزارش
        </Link>
      )}
      <Status state={report}>
        {employee ? (
          <ScoreDetail
            id={id}
            name={employee.employee_name}
            initialYear={year}
            initialMonth={month}
            backHref={backHref}
            canAdjust
          />
        ) : (
          <p>کارمند در فهرست کارکنان فعال پیدا نشد.</p>
        )}
      </Status>
    </>
  );
}
