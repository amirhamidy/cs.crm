"use client";

import { create } from "zustand";
import { rolesApi } from "@/lib/api/roles";
import type { MyPermissions, PermAction } from "@/types/roles";

type Status = "idle" | "loading" | "ready" | "error";

interface PermissionState {
  data: MyPermissions | null;
  status: Status;
  load: (force?: boolean) => Promise<void>;
  reset: () => void;
}

let inflight: Promise<void> | null = null;

export const usePermissionStore = create<PermissionState>((set, get) => ({
  data: null,
  status: "idle",

  load: async (force = false) => {
    if (!force && get().status === "ready") return;
    if (inflight) return inflight;
    set({ status: "loading" });
    inflight = rolesApi
      .me()
      .then((data) => set({ data, status: "ready" }))
      .catch(() => set({ status: "error" }))
      .finally(() => {
        inflight = null;
      });
    return inflight;
  },

  reset: () => set({ data: null, status: "idle" }),
}));

/**
 * آیا کاربر فعلی این عمل را روی این بخش دارد؟
 * قبل از آماده شدن (یا اگر دریافت مجوزها شکست خورد) true برمی‌گردد؛
 * مخفی‌کردن در فرانت فقط راحتی کاربر است و سرور هر درخواست را دوباره بررسی می‌کند.
 */
export function canDo(
  data: MyPermissions | null,
  resource: string,
  action: PermAction,
): boolean {
  if (!data || !data.enforced) return true;
  return data.permissions[resource]?.[action] ?? false;
}
