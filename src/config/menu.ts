import {
  Award,
  Home,
  Users,
  ClipboardList,
  Building2,
  FolderKanban,
  CalendarCheck2,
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
} from "lucide-react";
import { FileSignature } from "lucide-react";
import { LucideIcon } from "lucide-react";

export interface MenuItem {
  icon: LucideIcon;
  label: string;
  href: string;
  permission?: string;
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
    icon: ShieldCheck,
    label: "دسترسی کارمندان",
    href: "/admin/access",
  },
  {
    icon: Award,
    label: "امتیاز کارکنان",
    href: "/admin/scores",
  },
  {
    icon: BarChart3,
    label: "آمار و عملکرد",
    href: "/admin/performance",
  },
  {
    icon: Factory,
    label: "تولید",
    href: "/admin/production/dashboard",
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
    icon: Award,
    label: "امتیاز من",
    href: "/user/my-score",
  },
  {
    icon: FolderKanban,
    label: "پرونده‌ها",
    href: "/user/cases",
    permission: "cases.view",
  },
  {
    icon: ListTodo,
    label: "وظایف",
    href: "/user/processes",
    permission: "tasks.view",
  },
  {
    icon: Archive,
    label: "بایگانی وظایف",
    href: "/user/archive",
    permission: "tasks.view",
  },
  {
    icon: ClipboardList,
    label: "ایجاد وظایف",
    href: "/user/tasks",
    permission: "tasks.create",
  },
  {
    icon: ClipboardList,
    label: "وظایف تکرارشونده",
    href: "/user/taskroutine",
    permission: "task_routines.view",
  },
  {
    icon: Ticket,
    label: "تیکت ارسال شده",
    href: "/user/Ticketsent",
    permission: "internal_tasks.view",
  },
  {
    icon: Ticket,
    label: "تیکت دریافت شده",
    href: "/user/Ticketreceipt",
    permission: "internal_tasks.view",
  },
  {
    icon: Archive,
    label: "صورت جلسه",
    href: "/user/minutes/",
    permission: "meetings.view",
  },
  {
    icon: UserRound,
    label: "مشتری",
    href: "/user/customer",
    permission: "customers.view",
  },
  {
    icon: Boxes,
    label: "انبارداری",
    href: "/user/warehouse",
    permission: "warehouses.view",
  },
  {
    icon: ShoppingCart,
    label: "فرآیند خرید و تولید",
    href: "/user/purchasing",
    permission: "purchase_tasks.view",
  },
  {
    icon: ShieldCheck,
    label: "کنترل کیفی",
    href: "/user/qualityControl",
    permission: "quality_control.view",
  },
  {
    icon: CalendarCheck2,
    label: "تقویم",
    href: "/user/calendar",
  },
];
