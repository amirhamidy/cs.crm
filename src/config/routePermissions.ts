/**
 * نگاشت مسیرهای صفحات به دسترسی‌های لازم
 * 
 * - طولانی‌ترین پیشوند منطبق برنده است
 * - آرایه = هرکدام کافی است (OR)
 * - [] = آزاد برای همه‌ی کارمندان
 * - undefined/null = آزاد برای همه
 */
export const routePermissions: Record<string, string | string[]> = {
  // پرونده‌ها
  "/user/cases": "cases.view",

  // وظایف
  "/user/processes": "tasks.view",
  "/user/archive": "tasks.view",
  "/user/tasks": "tasks.create",
  "/user/taskroutine": "task_routines.view",

  // تیکت‌های داخلی
  "/user/Ticketsent": "internal_tasks.view",
  "/user/Ticketreceipt": "internal_tasks.view",
  "/user/Ticketarchive": "internal_tasks.view",

  // صورت‌جلسه
  "/user/minutes": "meetings.view",
  "/user/minutes/my-signatures": [], // آزاد

  // مشتریان
  "/user/customer": "customers.view",

  // انبارداری
  "/user/warehouse": [
    "warehouses.view",
    "warehouse_products.view",
    "warehouse_stock.view",
    "warehouse_orders.view",
    "warehouse_tasks.view",
  ],
  "/user/warehouse/products": "warehouse_products.view",
  "/user/warehouse/categories": "warehouse_products.view",
  "/user/warehouse/stock": "warehouse_stock.view",
  "/user/warehouse/ledger": "warehouse_stock.view",
  "/user/warehouse/transactions": "warehouse_stock.view",
  "/user/warehouse/orders": "warehouse_orders.view",
  "/user/warehouse/invoices": "warehouse_orders.view",
  "/user/warehouse/deadlines": "warehouse_orders.view",
  "/user/warehouse/tasks": "warehouse_tasks.view",
  "/user/warehouse/task-archive": "warehouse_tasks.view",

  // خرید
  "/user/purchasing": "purchase_tasks.view",

  // کنترل کیفی
  "/user/qualityControl": "quality_control.view",

  // تولید
  "/user/production/logs": "production_logs.view",

  // منابع انسانی
  "/user/human-resources": "hr_documents.view",

  // آزاد: داشبورد، تقویم، پروفایل
  "/user/dashboard": [],
  "/user/calendar": [],
  "/user/profile": [],
  "/user/my-score": [],
};
