import axiosInstance from "@/lib/axiosInstance";
import { cached, getOne, invalidate, fetchPage } from "./_core";

const KEY = "score:";
const BASE = "/score/api/v1";
const TTL = 30_000;
/** پیامک پیش از برگشتن پاسخ ارسال می‌شود، پس مهلت پیش‌فرض ۱۵ ثانیه‌ای کافی نیست */
const ADJUST_TIMEOUT = 90_000;

export type ScoreAction = "add" | "deduct";

export interface AdjustScorePayload {
  action: ScoreAction;
  amount: number;
  reason: string;
}

export interface AdjustScoreResult extends AdjustScorePayload {
  message: string;
  employee: number;
  score_log_id: number;
}

export interface CurrentScore {
  employee: number;
  year: number;
  month: number;
  score: number;
  total_added: number;
  total_deducted: number;
}
export interface MonthlyScore extends CurrentScore {
  employee_name: string;
}
export interface ScoreChange {
  id: number;
  employee: number;
  task: number | null;
  department_step: number | null;
  order_task: number | null;
  action: ScoreAction;
  /** همیشه مثبت است؛ علامت از action گرفته می‌شود */
  amount: number;
  reason: string;
  overdue_period: number | null;
  created_at: string;
}
export interface HistoryParams {
  year?: number;
  month?: number;
  search?: string;
  page?: number;
  page_size?: number;
}
export const HISTORY_SIZE = 20;

const statusOf = (error: unknown) =>
  (error as { response?: { status?: number } } | null)?.response?.status;

/**
 * وقتی پاسخی نرسیده یا سرور خطای داخلی داده، معلوم نیست تغییر ثبت شده یا نه.
 * در این حالت نباید کاربر را به ارسال دوباره تشویق کرد.
 */
export function isOutcomeUnknown(error: unknown): boolean {
  const status = statusOf(error);
  return status === undefined || status >= 500;
}

export function scoreError(error: unknown): string {
  const { response } = (error ?? {}) as {
    response?: { status: number; data?: unknown };
  };
  if (!response) return "ارتباط با سرور برقرار نشد. اتصال شبکه را بررسی کنید.";
  switch (response.status) {
    case 401:
      return "لطفاً دوباره وارد حساب خود شوید.";
    case 403:
      return "اجازه دسترسی به این بخش را ندارید.";
    case 404:
      return "کارمند مورد نظر پیدا نشد.";
    case 400: {
      const data = response.data;
      if (typeof data === "string" && data) return data;
      const messages = Object.values(data ?? {})
        .flat()
        .filter((v) => typeof v === "string");
      return messages.join("، ") || "مقادیر واردشده معتبر نیستند.";
    }
    default:
      return "درخواست انجام نشد. دوباره تلاش کنید.";
  }
}

export const scoreApi = {
  /** گزارش ماهانه‌ی کارمندان فعال؛ فقط ادمین یا مدیر دپارتمان */
  report: (
    year: number,
    month: number,
    employee_id: number | undefined,
    signal?: AbortSignal,
  ) =>
    fetchPage<MonthlyScore>(
      `${BASE}/admin/monthly-report/`,
      { year, month, employee_id },
      signal,
    ).then((p) => p.results),

  current: (id: number, signal?: AbortSignal) =>
    axiosInstance
      .get<CurrentScore>(`${BASE}/employees/${id}/`, { signal })
      .then((r) => r.data),

  /** پاسخ این آدرس آرایه‌ی بدون صفحه‌بندی است */
  trend: (id: number, year: number, signal?: AbortSignal, month?: number) =>
    fetchPage<MonthlyScore>(
      `${BASE}/employees/${id}/monthly-history/`,
      { year, month },
      signal,
    ).then((p) => p.results),

  history: (id: number, params: HistoryParams, signal?: AbortSignal) =>
    fetchPage<ScoreChange>(
      `${BASE}/employees/${id}/history/`,
      { page_size: HISTORY_SIZE, ...params },
      signal,
    ),

  /** نسخه‌ی کش‌شده‌ی امتیاز جاری، برای فهرست کارت‌ها */
  employee: (id: number) =>
    cached(
      `${KEY}employee:${id}`,
      () => getOne<CurrentScore>(`${BASE}/employees/${id}/`),
      TTL,
    ),

  /** هر فراخوانی یک رکورد و یک پیامک می‌سازد؛ هرگز خودکار تکرار نشود */
  adjust: async (employeeId: number, payload: AdjustScorePayload) => {
    try {
      const { data } = await axiosInstance.post<AdjustScoreResult>(
        `${BASE}/admin/employees/${employeeId}/adjust/`,
        {
          action: payload.action,
          amount: payload.amount,
          reason: payload.reason,
        },
        { timeout: ADJUST_TIMEOUT },
      );
      return data;
    } finally {
      // در حالت خطا هم ممکن است رکورد ساخته شده باشد
      invalidate(KEY);
    }
  },

  invalidate: () => invalidate(KEY),
};
