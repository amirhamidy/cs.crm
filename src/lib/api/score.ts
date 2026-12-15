import axiosInstance from "@/lib/axiosInstance";
import { cached, getOne, invalidate, fetchPage } from "./_core";

const KEY = "score:";
const BASE = "/score/api/v1";
const TTL = 30_000;

export interface EmployeeScore {
  score?: number;
  total_score?: number;
}

export interface AdjustScorePayload {
  employee: number;
  action: "add" | "deduct";
  amount: number;
  reason: string;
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
export interface ScoreChange extends AdjustScorePayload {
  id: number;
  created_at: string;
  department_step: number | null;
  task: number | null;
  order_task: number | null;
  overdue_period: number | null;
}
export const HISTORY_SIZE = 20;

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
  report: (
    year: number,
    month: number,
    employee_id: number | undefined,
    signal: AbortSignal,
  ) =>
    fetchPage<MonthlyScore>(
      `${BASE}/admin/monthly-report/`,
      { year, month, employee_id },
      signal,
    ).then((p) => p.results),
  current: (id: number, signal: AbortSignal) =>
    axiosInstance
      .get<CurrentScore>(`${BASE}/employees/${id}/`, { signal })
      .then((r) => r.data),
  trend: (id: number, year: number, signal: AbortSignal) =>
    fetchPage<MonthlyScore>(
      `${BASE}/employees/${id}/monthly-history/`,
      { year },
      signal,
    ).then((p) => p.results),
  history: (
    id: number,
    year: number,
    month: number | undefined,
    page: number,
    signal: AbortSignal,
  ) =>
    fetchPage<ScoreChange>(
      `${BASE}/employees/${id}/history/`,
      { year, month, page, page_size: HISTORY_SIZE },
      signal,
    ),
  employee: (id: number) =>
    cached(
      `${KEY}employee:${id}`,
      () => getOne<EmployeeScore>(`${BASE}/employees/${id}/`),
      TTL,
    ),

  adjust: async (employeeId: number, payload: AdjustScorePayload) => {
    const { data } = await axiosInstance.post(
      `${BASE}/admin/employees/${employeeId}/adjust/`,
      {
        action: payload.action,
        amount: payload.amount,
        reason: payload.reason,
      },
    );
    invalidate(KEY);
    return data;
  },

  invalidate: () => invalidate(KEY),
};
