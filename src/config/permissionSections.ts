/**
 * چیدمان پنل دسترسی بر اساس سایدبار.
 * نام منبع‌ها (resource) دقیقاً از رجیستری بک‌اند (permissions.py) گرفته شده.
 * اگر یک عمل در بک‌اند وجود نداشته باشد (مثلاً حذف برای موجودی انبار)، در ماتریس غیرفعال/خط‌تیره می‌ماند.
 * hint = داخل آن بخش چه چیزی هست و هر ستون چه معنی دارد.
 */
export interface SectionRow {
  resource: string;
  label: string;
  hint?: string;
}
export interface Section {
  title: string;
  rows: SectionRow[];
}

export const permissionSections: Section[] = [
  {
    title: "داشبورد",
    rows: [{ resource: "dashboard", label: "داشبورد مدیریتی", hint: "فقط مشاهده" }],
  },
  {
    title: "پرونده‌ها",
    rows: [{ resource: "cases", label: "پرونده‌ها", hint: "مشاهده لیست، ساخت پرونده، ویرایش، حذف" }],
  },
  {
    title: "وظایف (وظایف / ایجاد وظایف / بایگانی وظایف)",
    rows: [
      { resource: "tasks", label: "وظایف و بایگانی", hint: "مشاهده وظایف و بایگانی، ایجاد وظیفه، ویرایش و انتقال، حذف" },
    ],
  },
  {
    title: "وظایف تکرارشونده",
    rows: [{ resource: "task_routines", label: "وظایف تکرارشونده", hint: "مشاهده، تعریف، ویرایش، حذف" }],
  },
  {
    title: "تیکت‌ها (ارسال‌شده / دریافتی / بایگانی تیکت‌ها)",
    rows: [{ resource: "internal_tasks", label: "تیکت‌ها", hint: "مشاهده، ارسال تیکت، ویرایش/پاسخ، حذف" }],
  },
  {
    title: "صورت جلسه",
    rows: [{ resource: "meetings", label: "صورت جلسه و امضاکنندگان", hint: "مشاهده، ثبت جلسه، ویرایش، حذف، افزودن امضاکننده" }],
  },
  {
    title: "مشتری",
    rows: [{ resource: "customers", label: "مشتریان", hint: "مشاهده، افزودن، ویرایش، حذف" }],
  },
  {
    title: "انبار",
    rows: [
      { resource: "warehouses", label: "خود انبارها", hint: "مشاهده، ساخت، ویرایش، حذف انبار" },
      { resource: "warehouse_products", label: "کالاها و دسته‌بندی‌ها", hint: "مشاهده، افزودن، ویرایش، حذف" },
      { resource: "warehouse_stock", label: "موجودی و ورود/خروج کالا", hint: "ایجاد = ثبت ورود یا خروج. حذف ندارد" },
      { resource: "warehouse_orders", label: "سفارش‌ها و فاکتورها", hint: "حذف ندارد" },
      { resource: "warehouse_tasks", label: "وظایف انبار و بایگانی آن", hint: "ویرایش = تکمیل یا لغو. ایجاد/حذف ندارد" },
      { resource: "warehouse_staff", label: "کارمندان انبار", hint: "افزودن، ویرایش، حذف نیرو. مشاهده ندارد" },
    ],
  },
  {
    title: "فرآیند خرید و تولید",
    rows: [
      { resource: "purchase_tasks", label: "درخواست‌های خرید", hint: "مشاهده، ثبت، ویرایش، حذف" },
      { resource: "purchase_steps", label: "مراحل فرآیند خرید", hint: "تعریف/ویرایش/حذف مراحل" },
      { resource: "purchase_employees", label: "کارمندان فرآیند خرید", hint: "افزودن، ویرایش، حذف" },
    ],
  },
  {
    title: "تولید",
    rows: [
      { resource: "production_logs", label: "لاگ‌های تولید" },
      { resource: "production_machines", label: "دستگاه‌ها" },
      { resource: "production_molds", label: "قالب‌ها و تعویض قالب" },
      { resource: "production_products", label: "محصولات تولید" },
      { resource: "production_causes", label: "علل توقف و ضایعات" },
      { resource: "production_standards", label: "استاندارد روزانه" },
      { resource: "production_discrepancies", label: "مغایرت‌ها" },
      { resource: "production_reports", label: "گزارش‌ها و جستجو", hint: "فقط مشاهده" },
    ],
  },
  {
    title: "کنترل کیفی",
    rows: [
      { resource: "quality_control", label: "موارد کنترل کیفی", hint: "ویرایش = تأیید یا رد. ایجاد/حذف ندارد" },
      { resource: "quality_control_employees", label: "کارمندان کنترل کیفی", hint: "افزودن، ویرایش، حذف" },
    ],
  },
  {
    title: "منابع انسانی",
    rows: [
      { resource: "hr_documents", label: "پرونده پرسنلی" },
      { resource: "hr_salaries", label: "حقوق" },
      { resource: "hr_leaves", label: "مرخصی" },
      { resource: "hr_work_hours", label: "ساعات کار", hint: "حذف ندارد" },
      { resource: "hr_waste", label: "کسر ضایعات", hint: "فقط مشاهده و ویرایش" },
      { resource: "hr_performance", label: "عملکرد", hint: "ویرایش = تأیید. ایجاد/حذف ندارد" },
    ],
  },
  {
    title: "دپارتمان‌ها",
    rows: [
      { resource: "departments", label: "دپارتمان‌ها", hint: "ساخت، ویرایش، حذف" },
      { resource: "department_steps", label: "مراحل دپارتمان", hint: "ساخت، ویرایش، حذف" },
      { resource: "department_employees", label: "اعضای دپارتمان", hint: "افزودن، ویرایش، حذف" },
    ],
  },
  {
    title: "کاربران (مدیریت کارمندان و کاربران)",
    rows: [
      { resource: "employees", label: "کارمندان", hint: "افزودن، ویرایش، حذف" },
      { resource: "users", label: "کاربران", hint: "افزودن، ویرایش، حذف" },
    ],
  },
  {
    title: "تقویم و یادداشت‌ها",
    rows: [{ resource: "notes", label: "یادداشت‌ها و اخبار شرکت", hint: "مشاهده، ثبت، ویرایش، حذف" }],
  },
];
