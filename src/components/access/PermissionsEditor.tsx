"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Eye, Loader2, RotateCcw, Save, Search, ShieldCheck, ShieldOff } from "lucide-react";
import { accessApi } from "@/lib/api/access";
import type { PermissionGroup } from "@/lib/api/access";
import { permissionSections } from "@/config/permissionSections";
import { CARD } from "@/components/ui/ds";

type Res = PermissionGroup["resources"][number] & { hint?: string };
type Group = { group: string; resources: Res[] };

const COLS = [
  { action: "view", label: "مشاهده" },
  { action: "create", label: "ایجاد" },
  { action: "update", label: "ویرایش" },
  { action: "delete", label: "حذف" },
];

function regroup(groups: PermissionGroup[]): Group[] {
  const byRes = new Map<string, Res>();
  groups.forEach((g) => g.resources.forEach((r) => byRes.set(r.resource, r)));
  const used = new Set<string>();
  const out: Group[] = [];
  for (const sec of permissionSections) {
    const resources: Res[] = [];
    for (const row of sec.rows) {
      const r = byRes.get(row.resource);
      if (!r) continue;
      used.add(row.resource);
      resources.push({ ...r, label: row.label, hint: row.hint });
    }
    if (resources.length) out.push({ group: sec.title, resources });
  }
  const rest = [...byRes.values()].filter((r) => !used.has(r.resource));
  if (rest.length) out.push({ group: "سایر", resources: rest });
  return out;
}

const QUICK = [
  { mode: "none" as const, label: "بدون دسترسی", icon: ShieldOff, cls: "bg-rose-500/10 text-rose-600" },
  { mode: "view" as const, label: "فقط مشاهده", icon: Eye, cls: "bg-sky-500/10 text-sky-600" },
  { mode: "full" as const, label: "دسترسی کامل", icon: ShieldCheck, cls: "bg-emerald-500/10 text-emerald-600" },
];

const codeOf = (r: Res, a: string) => r.actions.find((x) => x.action === a)?.code;
const allCodes = (r: Res) => r.actions.map((a) => a.code);

function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      className={`relative h-5 w-9 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
        on ? "bg-indigo-600" : "bg-slate-300 dark:bg-slate-600"
      }`}
    >
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${on ? "right-0.5" : "right-[18px]"}`} />
    </button>
  );
}

const errText = (e: unknown) => {
  const d = (e as { response?: { data?: unknown } })?.response?.data;
  if (typeof d === "string") return d;
  if (d && typeof d === "object") {
    const o = d as Record<string, unknown>;
    const v = o.detail ?? o.permissions ?? Object.values(o)[0];
    return Array.isArray(v) ? v.join("، ") : String(v);
  }
  return "ذخیره‌سازی ناموفق بود.";
};

interface Props {
  employeeId: number;
  employeeName: string;
  onDirtyChange?: (dirty: boolean) => void;
  onSaved?: (codes: string[]) => void;
}

export default function PermissionsEditor({ employeeId, employeeName, onDirtyChange, onSaved }: Props) {
  const [catalog, setCatalog] = useState<Group[]>([]);
  const [original, setOriginal] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    setSaved(false);
    setQ("");
    setActive(null);
    Promise.all([accessApi.catalog(), accessApi.employeeCodes(employeeId)])
      .then(([c, codes]) => {
        if (!alive) return;
        setCatalog(regroup(c.groups ?? []));
        setOriginal(new Set(codes));
        setSelected(new Set(codes));
      })
      .catch(() => alive && setError("بارگذاری سطح دسترسی ناموفق بود."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [employeeId]);

  const dirty = useMemo(
    () => original.size !== selected.size || [...selected].some((c) => !original.has(c)),
    [original, selected],
  );
  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  const mutate = useCallback((fn: (s: Set<string>) => void) => {
    setSaved(false);
    setSelected((prev) => {
      const next = new Set(prev);
      fn(next);
      return next;
    });
  }, []);

  const toggle = (r: Res, action: string) => {
    const code = codeOf(r, action);
    if (!code) return;
    const view = codeOf(r, "view");
    mutate((s) => {
      if (s.has(code)) {
        s.delete(code);
        if (action === "view") allCodes(r).forEach((c) => s.delete(c));
      } else {
        s.add(code);
        if (view) s.add(view);
      }
    });
  };

  /** وضعیت سطر: none | view | full | custom */
  const setRow = (r: Res, mode: "none" | "view" | "full") =>
    mutate((s) => {
      allCodes(r).forEach((c) => s.delete(c));
      if (mode === "full") allCodes(r).forEach((c) => s.add(c));
      if (mode === "view") {
        const v = codeOf(r, "view");
        if (v) s.add(v);
      }
    });

  const setGroup = (g: Group, mode: "none" | "view" | "full") => g.resources.forEach((r) => setRow(r, mode));

  const countOf = (g: Group) => {
    let on = 0;
    let total = 0;
    g.resources.forEach((r) =>
      allCodes(r).forEach((c) => {
        total++;
        if (selected.has(c)) on++;
      }),
    );
    return { on, total };
  };

  const filtered = useMemo(() => {
    const t = q.trim();
    if (!t) return catalog;
    return catalog
      .map((g) => ({
        ...g,
        resources: g.resources.filter((r) => r.label.includes(t) || g.group.includes(t) || (r.hint ?? "").includes(t)),
      }))
      .filter((g) => g.resources.length);
  }, [catalog, q]);

  const shown = active && !q.trim() ? filtered.filter((g) => g.group === active) : filtered;
  const totalOn = selected.size;

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const codes = [...selected];
      await accessApi.setEmployeeCodes(employeeId, codes);
      setOriginal(new Set(codes));
      setSaved(true);
      onSaved?.(codes);
    } catch (e) {
      setError(errText(e));
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setSelected(new Set(original));
    setSaved(false);
    setError(null);
  };

  if (loading)
    return (
      <div className={`${CARD} flex min-h-[320px] items-center justify-center`}>
        <Loader2 className="animate-spin text-indigo-500" />
      </div>
    );

  const pill = (on: boolean) =>
    `rounded-full px-3 py-1 text-[11.5px] font-bold transition-colors ${
      on
        ? "bg-indigo-600 text-white"
        : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-white/[0.06] dark:text-gray-300 dark:hover:bg-white/10"
    }`;

  return (
    <div className={`${CARD} flex min-h-0 flex-col overflow-hidden`}>
      {/* هدر */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 p-4 dark:border-white/[0.06]">
        <div className="min-w-0">
          <h2 className="truncate text-[14px] font-extrabold text-gray-900 dark:text-white">{employeeName}</h2>
          <p className="text-[11px] font-semibold text-gray-400">{totalOn} دسترسی فعال</p>
        </div>
        <div className="flex items-center gap-2">
          {dirty && <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-600">ذخیره نشده</span>}
          {saved && !dirty && (
            <span className="flex items-center gap-1 text-[11.5px] font-bold text-emerald-600">
              <CheckCircle2 size={14} /> ذخیره شد
            </span>
          )}
          <button
            type="button"
            onClick={reset}
            disabled={!dirty || saving}
            className="flex h-9 items-center gap-1.5 rounded-full bg-gray-100 px-3 text-[12px] font-bold text-gray-600 disabled:opacity-40 dark:bg-white/[0.06] dark:text-gray-300"
          >
            <RotateCcw size={13} /> بازگردانی
          </button>
          <button
            type="button"
            onClick={save}
            disabled={!dirty || saving}
            className="flex h-9 items-center gap-1.5 rounded-full bg-indigo-600 px-4 text-[12px] font-bold text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} ذخیره
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-4 mt-3 flex items-start gap-2 rounded-2xl bg-rose-50 px-3 py-2 text-[11.5px] font-bold text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          <span className="break-words">{error}</span>
        </div>
      )}

      {/* جستجو + بخش‌ها */}
      <div className="space-y-2 border-b border-gray-100 p-3 dark:border-white/[0.06]">
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجوی بخش یا منبع..."
            className="h-9 w-full rounded-full border border-gray-100 bg-gray-50 pr-9 pl-3 text-[12px] font-semibold outline-none focus:border-indigo-400 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-white"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button type="button" className={pill(!active)} onClick={() => setActive(null)}>
            همه
          </button>
          {catalog.map((g) => {
            const { on } = countOf(g);
            return (
              <button key={g.group} type="button" className={`${pill(active === g.group)} whitespace-nowrap`} onClick={() => setActive(g.group)}>
                {g.group.replace(/\s*\(.*\)/, "")}
                {on > 0 && <span className="mr-1 opacity-70">· {on}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* ماتریس */}
      <p className="px-4 pt-3 text-[10.5px] font-semibold text-gray-400">
        با فعال کردن هر دسترسی، «مشاهده» همان منبع هم خودکار فعال می‌شود. غیرفعال کردن «مشاهده» همه‌ی دسترسی‌های آن منبع را برمی‌دارد.
      </p>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
        {shown.length === 0 && <p className="py-10 text-center text-[12.5px] text-gray-400">موردی یافت نشد</p>}
        {shown.map((g) => {
          const { on, total } = countOf(g);
          return (
            <section key={g.group} className="overflow-hidden rounded-2xl border border-gray-100 dark:border-white/[0.06]">
              <header className="flex flex-wrap items-center justify-between gap-2 bg-gray-50 px-3 py-2 dark:bg-white/[0.03]">
                <div className="flex items-center gap-2">
                  <h3 className="text-[12.5px] font-extrabold text-gray-800 dark:text-white">{g.group}</h3>
                  <span className="text-[10.5px] font-bold text-gray-400">
                    {on}/{total}
                  </span>
                </div>
                <div className="flex gap-1">
                  {QUICK.map((q) => (
                    <button
                      key={q.mode}
                      type="button"
                      onClick={() => setGroup(g, q.mode)}
                      className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${q.cls}`}
                    >
                      <q.icon size={11} /> {q.label}
                    </button>
                  ))}
                </div>
              </header>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px] text-[12.5px]">
                  <thead className="sticky top-0 z-10 bg-white dark:bg-[#111827]">
                    <tr className="text-[10.5px] font-bold text-gray-400">
                      <th className="p-2 text-right font-bold">منبع</th>
                      {COLS.map((c) => (
                        <th key={c.action} className="w-16 p-2 text-center font-bold">
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {g.resources.map((r) => (
                      <tr key={r.resource} className="border-t border-gray-100 hover:bg-indigo-50/40 dark:border-white/[0.05] dark:hover:bg-white/[0.02]">
                        <td className="p-2">
                          <div className="font-bold text-gray-800 dark:text-gray-100">{r.label}</div>
                          {r.hint && <div className="text-[10.5px] font-semibold text-gray-400">{r.hint}</div>}
                        </td>
                        {COLS.map((c) => {
                          const code = codeOf(r, c.action);
                          return (
                            <td key={c.action} className="p-2 text-center">
                              {code ? (
                                <Switch on={selected.has(code)} onChange={() => toggle(r, c.action)} label={`${r.label} - ${c.label}`} />
                              ) : (
                                <span className="text-gray-300 dark:text-gray-600">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
