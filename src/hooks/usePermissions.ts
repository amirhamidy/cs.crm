"use client";

import { useCallback } from "react";
import { canDo, usePermissionStore } from "@/store/permissionStore";
import type { PermAction } from "@/types/roles";

/** مجوزهای کاربر فعلی. `can("tasks", "create")` */
export function usePermissions() {
  const data = usePermissionStore((s) => s.data);
  const status = usePermissionStore((s) => s.status);

  const can = useCallback(
    (resource: string, action: PermAction = "view") => canDo(data, resource, action),
    [data],
  );

  return {
    can,
    ready: status === "ready",
    loading: status === "loading" || status === "idle",
    enforced: data?.enforced ?? false,
    isAdmin: data?.is_admin ?? false,
    roles: data?.roles ?? [],
  };
}

export function useCan(resource: string, action: PermAction = "view") {
  return usePermissionStore((s) => canDo(s.data, resource, action));
}
