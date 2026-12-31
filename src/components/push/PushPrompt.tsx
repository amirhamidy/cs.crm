"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, BellRing, X } from "lucide-react";
import { enablePush, isPushSupported } from "@/lib/push";

const DECISION_KEY = "radco-push-prompt-decision";

type PromptStatus = "checking" | "hidden" | "ready" | "loading" | "enabled" | "error";

export default function PushPrompt() {
  const [status, setStatus] = useState<PromptStatus>("checking");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!isPushSupported()) {
      setStatus("hidden");
      return;
    }

    if (Notification.permission === "denied") {
      setStatus("hidden");
      return;
    }

    if (Notification.permission === "granted") {
      // Permission was already granted: silently attach the endpoint to the
      // currently authenticated account (important when accounts are switched).
      enablePush()
        .then(() => setStatus("hidden"))
        .catch((error: unknown) => {
          console.warn("[push] Silent subscription sync failed.", error);
          setStatus("hidden");
        });
      return;
    }

    try {
      setStatus(
        window.localStorage.getItem(DECISION_KEY) === "dismissed"
          ? "hidden"
          : "ready",
      );
    } catch {
      setStatus("ready");
    }
  }, []);

  const dismiss = useCallback(() => {
    try {
      window.localStorage.setItem(DECISION_KEY, "dismissed");
    } catch {}
    setStatus("hidden");
  }, []);

  const activate = useCallback(async () => {
    if (!isPushSupported()) {
      setStatus("hidden");
      return;
    }

    setStatus("loading");
    setMessage("");

    try {
      // Permission prompts must be initiated directly by this user action.
      const permission = await Notification.requestPermission();

      if (permission !== "granted") {
        setStatus("hidden");
        return;
      }

      await enablePush();
      try {
        window.localStorage.removeItem(DECISION_KEY);
      } catch {}
      setStatus("enabled");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "فعال‌سازی اعلان با مشکل مواجه شد. دوباره تلاش کنید.",
      );
      setStatus("error");
    }
  }, []);

  if (status === "checking" || status === "hidden") return null;

  return (
    <section
      dir="rtl"
      aria-label="فعال‌سازی اعلان‌های رادکو"
      className="relative mb-5 overflow-hidden rounded-xl border border-indigo-200/70 bg-indigo-50/80 p-4 text-indigo-950 shadow-sm dark:border-indigo-400/20 dark:bg-indigo-950/30 dark:text-indigo-100"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="بستن پیشنهاد اعلان"
        className="absolute left-3 top-3 rounded-md p-1.5 text-current/60 transition hover:bg-black/5 hover:text-current dark:hover:bg-white/10"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex items-start gap-3 pl-7">
        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
          {status === "enabled" ? (
            <BellRing className="h-5 w-5" />
          ) : (
            <Bell className="h-5 w-5" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold">
            {status === "enabled"
              ? "اعلان‌ها فعال شدند"
              : "اعلان‌های رادکو را فعال کنید"}
          </h2>
          <p className="mt-1 text-xs leading-6 text-current/75">
            {status === "enabled"
              ? "از این پس پیام‌های سیستم را به‌صورت اعلان روی این دستگاه دریافت می‌کنید."
              : "با فعال‌سازی اعلان‌ها، پیام‌های سیستم را حتی خارج از پنل رادکو دریافت می‌کنید."}
          </p>

          {status === "error" && (
            <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
              {message}
            </p>
          )}

          {status !== "enabled" && (
            <button
              type="button"
              onClick={activate}
              disabled={status === "loading"}
              className="mt-3 inline-flex min-h-9 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
            >
              {status === "loading" ? "در حال فعال‌سازی..." : "فعال کردن اعلان‌ها"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
