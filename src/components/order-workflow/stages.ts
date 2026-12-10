import type { WorkflowStage } from "@/types/orderWorkflow";

const STAGE_COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#14b8a6",
];

export const STAGES: { key: WorkflowStage; label: string; short: string; color: string }[] = [
  { key: "marketing_review", label: "سفارشات و بازاریابی - تأیید مسئول", short: "بازاریابی", color: STAGE_COLORS[0] },
  { key: "coordination_intake", label: "هماهنگی - بررسی اولیه", short: "هماهنگی (اولیه)", color: STAGE_COLORS[1] },
  { key: "accounting_credit", label: "حسابداری - بررسی اعتبار و پیش‌فاکتور", short: "حسابداری (اعتبار)", color: STAGE_COLORS[2] },
  { key: "warehouse", label: "انبار - آماده‌سازی سفارش", short: "انبار", color: STAGE_COLORS[3] },
  { key: "coordination_confirm", label: "هماهنگی - تأیید نهایی", short: "هماهنگی (نهایی)", color: STAGE_COLORS[4] },
  { key: "shipping", label: "هماهنگی - ارسال", short: "ارسال", color: STAGE_COLORS[5] },
  { key: "accounting_collection", label: "حسابداری - وصول مطالبات", short: "وصول مطالبات", color: STAGE_COLORS[6] },
];
