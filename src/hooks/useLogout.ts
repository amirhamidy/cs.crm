"use client";

import { useRouter } from "next/navigation";
import { authService } from "@/services/authService";
import { getRefreshToken } from "@/lib/clientAuth";
import { useAuthStore } from "@/store/authStore";
import { disablePush } from "@/lib/push";

export const useLogout = () => {
  const router = useRouter();
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const silentLogout = async () => {
    const refresh = getRefreshToken();

    // Remove the current browser endpoint while the access token is still
    // available. Push cleanup is best-effort and must never block logout.
    await disablePush();

    clearAuth();
    void authService.logout(refresh);
  };

  const logout = async () => {
    await silentLogout();
    router.replace("/login/");
  };

  return {
    logout,
    silentLogout,
  };
};
