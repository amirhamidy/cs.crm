import { toast } from "@/components/notifications/toast";

/** بعد از ساخت تسک سفارش فروش، کاربر را به ثبت اقلام/عکس هدایت می‌کند. */
export function notifySalesOrderCreated(created: unknown) {
  const id = Number((created as { order_workflow_id?: number | null } | null)?.order_workflow_id);
  const area = typeof window !== "undefined" && window.location.pathname.startsWith("/admin") ? "admin" : "user";
  const href = `/${area}/order-workflow/${Number.isSafeInteger(id) && id > 0 ? `?workflow=${id}` : ""}`;
  toast.info("سفارش فروش ثبت شد", {
    description: "برای ادامه، در صفحهٔ فرایند سفارش، اقلام یا عکس سفارش را ثبت کنید؛ بدون آن، تأیید بازاریابی انجام نمی‌شود.",
    href,
    duration: 12000,
  });
}
