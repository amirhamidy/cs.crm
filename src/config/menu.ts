import {
  Home,
  FolderKanban,
  ListTodo,
  Archive,
  ClipboardList,
  MessageSquareText,
  UserRound,
  Building2,
  Users,
  CalendarCheck2,
  Ticket,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface MenuItem {
  icon: LucideIcon;
  label: string;
  href: string;
}

export const adminMenuItems: MenuItem[] = [
  { icon: Home, label: "داشبورد", href: "/admin/dashboard" },
  { icon: FolderKanban, label: "پرونده‌ها", href: "/admin/cases" },
  { icon: ListTodo, label: "وظایف", href: "/admin/tasks" },
  { icon: Archive, label: "بایگانی وظایف", href: "/admin/archive" },
  { icon: ClipboardList, label: "وظایف تکرارشونده", href: "/admin/taskroutine" },
  { icon: MessageSquareText, label: "تیکت به کاربران", href: "/admin/staffConversation" },
  { icon: Archive, label: "بایگانی تیکت‌ها", href: "/admin/Ticketarchive" },
  { icon: UserRound, label: "مشتری", href: "/admin/customer" },
  { icon: Building2, label: "دپارتمان‌ها", href: "/admin/departments" },
  { icon: Users, label: "کاربران", href: "/admin/users" },
  { icon: CalendarCheck2, label: "تقویم", href: "/admin/calendar" },
];

export const userMenuItems: MenuItem[] = [
  { icon: Home, label: "داشبورد", href: "/user/dashboard" },
  { icon: FolderKanban, label: "پرونده‌ها", href: "/user/cases" },
  { icon: ListTodo, label: "وظایف", href: "/user/processes" },
  { icon: Archive, label: "بایگانی وظایف", href: "/user/archive" },
  { icon: ClipboardList, label: "وظایف تکرارشونده", href: "/user/taskroutine" },
  { icon: Ticket, label: "تیکت‌های ارسالی", href: "/user/Ticketsent" },
  { icon: Ticket, label: "تیکت‌های دریافتی", href: "/user/Ticketreceipt" },
  { icon: Archive, label: "بایگانی تیکت‌ها", href: "/user/Ticketarchive" },
  { icon: UserRound, label: "مشتری", href: "/user/customer" },
  { icon: CalendarCheck2, label: "تقویم", href: "/user/calendar" },
];
