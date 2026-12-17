"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Check, Loader2, Save, Search, Users, X } from "lucide-react";
import { useCurrentEmployee } from "@/hooks/usecurrentemployee";
import { accountsApi } from "@/lib/api/accounts";
import { rolesApi } from "@/lib/api/roles";
import { apiMessage } from "@/lib/apiMessage";
import { toast } from "@/components/notifications/toast";
import { memberIds, roleEmployees, type RoleEmployee } from "./roleEmployees";

const norm = (v: string) => v.replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[\s‌]+/g, "").toLowerCase();
const fa = (n: number) => n.toLocaleString("fa-IR");
const filters = ["همه", "انتخاب‌شده", "انتخاب‌نشده"] as const;

export default function RoleUsersPanel({ roleId, onSaved }: {
  roleId: number;
  onSaved?: (count: number) => void;
}) {
  const { employeeId } = useCurrentEmployee();
  const [people, setPeople] = useState<RoleEmployee[]>([]);
  const [selected, setSelected] = useState(new Set<number>());
  const [initial, setInitial] = useState(new Set<number>());
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<typeof filters[number]>("همه");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [directoryFailed, setDirectoryFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([
      accountsApi.employees.all(),
      accountsApi.users.all().catch(() => null),
      rolesApi.users(roleId),
    ]).then(([employees, users, members]) => {
      if (!active) return;
      const ids = memberIds(members);
      const list = roleEmployees(employees, users ?? [], members);
      list.sort((a, b) => Number(ids.has(b.userId ?? 0)) - Number(ids.has(a.userId ?? 0)) || a.name.localeCompare(b.name, "fa"));
      setDirectoryFailed(!users);
      setPeople(list);
      setInitial(ids);
      setSelected(ids);
    }).catch((err) => {
      if (active) setError(apiMessage(err, "دریافت کارمندان و اعضای نقش انجام نشد"));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [roleId, attempt]);

  const q = norm(query);
  const rows = useMemo(() => people.filter(({ name, username, userId }) => {
    if (q && !norm(name).includes(q) && !norm(username).includes(q)) return false;
    return filter === "همه" || (userId !== null && selected.has(userId) === (filter === "انتخاب‌شده"));
  }), [people, q, selected, filter]);

  const available = people.filter(p => p.userId !== null);
  const count = available.filter(p => selected.has(p.userId!)).length;
  const hidden = selected.size - count;
  const added = [...selected].filter(id => !initial.has(id)).length;
  const removed = initial.size - selected.size + added;
  const dirty = added + removed > 0;

  function toggle(id: number) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function save() {
    if (!dirty || saving) return;
    setSaving(true);
    try {
      // Include existing memberships not linked to visible employees in the replacement PUT.
      const ids = memberIds(await rolesApi.setUsers(roleId, [...selected]));
      setInitial(ids);
      onSaved?.(ids.size);
      if (ids.size !== selected.size || [...ids].some(id => !selected.has(id))) {
        toast.error("همهٔ تغییرات در سرور ثبت نشد. انتخاب‌ها را بررسی کنید.");
        return;
      }
      toast.success("اعضای نقش ذخیره شدند");
    } catch (err) {
      toast.error(apiMessage(err, "ذخیرهٔ اعضای نقش انجام نشد"));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return (
    <div role="status" className="flex items-center justify-center gap-2 py-16 text-xs text-gray-500">
      <Loader2 size={18} className="animate-spin text-indigo-500" /> در حال دریافت کارمندان…
    </div>
  );

  const retry = <button type="button" disabled={dirty || saving} onClick={() => setAttempt(n => n + 1)} className="font-bold underline disabled:opacity-40">تلاش مجدد</button>;
  if (error) return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-3xl bg-red-500/5 py-12 text-xs text-red-500">
      <AlertCircle size={22} />{error}{retry}
    </div>
  );

  return (
    <section aria-label="انتخاب کارمندان نقش" className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 text-xs text-slate-700 sm:p-5 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Users size={21} className="text-indigo-500" />
          <div>
            <h2 className="text-sm font-bold">انتخاب کارمندان</h2>
            <p className="mt-1 text-[11px] leading-5 text-slate-500 dark:text-slate-400">مدیران کل دسترسی کامل دارند و در فهرست نیستند.</p>
          </div>
        </div>
        <span aria-live="polite" className="rounded-full bg-indigo-500/10 px-3 py-2 font-bold text-indigo-700 dark:text-indigo-300">{fa(count)} از {fa(available.length)} نفر انتخاب شده‌اند</span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 grow basis-60">
          <Search size={16} className="absolute right-3 top-3 text-slate-400" />
          <input value={query} onChange={e => setQuery(e.target.value)} aria-label="جست‌وجوی کارمند" placeholder="نام یا نام کاربری را جست‌وجو کنید" className="h-10 w-full rounded-xl bg-slate-100 px-9 outline-none focus:ring-2 focus:ring-indigo-400 dark:bg-white/5" />
          {query && <button type="button" aria-label="پاک کردن جست‌وجو" onClick={() => setQuery("")} className="absolute left-2 top-2 p-1"><X size={16} /></button>}
        </div>
        <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5">
          {filters.map(label => (
            <button type="button" key={label} aria-pressed={filter === label} onClick={() => setFilter(label)} className={`rounded-lg px-2 py-2 text-[11px] font-bold sm:px-3 ${filter === label ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-700 dark:text-indigo-300" : "hover:text-indigo-500"}`}>{label}</button>
          ))}
        </div>
      </div>
      {directoryFailed && <p role="alert" className="rounded-xl bg-amber-500/10 p-3 leading-6">فهرست حساب‌ها دریافت نشد. فقط کارمندان با شناسهٔ حساب مشخص قابل انتخاب‌اند. {retry}</p>}
      {hidden > 0 && <p className="leading-5">{fa(hidden)} عضو فعلی خارج از این فهرست هستند و عضویتشان حفظ می‌شود.</p>}
      {rows.length ? (
        <div className="grid max-h-[55vh] grid-cols-1 gap-2 overflow-y-auto p-1 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map(({ employeeId: id, userId, name, username }) => {
            const on = userId !== null && selected.has(userId);
            return (
              <button key={id} type="button" role="checkbox" aria-checked={on} disabled={saving || userId === null}
                onClick={() => userId !== null && toggle(userId)}
                className={`flex min-w-0 items-center gap-3 rounded-2xl border p-3 text-right transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed ${on ? "border-indigo-400 bg-indigo-500/10" : "border-slate-200 enabled:hover:border-indigo-300 dark:border-white/10"}`}>
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${on ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-white/10"}`}>{name.charAt(0)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold" title={name}>{name}{employeeId === id && <span className="mr-2 text-indigo-500">(شما)</span>}</span>
                  <bdi dir="ltr" className="mt-1 block truncate text-right text-[11px] text-slate-500 dark:text-slate-400">{username}</bdi>
                  {userId === null && <span className="text-[11px] text-amber-700 dark:text-amber-300">حساب کاربری مشخص نیست</span>}
                </span>
                {userId !== null && <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${on ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 dark:border-white/20"}`}>{on && <Check size={13} strokeWidth={3} />}</span>}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 py-10 text-center dark:border-white/10">
          {!people.length ? "کارمندی برای نمایش وجود ندارد" : q ? "کارمندی با این مشخصات پیدا نشد" : filter === "انتخاب‌شده" ? "هنوز کارمندی انتخاب نشده است" : "کارمند انتخاب‌نشده‌ای باقی نمانده است"}
          {(q || filter !== "همه") && <button type="button" onClick={() => { setQuery(""); setFilter("همه"); }} className="mx-auto mt-3 block font-bold text-indigo-500">نمایش همه</button>}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-white/10">
        <span aria-live="polite">{dirty ? `${fa(added)} نفر اضافه و ${fa(removed)} نفر حذف می‌شوند` : "تغییر ذخیره‌نشده‌ای ندارید"}</span>
        <div className="flex items-center gap-3">
          {dirty && <button type="button" disabled={saving} onClick={() => setSelected(initial)}>لغو تغییرات</button>}
          <button type="button" onClick={save} disabled={!dirty || saving} className="flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 font-bold text-white hover:bg-indigo-700 disabled:opacity-40">
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} ذخیرهٔ اعضا
          </button>
        </div>
      </div>
    </section>
  );
}
