import {
  Home,
  Users,
  ClipboardList,
  Building2,
  FolderKanban,
  CalendarCheck2,
  ClipboardCheck,
  KeyRound,
  Ticket,
  Archive,
  MessageSquareText,
  UserRound,
  ListTodo,
  BarChart3,
  Boxes,
  ShoppingCart,
  ShieldCheck,
  CreativeCommonsIcon,
  Factory,
  ArrowLeftRight,
} from "lucide-react";
import { FileSignature } from "lucide-react";
import { LucideIcon } from "lucide-react";

export interface MenuItem {
  icon: LucideIcon;
  label: string;
  href: string;
}

export const adminMenuItems: MenuItem[] = [
  {
    icon: Home,
    label: "داشبورد",
    href: "/admin/dashboard",
  },
  {
    icon: FolderKanban,
    label: "پرونده‌ها",
    href: "/admin/cases",
  },
  {
    icon: ListTodo,
    label: "وظایف",
    href: "/admin/tasks",
  },
  {
    icon: ArrowLeftRight,
    label: "درخواست‌های انتقال",
    href: "/admin/transfer-requests",
  },
  {
    icon: Archive,
    label: "بایگانی وظایف",
    href: "/admin/archive",
  },
  {
    icon: ClipboardList,
    label: "وظایف تکرارشونده",
    href: "/admin/taskroutine",
  },
  {
    icon: MessageSquareText,
    label: "تیکت به کاربران",
    href: "/admin/staffConversation",
  },
  {
    icon: Archive,
    label: "بایگانی تیکت‌ها",
    href: "/admin/Ticketarchive",
  },
  {
    icon: UserRound,
    label: "مشتری",
    href: "/admin/customer",
  },
  {
    icon: Boxes,
    label: "انبار",
    href: "/admin/warehouse",
  },
  {
    icon: ShoppingCart,
    label: "فرآیند خرید و تولید",
    href: "/admin/purchasing",
  },
  {
    icon: ShieldCheck,
    label: "کنترل کیفی",
    href: "/admin/qualityControl",
  },
  {
    icon: Users,
    label: "منابع انسانی",
    href: "/admin/human-resources",
  },
  {
    icon: FileSignature,
    label: "قراردادها",
    href: "/admin/contracts",
  },
  {
    icon: Users,
    label: "صورت جلسه",
    href: "/admin/minutes/",
  },
  {
    icon: Building2,
    label: "دپارتمان‌ها",
    href: "/admin/departments",
  },
  {
    icon: Users,
    label: "کاربران",
    href: "/admin/users",
  },
  {
    icon: BarChart3,
    label: "آمار و عملکرد",
    href: "/admin/performance",
  },
  {
    icon: Factory,
    label: "تولید",
    href: "/admin/production/machines",
  },
  {
    icon: ClipboardCheck,
    label: "سفارش‌های مشتریان",
    href: "/admin/customer-orders/",
  },
  {
    icon: ClipboardList,
    label: "فرایند سفارش‌ها",
    href: "/admin/order-workflow/",
  },
  {
    icon: KeyRound,
    label: "حساب‌های پرتال مشتریان",
    href: "/admin/customer-portal/",
  },
  {
    icon: CalendarCheck2,
    label: "تقویم",
    href: "/admin/calendar",
  },
];

export const userMenuItems: MenuItem[] = [
  {
    icon: Home,
    label: "داشبورد",
    href: "/user/dashboard",
  },
  {
    icon: FolderKanban,
    label: "پرونده‌ها",
    href: "/user/cases",
  },
  {
    icon: ListTodo,
    label: "وظایف",
    href: "/user/processes",
  },
  {
    icon: Archive,
    label: "بایگانی وظایف",
    href: "/user/archive",
  },
  {
    icon: ClipboardList,
    label: "ایجاد وظایف",
    href: "/user/tasks",
  },
  {
    icon: ClipboardList,
    label: "وظایف تکرارشونده",
    href: "/user/taskroutine",
  },
  {
    icon: Ticket,
    label: "تیکت ارسال شده",
    href: "/user/Ticketsent",
  },
  {
    icon: Ticket,
    label: "تیکت دریافت شده",
    href: "/user/Ticketreceipt",
  },
  {
    icon: Archive,
    label: "بایگانی تیکت‌ها",
    href: "/user/Ticketarchive",
  },
  {
    icon: Archive,
    label: "صورت جلسه",
    href: "/user/minutes/",
  },
  {
    icon: FileSignature,
    label: "قراردادها",
    href: "/user/contracts",
  },
  {
    icon: UserRound,
    label: "مشتری",
    href: "/user/customer",
  },
  {
    icon: Boxes,
    label: "انبارداری",
    href: "/user/warehouse",
  },
  {
    icon: ShoppingCart,
    label: "فرآیند خرید و تولید",
    href: "/user/purchasing",
  },
  {
    icon: ShieldCheck,
    label: "کنترل کیفی",
    href: "/user/qualityControl",
  },
  {
    icon: ClipboardCheck,
    label: "سفارش‌های مشتریان",
    href: "/user/customer-orders/",
  },
  {
    icon: ClipboardList,
    label: "فرایند سفارش‌ها",
    href: "/user/order-workflow/",
  },
  {
    icon: CalendarCheck2,
    label: "تقویم",
    href: "/user/calendar",
  },
];
