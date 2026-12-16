"use client";

import { memo } from "react";
import { motion } from "framer-motion";
import { Copy, Lock, Pencil, Trash2, Users } from "lucide-react";
import { stateFromRole, totals, visibleSectionTitles } from "@/lib/permissionModel";
import { ACTION_LABEL, PERM_ACTIONS, type Role } from "@/types/roles";
import { ACTION_STYLE } from "./roleUi";

const GRADIENTS = [
  ["#6366f1", "#8b5cf6"],
  ["#3b82f6", "#6366f1"],
  ["#8b5cf6", "#ec4899"],
  ["#06b6d4", "#6366f1"],
  ["#f59e0b", "#ef4444"],
  ["#10b981", "#3b82f6"],
];

const dateFmt = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const fa = (n: number) => n.toLocaleString("fa-IR");

interface Props {
  role: Role;
  index: number;
  busy?: boolean;
  onOpen: () => void;
  onUsers: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

function RoleCard({ role, index, busy, onOpen, onUsers, onDuplicate, onDelete }: Props) {
  const [from, to] = GRADIENTS[Math.abs(role.id) % GRADIENTS.length];
  const state = stateFromRole(role);
  const t = totals(state);
  const titles = visibleSectionTitles(role.permissions);
  const shown = titles.slice(0, 4);
  const created = role.created_at ? new Date(role.created_at) : null;

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.04 }}
      dir="rtl"
      className="group flex flex-col gap-3.5 rounded-[1.5rem] border border-gray-200/60 bg-white/60 p-4 transition-shadow duration-200 hover:shadow-[0_0_0_1px_rgba(99,102,241,0.3),0_12px_32px_rgba(99,102,241,0.14)] dark:border-white/[0.06] dark:bg-white/[0.02]"
    >
      <button type="button" onClick={onOpen} className="flex items-start gap-3 text-right">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white"
          style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
        >
          <Lock size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[14px] font-extrabold text-gray-900 dark:text-white">{role.name}</h3>
          <p className="mt-0.5 line-clamp-2 min-h-[2.5rem] text-[11.5px] leading-5 text-gray-500 dark:text-gray-400">
            {role.description || "بدون توضیحات"}
          </p>
        </div>
      </button>

      <div className="grid grid-cols-4 gap-1.5">
        {PERM_ACTIONS.map((action) => (
          <div
            key={action}
            className="flex flex-col items-center gap-0.5 rounded-xl bg-slate-900/[0.035] py-2 dark:bg-white/[0.04]"
          >
            <span className={`text-[15px] font-extrabold ${t[action] ? ACTION_STYLE[action].text : "text-gray-300 dark:text-gray-700"}`}>
              {fa(t[action])}
            </span>
            <span className="text-[10.5px] font-medium text-gray-500 dark:text-gray-400">{ACTION_LABEL[action]}</span>
          </div>
        ))}
      </div>

      <div className="flex min-h-[1.75rem] flex-wrap items-center gap-1">
        {titles.length === 0 ? (
          <span className="text-[11.5px] text-gray-400 dark:text-gray-500">هنوز به هیچ بخشی دسترسی ندارد</span>
        ) : (
          <>
            {shown.map((title) => (
              <span
                key={title}
                className="rounded-lg bg-indigo-500/[0.08] px-2 py-0.5 text-[11px] font-bold text-indigo-600 dark:bg-indigo-500/[0.14] dark:text-indigo-300"
              >
                {title}
              </span>
            ))}
            {titles.length > shown.length && (
              <span className="text-[11px] font-bold text-gray-400">
                +{fa(titles.length - shown.length)} بخش دیگر
              </span>
            )}
          </>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-gray-100/80 pt-3 dark:border-white/[0.05]">
        <div className="min-w-0 text-[11px] text-gray-400 dark:text-gray-500">
          <p className="truncate">
            {role.created_by_name ? `ساخته‌شده توسط ${role.created_by_name}` : "سازنده نامشخص"}
          </p>
          {created && Number.isFinite(created.getTime()) && (
            <time dateTime={created.toISOString()}>{dateFmt.format(created)}</time>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onUsers}
            title="کاربران این نقش"
            className="flex h-8 items-center gap-1.5 rounded-xl bg-slate-900/5 px-2.5 text-[11.5px] font-bold text-gray-600 transition-colors hover:bg-slate-900/10 dark:bg-white/5 dark:text-gray-300 dark:hover:bg-white/10"
          >
            <Users size={13} />
            {fa(role.user_count)}
          </button>
          <IconBtn label="ویرایش نقش" onClick={onOpen} disabled={busy}>
            <Pencil size={14} />
          </IconBtn>
          <IconBtn label="ساخت کپی از این نقش" onClick={onDuplicate} disabled={busy}>
            <Copy size={14} />
          </IconBtn>
          <IconBtn label="حذف نقش" onClick={onDelete} disabled={busy} danger>
            <Trash2 size={14} />
          </IconBtn>
        </div>
      </div>
    </motion.article>
  );
}

function IconBtn({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors disabled:opacity-40 ${
        danger
          ? "text-rose-500 hover:bg-rose-500/10"
          : "text-gray-500 hover:bg-slate-900/10 dark:text-gray-400 dark:hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}

export default memo(RoleCard);
