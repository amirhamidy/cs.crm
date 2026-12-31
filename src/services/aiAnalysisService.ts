import axios, { type AxiosResponse } from "axios";
import axiosInstance from "@/lib/axiosInstance";
import { refreshAccessToken } from "@/lib/clientAuth";
import type { AnalyzePayload, AnalyzeResponse } from "@/types/aiAnalysis";

export const AI_ANALYZE_URL = "/ai/api/v1/analyze/";

/** تایم‌اوت کلاینت باید از سقف بک‌اند (۶۰ ثانیه × تلاش‌ها) بیشتر باشد. */
const ANALYZE_TIMEOUT_MS = 140_000;

export type AnalyzeErrorKind =
  | "validation"
  | "auth"
  | "forbidden"
  | "rate_limit"
  | "unavailable"
  | "server"
  | "timeout"
  | "network"
  | "unknown";

export interface AnalyzeFieldErrors {
  section?: string;
  period?: string;
  question?: string;
}

export class AnalyzeError extends Error {
  kind: AnalyzeErrorKind;
  status?: number;
  retryAfterSeconds?: number;
  fieldErrors?: AnalyzeFieldErrors;

  constructor(params: {
    kind: AnalyzeErrorKind;
    message: string;
    status?: number;
    retryAfterSeconds?: number;
    fieldErrors?: AnalyzeFieldErrors;
  }) {
    super(params.message);
    this.name = "AnalyzeError";
    this.kind = params.kind;
    this.status = params.status;
    this.retryAfterSeconds = params.retryAfterSeconds;
    this.fieldErrors = params.fieldErrors;
  }
}

function firstString(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return undefined;
}

function parseRetryAfter(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return undefined;

  const seconds = Number(value.trim());
  if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds);

  const date = Date.parse(value);
  if (!Number.isNaN(date)) {
    return Math.max(0, Math.ceil((date - Date.now()) / 1000));
  }

  return undefined;
}

function isTokenNotValid(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  if (error.response?.status !== 403) return false;

  const data = error.response.data as Record<string, unknown> | undefined;
  if (!data || typeof data !== "object") return false;

  if (firstString(data.code) === "token_not_valid") return true;
  const detail = firstString(data.detail) ?? "";
  return detail.toLowerCase().includes("token_not_valid") || detail.includes("Token is invalid");
}

function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds} ثانیه`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} دقیقه`;
  const hours = Math.ceil(minutes / 60);
  return `${hours} ساعت`;
}

function toAnalyzeError(error: unknown): AnalyzeError {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return new AnalyzeError({
        kind: "timeout",
        message:
          "پاسخ تحلیل بیش از حد طول کشید. لطفاً کمی بعد دوباره تلاش کنید.",
      });
    }

    if (!error.response) {
      return new AnalyzeError({
        kind: "network",
        message: "اتصال به سرور برقرار نشد — اتصال شبکه خود را بررسی کنید.",
      });
    }

    const { status, data, headers } = error.response;
    const body = (data && typeof data === "object" ? data : {}) as Record<
      string,
      unknown
    >;
    const detail = firstString(body.detail);

    if (status === 400) {
      const fieldErrors: AnalyzeFieldErrors = {
        section: firstString(body.section),
        period: firstString(body.period),
        question: firstString(body.question),
      };

      const general =
        firstString(body.non_field_errors) ??
        detail ??
        "اطلاعات ارسالی معتبر نیست.";

      return new AnalyzeError({
        kind: "validation",
        status,
        message: general,
        fieldErrors,
      });
    }

    if (status === 401) {
      return new AnalyzeError({
        kind: "auth",
        status,
        message: "نشست شما منقضی شده است — لطفاً دوباره وارد شوید.",
      });
    }

    if (status === 403) {
      return new AnalyzeError({
        kind: "forbidden",
        status,
        message: "این بخش فقط برای مدیران سیستم قابل دسترسی است.",
      });
    }

    if (status === 429) {
      const retryAfter = parseRetryAfter(headers?.["retry-after"]);
      return new AnalyzeError({
        kind: "rate_limit",
        status,
        retryAfterSeconds: retryAfter,
        message: retryAfter
          ? `سقف تحلیل‌های مجاز پر شده است. لطفاً ${formatWait(retryAfter)} دیگر دوباره تلاش کنید.`
          : "سقف تحلیل‌های مجاز پر شده است. لطفاً بعداً دوباره تلاش کنید.",
      });
    }

    if (status === 503 || status === 502 || status === 504) {
      return new AnalyzeError({
        kind: "unavailable",
        status,
        message:
          detail ||
          "سرویس تحلیل هوش مصنوعی در حال حاضر فعال نیست. لطفاً بعداً دوباره تلاش کنید.",
      });
    }

    if (status >= 500) {
      return new AnalyzeError({
        kind: "server",
        status,
        message: "خطای سرور در انجام تحلیل — لطفاً دوباره تلاش کنید.",
      });
    }

    return new AnalyzeError({
      kind: "unknown",
      status,
      message: detail || "خطای نامشخص در انجام تحلیل.",
    });
  }

  return new AnalyzeError({
    kind: "unknown",
    message: "خطای نامشخص در انجام تحلیل.",
  });
}

async function postAnalyze(
  payload: AnalyzePayload,
): Promise<AxiosResponse<AnalyzeResponse>> {
  return axiosInstance.post<AnalyzeResponse>(AI_ANALYZE_URL, payload, {
    timeout: ANALYZE_TIMEOUT_MS,
  });
}

export const aiAnalysisService = {
  analyze: async (payload: AnalyzePayload): Promise<AnalyzeResponse> => {
    const body: AnalyzePayload = {
      section: payload.section,
      period: payload.period,
    };

    const question = payload.question?.trim();
    if (question) body.question = question;

    try {
      const response = await postAnalyze(body);
      return response.data;
    } catch (error) {
      // DRF SimpleJWT برای توکن منقضی ۴۰۳ با کد token_not_valid برمی‌گرداند.
      if (isTokenNotValid(error)) {
        let token: string | null = null;
        try {
          token = await refreshAccessToken();
        } catch {
          token = null;
        }

        if (token) {
          try {
            const response = await postAnalyze(body);
            return response.data;
          } catch (retryError) {
            throw toAnalyzeError(retryError);
          }
        }

        throw new AnalyzeError({
          kind: "auth",
          status: 403,
          message: "نشست شما منقضی شده است — لطفاً دوباره وارد شوید.",
        });
      }

      throw toAnalyzeError(error);
    }
  },
};
