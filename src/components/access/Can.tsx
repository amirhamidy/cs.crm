"use client";

import type { ReactNode } from "react";
import { usePermissionStore, hasCode } from "@/store/permissionStore";

interface CanProps {
  resource: string;
  action: string;
  fallback?: ReactNode;
  children: ReactNode;
}

export default function Can({
  resource,
  action,
  fallback = null,
  children,
}: CanProps) {
  const state = usePermissionStore();

  if (!state.ready) return fallback;

  const code = `${resource}.${action}`;
  const allowed = hasCode(state, code);

  return allowed ? <>{children}</> : <>{fallback}</>;
}
