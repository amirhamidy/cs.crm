"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { orderWorkflowApi } from "@/lib/api/orderWorkflow";

/**
 * Notification bell که تعداد workflow های actionable را نمایش می‌دهد
 */
interface WorkflowNotificationBellProps {
  onClick?: () => void;
}

export default function WorkflowNotificationBell({ onClick }: WorkflowNotificationBellProps) {
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();

    const fetchCount = async () => {
      setLoading(true);
      try {
        const response = await orderWorkflowApi.page(
          { actionable: true, page: 1, page_size: 1 },
          controller.signal
        );
        if (mounted) {
          setCount(response.count || 0);
        }
      } catch (err) {
        // Silent fail - notification bell is not critical
        if (mounted && err instanceof Error && err.name !== "AbortError") {
          setCount(0);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchCount();

    // Refresh every 2 minutes
    const interval = setInterval(fetchCount, 120000);

    return () => {
      mounted = false;
      controller.abort();
      clearInterval(interval);
    };
  }, []);

  if (loading && count === 0) {
    return null; // Don't show during initial load
  }

  return (
    <div className="relative" onClick={onClick}>
      <Bell size={20} className="text-gray-600 dark:text-gray-300" />
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </div>
  );
}
