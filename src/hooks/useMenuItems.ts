"use client";

import { useMemo } from "react";
import { adminMenuItems, userMenuItems } from "@/config/menu";
import { useAuthStore } from "@/store/authStore";
import { usePermissionStore, hasCode } from "@/store/permissionStore";

export function useMenuItems() {
  const userType = useAuthStore((s) => s.userType);
  const permissionState = usePermissionStore();

  return useMemo(() => {
    if (userType === 1) return adminMenuItems;

    if (!permissionState.ready) {
      return userMenuItems.filter((item) => !item.permission);
    }

    return userMenuItems.filter((item) => {
      if (!item.permission) return true;
      return hasCode(permissionState, item.permission);
    });
  }, [userType, permissionState]);
}
