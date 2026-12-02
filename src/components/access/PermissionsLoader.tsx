"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { usePermissionStore } from "@/store/permissionStore";
import { accessApi } from "@/lib/api/access";

export default function PermissionsLoader() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const { setCodes, setError, reset } = usePermissionStore();

  useEffect(() => {
    if (!hasHydrated) return;

    if (!isAuthenticated) {
      reset();
      return;
    }

    let cancelled = false;

    accessApi
      .me()
      .then((data) => {
        if (cancelled) return;
        setCodes(data.permissions, data.is_admin, data.enforced);
      })
      .catch(() => {
        if (cancelled) return;
        setError();
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, hasHydrated, setCodes, setError, reset]);

  return null;
}
