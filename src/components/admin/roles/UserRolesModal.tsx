"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Check, Loader2, Lock, Save } from "lucide-react";
import { ModalShell } from "@/components/ui/ModalShell";
import { rolesApi } from "@/lib/api/roles";
import { apiMessage } from "@/lib/apiMessage";
import { toast } from "@/components/notifications/toast";
import { visibleSectionTitles } from "@/lib/permissionModel";
import type { Role } from "@/types/roles";
import type { ApiEmployee } from "@/types/users";

/** انتخاب نقش‌های یک کاربر (از کارت کاربر). */
export default function UserRolesModal({
  employee,
  onClose,
}: {
  employee: ApiEmployee;
  onClose: () => void;
}) {
  const userId = employee.user ?? employee.user_id;
  const [roles, setRoles] = useState<Role[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [initial, setInitial] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      setError("شناسه‌ی حساب این کارمند پیدا نشد.");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const [all, mine] = await Promise.all([rolesApi.list(), rolesApi.userRoles(userId)]);
        if (cancelled) return;
        const ids = new Set(mine.map((r) => r.id));
        setRoles(all);
        setSelected(ids);
        setInitial(ids);
      } catch (err) {
        if (!cancelled) setError(apiMessage(err, "دریافت نقش‌ها انجام نشد"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const dirty = useMemo(
    () => selected.size !== initial.size || [...selected].some((id) => !initial.has(id)),
    [selected, initial],
  );

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const save = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      await rolesApi.setUserRoles(userId, [...selected]);
      toast.success("نقش‌های کاربر ذخیره شد");
      onClose();
    } catch (err) {
      toast.error(apiMessage(err, "ذخیره‌ی نقش‌ها انجام نشد"));
    } finally {
      if (alive.current) setSaving(false);
    }
  };

  return (
    <ModalShell
      open
      onClose={onClose}
      busy={saving}
      maxWidth="max-w-xl"
      title="نقش‌های دسترسی"
      subtitle={employee.full_name || employee.username}
      icon={<Lock size={18} />}
    >
      {loading ? (
        <div className="flex flex-col items-center gap-3 py-10">
          <Loader2 size={22} className="animate-spin text-indigo-500" />
          <p className="text-[12.5px] text-gray-500 dark:text-gray-400">در حال دریافت نقش‌ها...</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center gap-2 py-10">
          <AlertCircle size={22} className="text-red-500" />
          <p className="text-[12.5px] font-semibold text-red-500">{error}</p>
        </div>
      ) : roles.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10">
          <Lock size={24} className="text-gray-300 dark:text-gray-700" />
          <p className="text-[12.5px] text-gray-500 dark:text-gray-400">هنوز نقشی ساخته نشده است.</p>
          <a href="/admin/roles/edit/" className="text-[12px] font-bold text-indigo-500 hover:underline">
            ساخت نقش جدید
          </a>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-[11.5px] leading-5 text-gray-500 dark:text-gray-400">
            اگر چند نقش انتخاب شود مجوزها جمع می‌شوند. تا وقتی هیچ نقشی داده نشده، کاربر مثل قبل کار می‌کند
            (مگر حالت سخت‌گیرانه‌ی سرور فعال باشد).
          </p>

          <div className="flex max-h-[46vh] flex-col gap-2 overflow-y-auto pl-1">
            {roles.map((role) => {
              const on = selected.has(role.id);
              const titles = visibleSectionTitles(role.permissions);
              return (
                <button
                  key={role.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggle(role.id)}
                  className={`flex items-start gap-3 rounded-2xl border p-3 text-right transition-colors ${
                    on
                      ? "border-indigo-500/40 bg-indigo-500/[0.07]"
                      : "border-gray-200/70 hover:bg-slate-50 dark:border-white/[0.08] dark:hover:bg-white/[0.03]"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      on ? "border-transparent bg-indigo-600 text-white" : "border-gray-300 dark:border-white/20"
                    }`}
                  >
                    {on && <Check size={12} strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-extrabold text-gray-900 dark:text-white">{role.name}</span>
                    {role.description && (
                      <span className="mt-0.5 block text-[11.5px] leading-5 text-gray-500 dark:text-gray-400">
                        {role.description}
                      </span>
                    )}
                    <span className="mt-1.5 block text-[11px] text-gray-400 dark:text-gray-500">
                      {titles.length === 0
                        ? "بدون هیچ دسترسی"
                        : `دسترسی به: ${titles.slice(0, 4).join("، ")}${titles.length > 4 ? ` و ${(titles.length - 4).toLocaleString("fa-IR")} بخش دیگر` : ""}`}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="h-10 rounded-2xl bg-slate-900/5 px-4 text-[12.5px] font-bold text-gray-600 transition-colors hover:bg-slate-900/10 disabled:opacity-50 dark:bg-white/5 dark:text-gray-300"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={save}
              disabled={!dirty || saving}
              className="flex h-10 items-center gap-2 rounded-2xl bg-indigo-600 px-4 text-[12.5px] font-bold text-white transition-colors hover:bg-indigo-700 disabled:opacity-40"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              ذخیره‌ی نقش‌ها
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
}
