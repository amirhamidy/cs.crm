import {
  Archive,
  Boxes,
  Building2,
  CalendarCheck2,
  ClipboardCheck,
  FileSignature,
  FileText,
  FolderKanban,
  Home,
  ListTodo,
  MessageSquareText,
  Search,
  ShieldCheck,
  ShoppingCart,
  UserCog,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { PermAction } from "@/types/roles";

/**
 * نقشه‌ی «بخش‌های سایدبار ← کلیدهای مجوز بک‌اند».
 *
 * مجوزهای بک‌اند روی «resource» تعریف می‌شوند (tasks، customers، ...)،
 * ولی ادمین باید به زبان همان چیزی که در سایدبار می‌بیند تصمیم بگیرد.
 * پس هر resource دقیقاً یک بار، زیر بخشی از سایدبار که «خانه‌اش» است آمده و
 * برای هر عمل (مشاهده/ایجاد/ویرایش/حذف) نوشته شده چه کارهایی در پنل را باز می‌کند.
 *
 * قاعده‌ی بک‌اند: هر اقدام روی یک رکورد موجود (پیشروی، لغو، انتقال، تکمیل،
 * کامنت، آپلود فایل، ...) مجوز «ویرایش» همان بخش را می‌خواهد.
 */

export interface AccessItem {
  /** کلید resource در بک‌اند */
  resource: string;
  /** نام ساده برای ادمین */
  title: string;
  /** توضیح یک‌خطی */
  hint?: string;
  /**
   * هر عمل چه کارهایی را در پنل باز می‌کند.
   * عملی که اینجا نیامده یعنی در پنل چنین کاری وجود ندارد (قابل تیک‌زدن نیست).
   */
  can: Partial<Record<PermAction, string[]>>;
}

export interface AccessNeed {
  resource: string;
  why: string;
}

export interface AccessSection {
  id: string;
  title: string;
  icon: LucideIcon;
  accent: string;
  group: "menu" | "manage";
  /** نام آیتم‌هایی از سایدبار که این بخش را نشان می‌دهند */
  sidebar: string[];
  summary: string;
  items: AccessItem[];
  /** بخش‌های دیگری که صفحه برای پر کردن لیست‌ها فقط «مشاهده»‌شان را می‌خواند */
  needs?: AccessNeed[];
}

export const ACCESS_GROUPS: { id: AccessSection["group"]; title: string; hint: string }[] = [
  {
    id: "menu",
    title: "بخش‌های منوی کارمندان",
    hint: "همان چیزهایی که کارمند در سایدبار می‌بیند",
  },
  {
    id: "manage",
    title: "مدیریت و اطلاعات پایه",
    hint: "دپارتمان‌ها، حساب‌ها و پرونده‌های منابع انسانی",
  },
];

export const ACCESS_SECTIONS: AccessSection[] = [
  {
    id: "dashboard",
    title: "داشبورد",
    icon: Home,
    accent: "#6366f1",
    group: "menu",
    sidebar: ["داشبورد", "آمار و عملکرد"],
    summary: "کارت‌های خلاصه، نمودارها و امتیاز کارمندان",
    items: [
      {
        resource: "dashboard",
        title: "صفحه‌ی داشبورد و آمار",
        can: {
          view: [
            "دیدن کارت‌های خلاصه و نمودارها",
            "دیدن آمار عملکرد و رتبه‌بندی",
            "دیدن فهرست «منبع آشنایی مشتری» (فرم مشتری هم از آن استفاده می‌کند)",
          ],
        },
      },
      {
        resource: "scores",
        title: "امتیاز کارمندان",
        can: {
          view: ["دیدن امتیاز خود و همکاران", "دیدن تاریخچه‌ی امتیاز"],
          edit: ["افزایش یا کاهش امتیاز یک کارمند"],
        },
      },
    ],
    needs: [
      { resource: "tasks", why: "ویجت وظایف" },
      { resource: "internal_tasks", why: "ویجت درخواست‌های داخلی" },
      { resource: "employees", why: "نام همکاران در نمودارها" },
      { resource: "appraisal", why: "تقویم و رویدادهای امروز" },
      { resource: "notes", why: "یادداشت‌های تقویم" },
    ],
  },

  {
    id: "calendar",
    title: "تقویم",
    icon: CalendarCheck2,
    accent: "#0ea5e9",
    group: "menu",
    sidebar: ["تقویم"],
    summary: "رویدادهای تقویم و یادداشت‌های شخصی",
    items: [
      {
        resource: "appraisal",
        title: "رویدادهای تقویم",
        can: { view: ["دیدن رویدادها و مناسبت‌های هر روز"] },
      },
      {
        resource: "notes",
        title: "یادداشت‌های تقویم",
        can: {
          view: ["دیدن یادداشت‌ها"],
          create: ["افزودن یادداشت برای یک روز"],
          edit: ["ویرایش یادداشت"],
          delete: ["حذف یادداشت"],
        },
      },
    ],
  },

  {
    id: "cases",
    title: "پرونده‌ها",
    icon: FolderKanban,
    accent: "#8b5cf6",
    group: "menu",
    sidebar: ["پرونده‌ها"],
    summary: "پرونده‌ی هر مشتری و فایل‌ها و گزارش‌هایش",
    items: [
      {
        resource: "cases",
        title: "پرونده‌ها",
        can: {
          view: [
            "دیدن فهرست و جزئیات پرونده",
            "دیدن فایل‌ها و منابع پیوست پرونده",
            "دیدن گزارش پرونده",
          ],
          create: ["ساخت پرونده‌ی جدید", "افزودن فایل یا منبع به پرونده"],
          edit: [
            "ویرایش مشخصات پرونده",
            "فعال یا غیرفعال کردن پرونده",
            "ویرایش فایل یا منبع پرونده",
          ],
          delete: ["حذف پرونده", "حذف فایل یا منبع پرونده"],
        },
      },
    ],
    needs: [
      { resource: "customers", why: "انتخاب مشتری در فرم پرونده" },
      { resource: "departments", why: "انتخاب دپارتمان" },
      { resource: "employees", why: "انتخاب مسئول" },
      { resource: "tasks", why: "دیدن وظایف داخل پرونده" },
    ],
  },

  {
    id: "tasks",
    title: "وظایف",
    icon: ListTodo,
    accent: "#3b82f6",
    group: "menu",
    sidebar: ["وظایف", "ایجاد وظایف"],
    summary: "کارت‌های وظیفه و حرکتشان بین مرحله‌ها",
    items: [
      {
        resource: "tasks",
        title: "وظایف (کانبان و کارت‌ها)",
        can: {
          view: [
            "دیدن وظایف و مرحله‌ی فعلی هرکدام",
            "دیدن تاریخچه، کامنت‌ها و فایل‌های وظیفه",
            "دیدن مهلت هر مرحله",
          ],
          create: ["ساخت وظیفه‌ی جدید (با پرونده یا بدون پرونده)"],
          edit: [
            "ویرایش مشخصات وظیفه",
            "پیشروی به مرحله‌ی بعد و بازگشت به مرحله‌ی قبل",
            "انتقال وظیفه به همکار یا دپارتمان دیگر",
            "تکمیل، لغو و بازگشایی وظیفه",
            "ثبت «فروخته شد»",
            "نوشتن کامنت و توضیحات",
            "آپلود فایل روی وظیفه",
            "تعیین یا تغییر مهلت مرحله",
          ],
          delete: ["حذف وظیفه", "حذف مهلت مرحله"],
        },
      },
    ],
    needs: [
      { resource: "cases", why: "انتخاب پرونده" },
      { resource: "customers", why: "انتخاب مشتری" },
      { resource: "departments", why: "انتخاب دپارتمان" },
      { resource: "department_steps", why: "مرحله‌های هر دپارتمان" },
      { resource: "department_members", why: "اعضای هر دپارتمان" },
      { resource: "employees", why: "انتخاب مسئول وظیفه" },
    ],
  },

  {
    id: "task-archive",
    title: "بایگانی وظایف",
    icon: Archive,
    accent: "#64748b",
    group: "menu",
    sidebar: ["بایگانی وظایف"],
    summary: "وظایف تمام‌شده، لغوشده و فروخته‌شده",
    items: [
      {
        resource: "task_archive",
        title: "بایگانی وظایف",
        hint: "این بخش فقط نمایشی است",
        can: { view: ["دیدن وظایف بایگانی‌شده و جزئیاتشان"] },
      },
    ],
    needs: [
      { resource: "employees", why: "نام مسئول در هر کارت" },
      { resource: "departments", why: "فیلتر دپارتمان" },
    ],
  },

  {
    id: "internal",
    title: "درخواست داخلی و وظایف تکرارشونده",
    icon: MessageSquareText,
    accent: "#ec4899",
    group: "menu",
    sidebar: [
      "درخواست‌های داخلی",
      "درخواست داخلی (ارسالی)",
      "درخواست داخلی (دریافتی)",
      "وظایف تکرارشونده",
    ],
    summary: "درخواست بین همکاران و وظیفه‌هایی که خودکار تکرار می‌شوند",
    items: [
      {
        resource: "internal_tasks",
        title: "درخواست‌های داخلی و وظایف تکرارشونده",
        can: {
          view: [
            "دیدن درخواست‌های ارسالی و دریافتی",
            "دیدن گفتگو و پیوست‌ها",
            "دیدن فهرست وظایف تکرارشونده",
          ],
          create: ["ارسال درخواست داخلی جدید", "ساخت وظیفه‌ی تکرارشونده"],
          edit: [
            "ویرایش درخواست",
            "تکمیل، لغو و بازگشایی درخواست",
            "فعال یا غیرفعال کردن",
            "تعیین یا تغییر مهلت",
            "آپلود پیوست و نوشتن در گفتگو",
          ],
          delete: ["حذف درخواست", "حذف پیوست", "حذف وظیفه‌ی تکرارشونده"],
        },
      },
    ],
    needs: [
      { resource: "employees", why: "انتخاب گیرنده" },
      { resource: "departments", why: "انتخاب دپارتمان" },
    ],
  },

  {
    id: "internal-archive",
    title: "بایگانی درخواست‌های داخلی",
    icon: Archive,
    accent: "#94a3b8",
    group: "menu",
    sidebar: ["بایگانی درخواست‌های داخلی"],
    summary: "درخواست‌های داخلی بسته‌شده",
    items: [
      {
        resource: "internal_task_archive",
        title: "بایگانی درخواست‌های داخلی",
        hint: "این بخش فقط نمایشی است",
        can: { view: ["دیدن درخواست‌های بایگانی‌شده و جزئیاتشان"] },
      },
    ],
    needs: [{ resource: "employees", why: "نام فرستنده و گیرنده" }],
  },

  {
    id: "minutes",
    title: "صورت‌جلسه",
    icon: FileText,
    accent: "#14b8a6",
    group: "menu",
    sidebar: ["صورت جلسه"],
    summary: "ثبت جلسه‌ها و امضای حاضران",
    items: [
      {
        resource: "minutes",
        title: "صورت‌جلسه‌ها",
        can: {
          view: ["دیدن فهرست و متن صورت‌جلسه‌ها", "دیدن «امضاهای من»"],
          create: ["ثبت صورت‌جلسه‌ی جدید"],
          edit: ["ویرایش صورت‌جلسه", "ارسال برای امضا", "ثبت امضا"],
          delete: ["حذف صورت‌جلسه"],
        },
      },
    ],
    needs: [{ resource: "employees", why: "انتخاب حاضران و امضاکنندگان" }],
  },

  {
    id: "contracts",
    title: "قراردادها",
    icon: FileSignature,
    accent: "#a855f7",
    group: "menu",
    sidebar: ["قراردادها"],
    summary: "قراردادها و امضای آن‌ها",
    items: [
      {
        resource: "hr",
        title: "قراردادها و امضاها",
        can: {
          view: ["دیدن قراردادها و وضعیت امضا"],
          create: ["ثبت قرارداد جدید"],
          edit: ["ویرایش قرارداد", "ارسال برای امضا", "ثبت امضا"],
          delete: ["حذف قرارداد"],
        },
      },
    ],
    needs: [
      { resource: "employees", why: "انتخاب طرف قرارداد" },
      { resource: "departments", why: "انتخاب دپارتمان" },
    ],
  },

  {
    id: "customers",
    title: "مشتری",
    icon: UserRound,
    accent: "#f59e0b",
    group: "menu",
    sidebar: ["مشتری"],
    summary: "فهرست مشتریان، امتیازها و حساب‌های بازارگاه",
    items: [
      {
        resource: "customers",
        title: "مشتریان",
        can: {
          view: [
            "دیدن فهرست و جزئیات مشتری",
            "دیدن امتیازهای مشتری",
            "دیدن حساب‌های بازارگاه مشتری",
          ],
          create: [
            "افزودن مشتری",
            "افزودن گروهی مشتری از فایل اکسل",
            "افزودن حساب بازارگاه برای مشتری",
          ],
          edit: [
            "ویرایش اطلاعات مشتری",
            "ویرایش حساب بازارگاه",
            "نمایش رمز حساب بازارگاه",
          ],
          delete: ["حذف مشتری", "حذف حساب بازارگاه"],
        },
      },
    ],
    needs: [{ resource: "dashboard", why: "فهرست «منبع آشنایی» در فرم مشتری" }],
  },

  {
    id: "warehouse",
    title: "انبار",
    icon: Boxes,
    accent: "#10b981",
    group: "menu",
    sidebar: ["انبارداری", "انبار"],
    summary: "انبارها، کالاها، موجودی، انبارداران و سفارش‌های انبار",
    items: [
      {
        resource: "warehouses",
        title: "انبارها",
        can: {
          view: ["دیدن انبارها"],
          create: ["ساخت انبار جدید"],
          edit: ["ویرایش انبار"],
          delete: ["حذف انبار"],
        },
      },
      {
        resource: "products",
        title: "کالاها و دسته‌بندی‌ها",
        can: {
          view: ["دیدن کالاها و دسته‌بندی‌ها"],
          create: [
            "افزودن کالا",
            "افزودن دسته‌بندی",
            "افزودن گروهی کالا از فایل",
          ],
          edit: ["ویرایش کالا", "ویرایش دسته‌بندی"],
          delete: ["حذف کالا", "حذف دسته‌بندی"],
        },
      },
      {
        resource: "warehouse_stock",
        title: "موجودی و گردش انبار",
        can: {
          view: ["دیدن موجودی هر کالا", "دیدن گردش و دفتر کل انبار"],
          create: ["ثبت ورود کالا", "ثبت خروج کالا", "ثبت موجودی اولیه"],
          edit: ["تغییر حداقل و حداکثر موجودی"],
        },
      },
      {
        resource: "warehouse_staff",
        title: "انبارداران",
        can: {
          view: ["دیدن انبارداران هر انبار"],
          create: ["افزودن انباردار"],
          edit: ["ویرایش دسترسی انباردار"],
          delete: ["برداشتن انباردار از انبار"],
        },
      },
      {
        resource: "warehouse_tasks",
        title: "وظایف انبار",
        can: {
          view: ["دیدن وظایف انبار، بایگانی و مهلت‌ها"],
          edit: ["تکمیل، لغو و بازگشایی وظیفه‌ی انبار", "تغییر مهلت"],
        },
      },
      {
        resource: "order_tasks",
        title: "سفارش‌های انبار و فاکتورها",
        can: {
          view: ["دیدن سفارش‌ها، فاکتورها و بایگانی سفارش‌ها"],
          create: ["ثبت سفارش انبار", "افزودن کالا به سفارش", "آپلود پیوست سفارش"],
          edit: ["ویرایش سفارش", "تأیید سفارش و تغییر وضعیت"],
          delete: ["حذف سفارش یا پیوست"],
        },
      },
    ],
    needs: [
      { resource: "employees", why: "انتخاب انباردار" },
      { resource: "customers", why: "انتخاب مشتری در سفارش" },
    ],
  },

  {
    id: "purchasing",
    title: "فرآیند خرید و تولید",
    icon: ShoppingCart,
    accent: "#f97316",
    group: "menu",
    sidebar: ["فرآیند خرید", "فرآیند خرید و تولید"],
    summary: "وظایف خرید، مرحله‌ها، ماشین‌ها و گزارش تولید",
    items: [
      {
        resource: "purchasing",
        title: "فرآیند خرید",
        can: {
          view: [
            "دیدن وظایف خرید، مرحله‌ها و اعضا",
            "دیدن بایگانی و تاریخچه",
            "دیدن پیوست‌ها",
          ],
          create: ["ساخت وظیفه‌ی خرید", "افزودن مرحله", "افزودن عضو", "آپلود پیوست"],
          edit: [
            "ویرایش وظیفه",
            "پیشروی یا بازگشت به مرحله‌ی دیگر",
            "تغییر وضعیت",
            "ویرایش مرحله یا عضو",
          ],
          delete: ["حذف وظیفه", "حذف مرحله", "حذف عضو"],
        },
      },
      {
        resource: "production",
        title: "تولید (ماشین‌ها و گزارش‌ها)",
        can: {
          view: ["دیدن ماشین‌ها، لاگ‌های تولید و گزارش ماهانه"],
          create: ["ثبت ماشین", "ثبت لاگ تولید"],
          edit: ["ویرایش ماشین"],
          delete: ["حذف ماشین", "حذف لاگ تولید"],
        },
      },
    ],
    needs: [
      { resource: "employees", why: "انتخاب اعضا" },
      { resource: "products", why: "انتخاب کالا" },
    ],
  },

  {
    id: "quality",
    title: "کنترل کیفی",
    icon: ShieldCheck,
    accent: "#22c55e",
    group: "menu",
    sidebar: ["کنترل کیفی"],
    summary: "بازبینی موارد و تیم کنترل کیفی",
    items: [
      {
        resource: "quality_control",
        title: "کنترل کیفی",
        can: {
          view: ["دیدن موارد در انتظار و بررسی‌شده", "دیدن اعضای تیم"],
          create: ["ثبت مورد جدید", "افزودن عضو به تیم"],
          edit: ["تأیید یا رد مورد", "ویرایش مورد"],
          delete: ["حذف مورد", "برداشتن عضو از تیم"],
        },
      },
    ],
    needs: [{ resource: "employees", why: "انتخاب اعضای تیم" }],
  },

  {
    id: "orders",
    title: "سفارش‌های مشتریان",
    icon: ClipboardCheck,
    accent: "#06b6d4",
    group: "menu",
    sidebar: ["پرتال مشتری", "سفارش‌های مشتریان", "حساب‌های پرتال مشتریان"],
    summary: "سفارش‌هایی که مشتری از پرتال ثبت می‌کند و حساب‌های پرتال",
    items: [
      {
        resource: "customer_portal",
        title: "سفارش‌ها و حساب‌های پرتال",
        can: {
          view: ["دیدن سفارش‌های مشتریان", "دیدن حساب‌های پرتال"],
          create: ["ساخت حساب پرتال برای مشتری", "صدور رمز یک‌بارمصرف"],
          edit: ["تغییر وضعیت سفارش", "تعیین رمز حساب پرتال"],
          delete: ["حذف حساب پرتال"],
        },
      },
    ],
    needs: [{ resource: "customers", why: "انتخاب مشتری برای حساب پرتال" }],
  },

  {
    id: "search",
    title: "جست‌وجوی سراسری",
    icon: Search,
    accent: "#0891b2",
    group: "menu",
    sidebar: ["نوار جست‌وجوی بالای صفحه"],
    summary: "جست‌وجو در همه‌ی بخش‌ها از نوار بالا",
    items: [
      {
        resource: "search",
        title: "جست‌وجوی سراسری",
        hint: "این بخش فقط نمایشی است",
        can: { view: ["استفاده از جست‌وجوی نوار بالا"] },
      },
    ],
  },

  {
    id: "departments",
    title: "دپارتمان‌ها",
    icon: Building2,
    accent: "#6366f1",
    group: "manage",
    sidebar: ["دپارتمان‌ها"],
    summary: "دپارتمان‌ها، مرحله‌های هر دپارتمان و اعضایشان",
    items: [
      {
        resource: "departments",
        title: "دپارتمان‌ها",
        hint: "بیشتر صفحه‌ها برای فیلتر و انتخاب دپارتمان به «مشاهده» نیاز دارند",
        can: {
          view: ["دیدن دپارتمان‌ها"],
          create: ["ساخت دپارتمان"],
          edit: ["ویرایش دپارتمان"],
          delete: ["حذف دپارتمان"],
        },
      },
      {
        resource: "department_steps",
        title: "مرحله‌های دپارتمان",
        can: {
          view: ["دیدن مرحله‌ها"],
          create: ["افزودن مرحله"],
          edit: ["ویرایش و جابه‌جایی مرحله"],
          delete: ["حذف مرحله"],
        },
      },
      {
        resource: "department_members",
        title: "اعضای دپارتمان",
        can: {
          view: ["دیدن اعضای هر دپارتمان"],
          create: ["افزودن عضو"],
          edit: ["تعیین مدیر دپارتمان"],
          delete: ["برداشتن عضو از دپارتمان"],
        },
      },
    ],
    needs: [
      { resource: "tasks", why: "شمار وظایف فعال هر دپارتمان" },
      { resource: "employees", why: "انتخاب عضو" },
    ],
  },

  {
    id: "users",
    title: "کاربران",
    icon: UserCog,
    accent: "#ef4444",
    group: "manage",
    sidebar: ["کارمندان", "کاربران"],
    summary: "حساب ورود و پروفایل کارمندان",
    items: [
      {
        resource: "users",
        title: "حساب‌های کاربری",
        can: {
          view: ["دیدن حساب‌ها"],
          create: ["ساخت حساب کاربری"],
          edit: ["فعال یا غیرفعال کردن حساب", "تغییر نام کاربری و رمز"],
          delete: ["حذف حساب"],
        },
      },
      {
        resource: "employees",
        title: "کارمندان",
        hint: "بیشتر فرم‌ها برای انتخاب همکار به «مشاهده» نیاز دارند",
        can: {
          view: ["دیدن فهرست و پروفایل کارمندان"],
          create: ["افزودن کارمند"],
          edit: ["ویرایش پروفایل کارمند"],
          delete: ["حذف کارمند"],
        },
      },
    ],
    needs: [
      { resource: "departments", why: "دپارتمان هر کارمند" },
      { resource: "tasks", why: "وظایف فعال هر کارمند" },
      { resource: "internal_tasks", why: "درخواست‌های هر کارمند" },
      { resource: "scores", why: "امتیاز هر کارمند" },
    ],
  },

  {
    id: "hr",
    title: "منابع انسانی",
    icon: Users,
    accent: "#d946ef",
    group: "manage",
    sidebar: ["منابع انسانی"],
    summary: "پرونده‌ها و اسناد منابع انسانی",
    items: [
      {
        resource: "documents",
        title: "اسناد منابع انسانی",
        can: {
          view: ["دیدن اسناد و مراحل"],
          create: ["ثبت سند یا پرونده‌ی جدید"],
          edit: ["ویرایش سند", "پیشروی مراحل"],
          delete: ["حذف سند"],
        },
      },
    ],
    needs: [
      { resource: "employees", why: "انتخاب کارمند" },
      { resource: "departments", why: "انتخاب دپارتمان" },
      { resource: "department_members", why: "اعضای دپارتمان" },
    ],
  },
];

/** بخش‌هایی که عمداً زیر کنترل نقش‌ها نیستند. */
export const UNCONTROLLED_AREAS: { title: string; reason: string }[] = [
  {
    title: "فرایند سفارش‌ها",
    reason: "مجوزهایش طبق مرحله‌ی خود فرایند و نقش دپارتمان است، نه نقش‌ها.",
  },
  { title: "ورود و توکن", reason: "همه‌ی کاربران باید بتوانند وارد شوند." },
  { title: "مدیریت نقش‌ها", reason: "فقط ادمین به آن دسترسی دارد." },
];

/* -------------------------------------------------------------------------- */

export const ITEM_BY_RESOURCE: Record<string, AccessItem> = Object.fromEntries(
  ACCESS_SECTIONS.flatMap((s) => s.items.map((i) => [i.resource, i])),
);

export const SECTION_BY_RESOURCE: Record<string, AccessSection> = Object.fromEntries(
  ACCESS_SECTIONS.flatMap((s) => s.items.map((i) => [i.resource, s])),
);

export const ALL_RESOURCE_KEYS: string[] = ACCESS_SECTIONS.flatMap((s) =>
  s.items.map((i) => i.resource),
);

export function itemActions(item: AccessItem): PermAction[] {
  return (["view", "create", "edit", "delete"] as PermAction[]).filter(
    (a) => (item.can[a]?.length ?? 0) > 0,
  );
}

/**
 * منوی کارمند ← مجوزی که برای دیدن آن لازم است.
 * اگر href اینجا نباشد، همیشه نشان داده می‌شود.
 */
export const MENU_ACCESS: Record<string, { resource: string; action: PermAction }> = {
  "/user/dashboard": { resource: "dashboard", action: "view" },
  "/user/cases": { resource: "cases", action: "view" },
  "/user/processes": { resource: "tasks", action: "view" },
  "/user/archive": { resource: "task_archive", action: "view" },
  "/user/tasks": { resource: "tasks", action: "create" },
  "/user/taskroutine": { resource: "internal_tasks", action: "view" },
  "/user/Ticketsent": { resource: "internal_tasks", action: "view" },
  "/user/Ticketreceipt": { resource: "internal_tasks", action: "view" },
  "/user/Ticketarchive": { resource: "internal_task_archive", action: "view" },
  "/user/minutes": { resource: "minutes", action: "view" },
  "/user/contracts": { resource: "hr", action: "view" },
  "/user/customer": { resource: "customers", action: "view" },
  "/user/warehouse": { resource: "warehouses", action: "view" },
  "/user/purchasing": { resource: "purchasing", action: "view" },
  "/user/qualityControl": { resource: "quality_control", action: "view" },
  "/user/customer-orders": { resource: "customer_portal", action: "view" },
  "/user/calendar": { resource: "appraisal", action: "view" },
};
