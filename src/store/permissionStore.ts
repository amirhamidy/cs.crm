"use client";

import { create } from "zustand";

export interface PermissionState {
  codes: string[];
  isAdmin: boolean;
  enforced: boolean;
  loaded: boolean;
  error: boolean;
  ready: boolean;
  setCodes: (codes: string[], isAdmin: boolean, enforced: boolean) => void;
  setError: () => void;
  reset: () => void;
}

export const usePermissionStore = create<PermissionState>((set) => ({
  codes: [],
  isAdmin: false,
  enforced: true,
  loaded: false,
  error: false,
  ready: false,

  setCodes: (codes, isAdmin, enforced) =>
    set({
      codes,
      isAdmin,
      enforced,
      loaded: true,
      error: false,
      ready: true,
    }),

  setError: () =>
    set({
      codes: [],
      loaded: true,
      error: true,
      ready: true,
    }),

  reset: () =>
    set({
      codes: [],
      isAdmin: false,
      enforced: true,
      loaded: false,
      error: false,
      ready: false,
    }),
}));

export function hasCode(state: PermissionState, code: string): boolean {
  if (!state.enforced) return true;
  if (state.isAdmin) return true;
  return state.codes.includes(code);
}
