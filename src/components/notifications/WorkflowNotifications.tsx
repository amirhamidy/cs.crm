"use client";

import { useState } from "react";
import WorkflowNotificationBell from "./WorkflowNotificationBell";
import WorkflowNotificationPanel from "./WorkflowNotificationPanel";

/**
 * Component اصلی notification که شامل bell و panel است
 * برای استفاده در navbar یا header
 */
export default function WorkflowNotifications() {
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsPanelOpen(true)}
        className="relative rounded-full p-2 hover:bg-gray-100 dark:hover:bg-white/5"
        aria-label="نمایش اعلان‌ها"
      >
        <WorkflowNotificationBell />
      </button>

      <WorkflowNotificationPanel
        isOpen={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
      />
    </>
  );
}
