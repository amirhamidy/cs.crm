"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AlertCircle, Loader2, ShieldOff } from "lucide-react";
import { usePermission } from "@/hooks/usePermission";
import { routePermissions } from "@/config/routePermissions";

interface RouteGuardProps {
  children: ReactNode;
}

export default function RouteGuard({ children }: RouteGuardProps) {
  const pathname = usePathname();
  const { ready, check } = usePermission();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    if (!ready) {
      setAllowed(null);
      return;
    }

    let longestMatch = "";
    let requiredCodes: string | string[] | undefined;

    for (const [route, codes] of Object.entries(routePermissions)) {
      if (pathname.startsWith(route) && route.length > longestMatch.length) {
        longestMatch = route;
        requiredCodes = codes;
      }
    }

    if (!requiredCodes) {
      setAllowed(true);
      return;
    }

    const hasAccess = check(requiredCodes);
    setAllowed(hasAccess);
  }, [pathname, ready, check]);

  if (allowed === null) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-gray-500">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="text-sm">در حال بررسی دسترسی...</p>
        </div>
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-4">
        <div className="flex max-w-md flex-col items-center gap-4 rounded-xl border border-amber-200 bg-amber-50 p-8 text-center dark:border-amber-900/30 dark:bg-amber-950/20">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
            <ShieldOff className="h-7 w-7 text-amber-600 dark:text-amber-500" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-amber-900 dark:text-amber-200">
              دسترسی محدود
            </h2>
            <p className="text-sm leading-relaxed text-amber-800 dark:text-amber-300">
              شما به این بخش دسترسی ندارید. لطفاً با مدیر سیستم تماس بگیرید.
            </p>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
            <AlertCircle className="h-4 w-4" />
            <span>کد خطا: 403 - Forbidden</span>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
