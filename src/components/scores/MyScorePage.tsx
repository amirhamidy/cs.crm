"use client";

import { Suspense, useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import { accountsApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { readPeriod } from "./calendar";
import ScoreDetail from "./ScoreDetail";
import { Status, useScoreData } from "./shared";

export default function MyScorePage() {
  return (
    <div
      dir="rtl"
      className="flex min-w-0 flex-col gap-5 p-3 text-xs text-gray-900 sm:p-4 md:p-6 dark:text-white"
    >
      <Suspense fallback={<p>در حال دریافت امتیاز…</p>}>
        <MyScore />
      </Suspense>
    </div>
  );
}

function MyScore() {
  const username = useAuthStore((state) => state.username);
  const params = useSearchParams();
  const [{ year, month }] = useState(() => readPeriod(params, true));
  // پاسخ me شناسه‌ی کارمند ندارد؛ آن را از فهرست کارمندان با نام کاربری پیدا می‌کنیم
  const load = useCallback(
    () =>
      username
        ? accountsApi.employees.byUsername(username)
        : Promise.resolve(null),
    [username],
  );
  const state = useScoreData(load, 0);

  return (
    <Status state={state}>
      {state.data ? (
        <ScoreDetail
          key={state.data.id}
          id={state.data.id}
          name={state.data.full_name || state.data.username}
          initialYear={year}
          initialMonth={month}
        />
      ) : (
        <p className="py-10 text-center text-gray-500">
          پروفایل کارمندی برای این کاربر پیدا نشد. با مدیر سیستم تماس بگیرید.
        </p>
      )}
    </Status>
  );
}
