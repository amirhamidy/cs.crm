"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { X, Search, Loader2, AlertCircle, CheckCircle2, Key, Save } from "lucide-react";
import { accessApi } from "@/lib/api/access";
import type { PermissionGroup } from "@/lib/api/access";
import { permissionSections } from "@/config/permissionSections";

type Res = PermissionGroup["resources"][number] & { hint?: string };

/** بازچینی کاتالوگ بک‌اند بر اساس ترتیب و نام‌های سایدبار */
function regroup(groups: PermissionGroup[]): PermissionGroup[] {
  const byRes = new Map<string, Res>();
  groups.forEach((g) => g.resources.forEach((r) => byRes.set(r.resource, r)));
  const used = new Set<string>();
  const out: PermissionGroup[] = [];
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

interface Props {
  isOpen: boolean;
  employeeId: number;
  employeeName: string;
  onClose: () => void;
  onSaved?: (codes: string[]) => void;
}

const COLS = [
  { action: "view", label: "مشاهده" },
  { action: "create", label: "ایجاد" },
  { action: "update", label: "ویرایش" },
  { action: "delete", label: "حذف" },
];

function Switch({ on, disabled, onChange }: { on: boolean; disabled?: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={onChange}
      className={`relative h-5 w-9 rounded-full transition-colors ${
        on ? "bg-indigo-600" : "bg-slate-300 dark:bg-slate-600"
      } ${disabled ? "cursor-not-allowed opacity-30" : ""}`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
          on ? "right-0.5" : "right-[18px]"
        }`}
      />
    </button>
  );
}

export default function EmployeePermissionsModal({ isOpen, employeeId, employeeName, onClose, onSaved }: Props) {
  const [mounted, setMounted] = useState(false);
  const [catalog, setCatalog] = useState<PermissionGroup[]>([]);
  const [original, setOriginal] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!isOpen) return;
    let alive = true;
    setLoading(true);
    setError(null);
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
  }, [isOpen, employeeId]);

  const codeOf = (res: { actions: { action: string; code: string }[] }, action: string) =>
    res.actions.find((a) => a.action === action)?.code;

  const dirty = useMemo(
    () => original.size !== selected.size || [...selected].some((c) => !original.has(c)),
    [original, selected],
  );

  const toggle = useCallback((res: PermissionGroup["resources"][number], action: string) => {
    setSaved(false);
    setSelected((prev) => {
      const next = new Set(prev);
      const code = codeOf(res, action);
      if (!code) return prev;
      const viewCode = codeOf(res, "view");
      if (next.has(code)) {
        next.delete(code);
        // برداشتن مشاهده، بقیه را هم برمی‌دارد
        if (action === "view") res.actions.forEach((a) => next.delete(a.code));
      } else {
        next.add(code);
        if (viewCode) next.add(viewCode);
      }
      return next;
    });
  }, []);

  const setAll = (resources: PermissionGroup["resources"], on: boolean, action?: string) => {
    setSaved(false);
    setSelected((prev) => {
      const next = new Set(prev);
      resources.forEach((r) =>
        r.actions.forEach((a) => {
          if (action && a.action !== action) return;
          if (on) {
            next.add(a.code);
            const v = codeOf(r, "view");
            if (v) next.add(v);
          } else {
            next.delete(a.code);
            if (a.action === "view") r.actions.forEach((x) => next.delete(x.code));
          }
        }),
      );
      return next;
    });
  };

  const filtered = useMemo(() => {
    const t = q.trim();
    if (!t) return catalog;
    return catalog
      .map((g) => ({ ...g, resources: g.resources.filter((r) => r.label.includes(t) || g.group.includes(t)) }))
      .filter((g) => g.resources.length);
  }, [catalog, q]);

  const allResources = useMemo(() => filtered.flatMap((g) => g.resources), [filtered]);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const codes = [...selected];
      await accessApi.setEmployeeCodes(employeeId, codes);
      setOriginal(new Set(codes));
      setSaved(true);
      onSaved?.(codes);
    } catch {
      setError("ذخیره‌سازی ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3" dir="rtl" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-[#161616]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-white/10">
          <div className="flex items-center gap-2 font-bold">
            <Key size={18} />
            <span>سطح دسترسی: {employeeName}</span>
            {dirty && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-600">ذخیره نشده</span>}
            {saved && !dirty && (
              <span className="flex items-center gap-1 text-[11px] text-emerald-600">
                <CheckCircle2 size={13} /> ذخیره شد
              </span>
            )}
          </div>
          <button type="button" onClick={onClose} aria-label="بستن">
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 p-3">
          <div className="relative min-w-[180px] flex-1">
            <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="جستجوی بخش..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-transparent pr-8 pl-3 text-[13px] outline-none dark:border-white/10"
            />
          </div>
          <button type="button" onClick={() => setAll(allResources, true)} className="h-9 rounded-xl bg-indigo-500/10 px-3 text-[12px] font-bold text-indigo-600">
            انتخاب همه
          </button>
          <button type="button" onClick={() => setAll(allResources, false)} className="h-9 rounded-xl bg-rose-500/10 px-3 text-[12px] font-bold text-rose-600">
            پاک کردن همه
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {loading ? (
            <div className="flex justify-center p-10">
              <Loader2 className="animate-spin" />
            </div>
          ) : (
            <table className="w-full text-[13px]">
              <thead className="sticky top-0 bg-white dark:bg-[#161616]">
                <tr>
                  <th className="p-2 text-right">بخش</th>
                  {COLS.map((c) => (
                    <th key={c.action} className="p-2 text-center">
                      <button type="button" title="تغییر همه" onClick={() => {
                        const every = allResources.every((r) => !codeOf(r, c.action) || selected.has(codeOf(r, c.action)!));
                        setAll(allResources, !every, c.action);
                      }}>
                        {c.label}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((g) => (
                  <GroupRows key={g.group} g={g} selected={selected} toggle={toggle} codeOf={codeOf} />
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center opacity-60">موردی یافت نشد</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-200 p-3 dark:border-white/10">
          <span className="flex items-center gap-1 text-[12px] text-rose-600">
            {error && (<><AlertCircle size={14} />{error}</>)}
          </span>
          <button
            type="button"
            onClick={save}
            disabled={saving || !dirty}
            className="flex h-10 items-center gap-2 rounded-2xl bg-indigo-600 px-5 text-[13px] font-bold text-white disabled:opacity-40"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            ذخیره تغییرات
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function GroupRows({
  g, selected, toggle, codeOf,
}: {
  g: PermissionGroup;
  selected: Set<string>;
  toggle: (r: PermissionGroup["resources"][number], a: string) => void;
  codeOf: (r: PermissionGroup["resources"][number], a: string) => string | undefined;
}) {
  return (
    <>
      <tr>
        <td colSpan={5} className="bg-slate-100 px-2 py-1 text-[12px] font-bold dark:bg-white/5">{g.group}</td>
      </tr>
      {g.resources.map((r) => (
        <tr key={r.resource} className="border-b border-slate-100 dark:border-white/5">
          <td className="p-2">
            <div className="font-semibold">{r.label}</div>
            {(r as Res).hint && <div className="text-[11px] opacity-60">{(r as Res).hint}</div>}
          </td>
          {COLS.map((c) => {
            const code = codeOf(r, c.action);
            return (
              <td key={c.action} className="p-2 text-center">
                {code ? <Switch on={selected.has(code)} onChange={() => toggle(r, c.action)} /> : <span className="opacity-30">—</span>}
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}
