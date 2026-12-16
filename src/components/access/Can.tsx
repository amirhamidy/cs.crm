"use client";

import type { ReactNode } from "react";
import { useCan } from "@/hooks/usePermissions";
import type { PermAction } from "@/types/roles";

/**
 * فقط اگر کاربر مجوز داشته باشد فرزندان را نشان می‌دهد.
 *   <Can resource="tasks" action="create"><button>وظیفه‌ی جدید</button></Can>
 * دکمه‌های اقدام روی رکورد (پیشروی، لغو، انتقال، تکمیل، کامنت) با action="edit".
 */
export default function Can({
  resource,
  action = "view",
  fallback = null,
  children,
}: {
  resource: string;
  action?: PermAction;
  fallback?: ReactNode;
  children: ReactNode;
}) {
  const allowed = useCan(resource, action);
  return <>{allowed ? children : fallback}</>;
}
