"use client";

import { useEffect, useState } from "react";
import { X, AlertCircle, Package } from "lucide-react";
import Link from "next/link";
import { AnimatePresence, m } from "framer-motion";
import { orderWorkflowApi } from "@/lib/api/orderWorkflow";
import type { OrderWorkflowSummary } from "@/types/orderWorkflow";
import { Backdrop } from "@/components/ui/Backdrop";
import { panelMotion } from "@/lib/motion";

const STAGE_LABELS: Record<string, string> = {
  marketing: "بازاریابی",
  coordination: "هماهنگی",
  accounting: "حسابداری",
  warehouse: "انبار",
  coordination_final: "تأیید نهایی",
  shipping: "ارسال",
  collection: "وصول",
};

interface WorkflowNotificationPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WorkflowNotificationPanel({
  isOpen,
  onClose,
}: WorkflowNotificationPanelProps) {
  const [workflows, setWorkflows] = useState<OrderWorkflowSummary[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let mounted = true;
    const controller = new AbortController();

    const fetchWorkflows = async () => {
      setLoading(true);
      try {
        const response = await orderWorkflowApi.page(
          { actionable: true, page: 1, page_size: 10 },
          controller.signal
        );
        if (mounted) {
          setWorkflows(response.results || []);
        }
      } catch (err) {
        if (mounted && err instanceof Error && err.name !== "AbortError") {
          setWorkflows([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchWorkflows();

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4">
      <Backdrop onClick={onClose} />
      <m.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.2 }}
        className="relative max-h-[80vh] w-full max-w-md overflow-hidden rounded-t-3xl bg-white dark:bg-gray-900 sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 p-4 dark:border-white/10">
          <div className="flex items-center gap-2">
            <AlertCircle size={20} className="text-rose-500" />
            <h2 className="font-bold">فرایندهای نیازمند اقدام</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1 hover:bg-gray-100 dark:hover:bg-white/5"
            aria-label="بستن"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[60vh] overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-indigo-600 dark:border-gray-700 dark:border-t-indigo-400" />
            </div>
          ) : workflows.length === 0 ? (
            <div className="py-8 text-center">
              <Package size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
              <p className="text-sm text-gray-500 dark:text-gray-400">
                فعلاً فرایندی نیاز به اقدام شما ندارد
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {workflows.map((workflow) => (
                <Link
                  key={workflow.id}
                  href={`/admin/order-workflow?workflow=${workflow.id}`}
                  onClick={onClose}
                  className="block rounded-xl border border-gray-200 p-3 transition-colors hover:bg-gray-50 dark:border-white/10 dark:hover:bg-white/5"
                >
                  <div className="mb-2 flex items-start justify-between">
                    <div>
                      <p className="text-sm font-bold">
                        سفارش #{workflow.customer_order || workflow.id}
                      </p>
                      <p className="text-xs text-gray-500">
                        {workflow.customer_name}
                      </p>
                    </div>
                    <span className="rounded-full bg-indigo-100 px-2 py-1 text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                      {STAGE_LABELS[workflow.stage] || workflow.stage}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                    <span>تسک #{workflow.task}</span>
                    {workflow.receivable_amount && (
                      <>
                        <span>•</span>
                        <span className="font-mono">
                          {parseFloat(workflow.receivable_amount).toLocaleString("fa-IR")} ریال
                        </span>
                      </>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {workflows.length > 0 && (
          <div className="border-t border-gray-200 p-4 dark:border-white/10">
            <Link
              href="/admin/order-workflow"
              onClick={onClose}
              className="block rounded-xl bg-indigo-600 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-indigo-700"
            >
              مشاهده همه فرایندها
            </Link>
          </div>
        )}
      </m.div>
    </div>
  );
}
