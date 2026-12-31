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
  Lock,
  FileText,
  BrainCircuit,
} from "lucide-react";
import { FileSignature } from "lucide-react";
import { LucideIcon } from "lucide-react";

export interface MenuSubItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface MenuItem {
  icon: LucideIcon;
  label: string;
  href: string;
  /** اگر باشد، آیتم لینک مستقیم نیست و با کلیک یک دراپ‌داون انتخاب باز می‌شود. */
  children?: MenuSubItem[];
}

export const adminMenuItems: MenuItem[] = [
  { icon: Home, label: "داشبورد", href: "/admin/dashboard" },
  { icon: CalendarCheck2, label: "تقویم", href: "/admin/calendar" },
  { icon: Building2, label: "دپارتمان‌ها", href: "/admin/departments" },
  { icon: Users, label: "کارمندان", href: "/admin/users" },
  { icon: UserRound, label: "مشتری", href: "/admin/customer" },
  { icon: FolderKanban, label: "پرونده‌ها", href: "/admin/cases" },
  {
    icon: ListTodo,
    label: "وظایف",
    href: "/admin/tasks",
    children: [
      { icon: ListTodo, label: "وظایف", href: "/admin/tasks" },
      { icon: Archive, label: "بایگانی وظایف", href: "/admin/archive" },
      { icon: ClipboardList, label: "وظایف تکرارشونده", href: "/admin/taskroutine" },
    ],
  },
  { icon: ClipboardList, label: "فرایند سفارش‌ها", href: "/admin/order-workflow/" },
  { icon: KeyRound, label: "پرتال مشتری", href: "/admin/customer-portal/" },
  {
    icon: MessageSquareText,
    label: "درخواست‌های داخلی",
    href: "/admin/staffConversation",
    children: [
      {
        icon: MessageSquareText,
        label: "درخواست‌های داخلی",
        href: "/admin/staffConversation",
      },
      {
        icon: Archive,
        label: "بایگانی درخواست‌های داخلی",
        href: "/admin/Ticketarchive",
      },
    ],
  },
  { icon: Boxes, label: "انبار", href: "/admin/warehouse" },
  { icon: ShoppingCart, label: "فرآیند خرید", href: "/admin/purchasing" },
  { icon: ShieldCheck, label: "کنترل کیفی", href: "/admin/qualityControl" },
  { icon: FileText, label: "صورت جلسه", href: "/admin/minutes/" },
  { icon: FileSignature, label: "قراردادها", href: "/admin/contracts" },
  { icon: Users, label: "منابع انسانی", href: "/admin/human-resources" },
  { icon: Lock, label: "دسترسی‌ها", href: "/admin/roles" },
  { icon: BarChart3, label: "آمار و عملکرد", href: "/admin/performance" },
  { icon: BrainCircuit, label: "تحلیل هوش مصنوعی", href: "/admin/ai-analysis" },
];

export const userMenuItems: MenuItem[] = [
  { icon: Home, label: "داشبورد", href: "/user/dashboard" },
  { icon: CalendarCheck2, label: "تقویم", href: "/user/calendar" },
  { icon: UserRound, label: "مشتری", href: "/user/customer" },
  { icon: FolderKanban, label: "پرونده‌ها", href: "/user/cases" },
  {
    icon: ListTodo,
    label: "وظایف",
    href: "/user/processes",
    children: [
      { icon: ListTodo, label: "وظایف", href: "/user/processes" },
      { icon: ClipboardList, label: "ایجاد وظایف", href: "/user/tasks" },
      { icon: Archive, label: "بایگانی وظایف", href: "/user/archive" },
      { icon: ClipboardList, label: "وظایف تکرارشونده", href: "/user/taskroutine" },
    ],
  },
  { icon: ClipboardList, label: "فرایند سفارش‌ها", href: "/user/order-workflow/" },
  { icon: KeyRound, label: "پرتال مشتری", href: "/user/customer-orders/" },
  {
    icon: MessageSquareText,
    label: "درخواست‌های داخلی",
    href: "/user/Ticketreceipt",
    children: [
      { icon: Ticket, label: "درخواست داخلی (دریافتی)", href: "/user/Ticketreceipt" },
      { icon: Ticket, label: "درخواست داخلی (ارسالی)", href: "/user/Ticketsent" },
      { icon: Archive, label: "بایگانی درخواست‌های داخلی", href: "/user/Ticketarchive" },
    ],
  },
  { icon: Boxes, label: "انبار", href: "/user/warehouse" },
  { icon: ShoppingCart, label: "فرآیند خرید", href: "/user/purchasing" },
  { icon: ShieldCheck, label: "کنترل کیفی", href: "/user/qualityControl" },
  { icon: FileText, label: "صورت جلسه", href: "/user/minutes/" },
  { icon: FileSignature, label: "قراردادها", href: "/user/contracts" },
];
