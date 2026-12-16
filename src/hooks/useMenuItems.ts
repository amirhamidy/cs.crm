"use client";

import { useMemo } from "react";
import { adminMenuItems, userMenuItems } from "@/config/menu";
import { MENU_ACCESS } from "@/config/accessSections";
import { normalizePath } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { canDo, usePermissionStore } from "@/store/permissionStore";

export function useMenuItems() {
  const userType = useAuthStore((s) => s.userType);
  const perms = usePermissionStore((s) => s.data);
  const status = usePermissionStore((s) => s.status);

  return useMemo(() => {
    if (userType === 1) return adminMenuItems;

    // تا مجوزها نیامده، آیتم‌های کنترل‌شده را نشان نمی‌دهیم تا چشمک نزنند؛
    // اگر دریافت مجوزها شکست خورد همه نشان داده می‌شود (سرور خودش جلوی دسترسی را می‌گیرد).
    if (status === "idle" || status === "loading") {
      return userMenuItems.filter((item) => !MENU_ACCESS[normalizePath(item.href)]);
    }

    return userMenuItems.filter((item) => {
      const rule = MENU_ACCESS[normalizePath(item.href)];
      return !rule || canDo(perms, rule.resource, rule.action);
    });
  }, [userType, perms, status]);
}
