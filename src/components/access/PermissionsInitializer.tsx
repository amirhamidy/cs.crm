"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { usePermissionStore } from "@/store/permissionStore";

/** بعد از ورود (و هر بار که برنامه بالا می‌آید) مجوزهای کاربر را می‌گیرد. */
export default function PermissionsInitializer() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userType = useAuthStore((s) => s.userType);
  const userId = useAuthStore((s) => s.userId);
  const load = usePermissionStore((s) => s.load);
  const reset = usePermissionStore((s) => s.reset);

  useEffect(() => {
    if (!isAuthenticated || userType !== 2) {
      reset();
      return;
    }
    void load(true);
  }, [isAuthenticated, userType, userId, load, reset]);

  return null;
}
