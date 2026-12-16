"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Check, Loader2, Save, Search, UserRound } from "lucide-react";
import { accountsApi } from "@/lib/api/accounts";
import { rolesApi } from "@/lib/api/roles";
import { apiMessage } from "@/lib/apiMessage";
import { toast } from "@/components/notifications/toast";
import type { ApiEmployee } from "@/types/users";
import { CARD } from "./roleUi";

interface Person {
  userId: number;
  name: string;
  username: string;
}

const norm = (v: string) => v.replace(/ي/g, "ی").replace(/ك/g, "ک").toLowerCase().trim();

const sameSet = (a: Set<number>, b: Set<number>) => a.size === b.size && [...a].every((x) => b.has(x));

export default function RoleUsersPanel({
  roleId,
  onSaved,
}: {
  roleId: number;
  onSaved?: (count: number) => void;
}) {
  const [people, setPeople] = useState<Person[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [initial, setInitial] = useState<Set<number>>(new Set());
  const [order, setOrder] = useState<number[]>([]);
  const [query, setQuery] = useState("");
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

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [employees, roleUsers] = await Promise.all([
        accountsApi.employees.all() as Promise<ApiEmployee[]>,
        rolesApi.users(roleId),
      ]);
      if (!alive.current) return;

      const list: Person[] = [];
      for (const e of employees) {
        const userId = e.user ?? e.user_id;
        if (!userId || e.type === 1) continue; // ادمین از نقش‌ها اثر نمی‌گیرد
        list.push({ userId, name: e.full_name || e.username, username: e.username });
      }
      const ids = new Set(roleUsers.map((u) => u.id));
      setPeople(list);
      setSelected(ids);
      setInitial(ids);
      setOrder(list.map((p) => p.userId).sort((a, b) => Number(ids.has(b)) - Number(ids.has(a))));
    } catch (err) {
      if (alive.current) setError(apiMessage(err, "دریافت کاربران نقش انجام نشد"));
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [roleId]);

  useEffect(() => {
    void load();
  }, [load]);

  const byId = useMemo(() => new Map(people.map((p) => [p.userId, p])), [people]);
  const q = norm(query);
  const rows = useMemo(
    () =>
      order
        .map((id) => byId.get(id))
        .filter((p): p is Person => !!p && (!q || norm(p.name).includes(q) || norm(p.username).includes(q))),
    [order, byId, q],
  );

  const dirty = !sameSet(selected, initial);

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const save = async () => {
    setSaving(true);
    try {
      const users = await rolesApi.setUsers(roleId, [...selected]);
      const ids = new Set(users.map((u) => u.id));
      setSelected(ids);
      setInitial(ids);
      onSaved?.(ids.size);
      toast.success("کاربران نقش ذخیره شد");
    } catch (err) {
      toast.error(apiMessage(err, "ذخیره‌ی کاربران نقش انجام نشد"));
    } finally {
      if (alive.current) setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-3 py-16">
        <Loader2 size={22} className="animate-spin text-indigo-500" />
        <p className="text-[12.5px] text-gray-500 dark:text-gray-400">در حال دریافت کارمندان...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-3xl border border-red-500/15 bg-red-500/[0.04] py-12">
        <AlertCircle size={22} className="text-red-500" />
        <p className="text-[12.5px] font-semibold text-red-500">{error}</p>
        <button type="button" onClick={() => void load()} className="text-[12px] font-bold text-indigo-500 hover:underline">
          تلاش مجدد
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-72">
          <Search size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجوی نام یا نام کاربری"
            className="h-10 w-full rounded-2xl border-0 bg-slate-900/5 pl-3 pr-9 text-[12.5px] text-gray-900 outline-none placeholder:text-gray-400 focus-visible:ring-2 focus-visible:ring-indigo-400/50 dark:bg-white/5 dark:text-gray-200"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-bold text-gray-600 dark:text-gray-300">
            {selected.size.toLocaleString("fa-IR")} کاربر انتخاب شده
          </span>
          <button
            type="button"
            onClick={save}
            disabled={!dirty || saving}
            className="flex h-10 items-center gap-2 rounded-2xl bg-indigo-600 px-4 text-[12.5px] font-bold text-white transition-colors hover:bg-indigo-700 disabled:opacity-40"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            ذخیره‌ی کاربران
          </button>
        </div>
      </div>

      <p className="text-[11.5px] leading-5 text-gray-500 dark:text-gray-400">
        مجوزهای چند نقش با هم جمع می‌شوند. ادمین‌ها در این فهرست نیستند چون همیشه دسترسی کامل دارند.
      </p>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12">
          <UserRound size={26} className="text-gray-300 dark:text-gray-700" />
          <p className="text-[12.5px] text-gray-500 dark:text-gray-400">
            {people.length === 0 ? "کارمندی ثبت نشده است" : "موردی پیدا نشد"}
          </p>
        </div>
      ) : (
        <div className={`${CARD} grid grid-cols-1 gap-px bg-gray-100/60 sm:grid-cols-2 xl:grid-cols-3 dark:bg-white/[0.04]`}>
          {rows.map((p) => {
            const on = selected.has(p.userId);
            return (
              <button
                key={p.userId}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(p.userId)}
                className={`flex items-center gap-3 px-3.5 py-3 text-right transition-colors ${
                  on
                    ? "bg-indigo-500/[0.07] dark:bg-indigo-500/[0.12]"
                    : "bg-white hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-white/[0.03]"
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    on ? "border-transparent bg-indigo-600 text-white" : "border-gray-300 dark:border-white/20"
                  }`}
                >
                  {on && <Check size={12} strokeWidth={3} />}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-[12px] font-extrabold text-white">
                  {p.name.trim().charAt(0)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-bold text-gray-800 dark:text-gray-100">{p.name}</span>
                  <span className="block truncate text-[11px] text-gray-400" dir="ltr">
                    {p.username}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
