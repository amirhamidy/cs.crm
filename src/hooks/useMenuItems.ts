"use client";

import { useMemo } from "react";
import { adminMenuItems, userMenuItems, type MenuItem } from "@/config/menu";
import { MENU_ACCESS } from "@/config/accessSections";
import { normalizePath } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { canDo, usePermissionStore } from "@/store/permissionStore";

export function useMenuItems(): MenuItem[] {
  const userType = useAuthStore((s) => s.userType);
  const perms = usePermissionStore((s) => s.data);
  const status = usePermissionStore((s) => s.status);

  return useMemo(() => {
    if (userType === 1) return adminMenuItems;

    // تا مجوزها نیامده، آیتم‌های کنترل‌شده را نشان نمی‌دهیم تا چشمک نزنند؛
    // اگر دریافت مجوزها شکست خورد همه نشان داده می‌شود (سرور خودش جلوی دسترسی را می‌گیرد).
    const pending = status === "idle" || status === "loading";

    const canSee = (href: string) => {
      const rule = MENU_ACCESS[normalizePath(href)];
      if (!rule) return true;
      if (pending) return false;
      return canDo(perms, rule.resource, rule.action);
    };

    const result: MenuItem[] = [];

    for (const item of userMenuItems) {
      if (!item.children?.length) {
        if (canSee(item.href)) result.push(item);
        continue;
      }

      // دراپ‌داون: هر زیرمنو جداگانه فیلتر می‌شود
      const allowed = item.children.filter((c) => canSee(c.href));

      if (allowed.length === 0) continue;

      if (allowed.length === 1) {
        // دوراهی بی‌معنی است؛ لینک مستقیم به همان یک گزینه
        const only = allowed[0];
        result.push({ icon: only.icon, label: only.label, href: only.href });
        continue;
      }

      result.push({ ...item, href: allowed[0].href, children: allowed });
    }

    return result;
  }, [userType, perms, status]);
}
