"use client";

import { useMemo } from "react";
import { usePermissionStore, hasCode } from "@/store/permissionStore";

export function usePermission() {
  const state = usePermissionStore();

  return useMemo(
    () => ({
      ready: state.ready,
      isAdmin: state.isAdmin,
      enforced: state.enforced,

      can: (resource: string, action: string): boolean => {
        return hasCode(state, `${resource}.${action}`);
      },

      canAny: (...codes: string[]): boolean => {
        if (!state.enforced) return true;
        if (state.isAdmin) return true;
        return codes.some((code) => state.codes.includes(code));
      },

      check: (codes: string | string[]): boolean => {
        const list = Array.isArray(codes) ? codes : [codes];
        if (list.length === 0) return true;
        if (!state.enforced) return true;
        if (state.isAdmin) return true;
        return list.some((code) => state.codes.includes(code));
      },
    }),
    [state],
  );
}
