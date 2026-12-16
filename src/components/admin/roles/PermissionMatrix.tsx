"use client";

import { useCallback, useMemo, useState } from "react";
import { Check, ChevronsDownUp, ChevronsUpDown, Eye, Info, Search, Sparkles, X } from "lucide-react";
import {
  ACCESS_GROUPS,
  ACCESS_SECTIONS,
  UNCONTROLLED_AREAS,
  itemActions,
  type AccessSection,
} from "@/config/accessSections";
import {
  allMissingNeeds,
  coverage as coverageOf,
  grantView,
  sectionHasAny,
  setActionForItems,
  setAllForItems,
  type PermState,
} from "@/lib/permissionModel";
import { ACTION_LABEL, PERM_ACTIONS } from "@/types/roles";
import SectionCard from "./SectionCard";
import { ActionToggle, TOGGLES_CLASS } from "./roleUi";

type Updater = (fn: (s: PermState) => PermState) => void;
type Filter = "all" | "granted" | "empty";

const norm = (v: string) => v.replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/\u200c/g, " ").toLowerCase().trim();

function matches(section: AccessSection, q: string): boolean {
  if (!q) return true;
  const hay = [
    section.title,
    section.summary,
    ...section.sidebar,
    ...section.items.flatMap((i) => [i.title, ...Object.values(i.can).flat()]),
  ]
    .map(norm)
    .join(" ");
  return hay.includes(q);
}

export default function PermissionMatrix({
  state,
  onChange,
}: {
  state: PermState;
  onChange: Updater;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());

  const missing = useMemo(() => allMissingNeeds(state), [state]);
  const missingTotal = useMemo(() => new Set([...missing.values()].flat()).size, [missing]);

  const q = norm(query);
  const visible = useMemo(
    () =>
      ACCESS_SECTIONS.filter((s) => {
        if (!matches(s, q)) return false;
        if (filter === "granted") return sectionHasAny(s, state);
        if (filter === "empty") return !sectionHasAny(s, state);
        return true;
      }),
    [q, filter, state],
  );

  const allItems = useMemo(() => ACCESS_SECTIONS.flatMap((s) => s.items), []);

  const columnCoverage = useCallback(
    (action: (typeof PERM_ACTIONS)[number]) => {
      const items = allItems.filter((i) => itemActions(i).includes(action));
      const on = items.filter((i) => state[i.resource]?.[action]).length;
      return coverageOf(on, items.length);
    },
    [allItems, state],
  );

  const toggleOpen = useCallback((id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const grant = useCallback(
    (resources: string[]) => onChange((s) => grantView(s, resources)),
    [onChange],
  );

  const allOpen = visible.length > 0 && visible.every((s) => openIds.has(s.id));

  return (
    <div className="flex flex-col gap-3">
      {/* ---------- ابزارها ---------- */}
      <div className="flex flex-col gap-2.5 rounded-[1.5rem] border border-gray-200/60 bg-white/60 p-3 dark:border-white/[0.06] dark:bg-white/[0.015]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجوی بخش یا کار؛ مثلاً «انتقال وظیفه» یا «فاکتور»"
              className="h-10 w-full rounded-2xl border-0 bg-slate-900/5 pl-9 pr-9 text-[12.5px] text-gray-900 outline-none placeholder:text-gray-400 focus-visible:ring-2 focus-visible:ring-indigo-400/50 dark:bg-white/5 dark:text-gray-200"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="پاک کردن جست‌وجو"
                className="absolute left-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 hover:bg-slate-900/10 dark:hover:bg-white/10"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 rounded-2xl bg-slate-900/5 p-1 dark:bg-white/5">
            {(
              [
                ["all", "همه"],
                ["granted", "دارای دسترسی"],
                ["empty", "بدون دسترسی"],
              ] as [Filter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                aria-pressed={filter === id}
                className={`rounded-xl px-3 py-1.5 text-[11.5px] font-bold transition-colors ${
                  filter === id
                    ? "bg-white text-indigo-600 shadow-sm dark:bg-white/10 dark:text-indigo-300"
                    : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange((s) => grantView(s, ACCESS_SECTIONS.flatMap((x) => x.items.map((i) => i.resource))))}
            className="flex items-center gap-1.5 rounded-xl bg-sky-500/10 px-2.5 py-1.5 text-[11.5px] font-bold text-sky-600 transition-colors hover:bg-sky-500/20 dark:text-sky-300"
          >
            <Eye size={13} />
            فقط مشاهده برای همه‌ی بخش‌ها
          </button>
          <button
            type="button"
            onClick={() => onChange((s) => setAllForItems(s, allItems, false))}
            className="flex items-center gap-1.5 rounded-xl bg-slate-900/5 px-2.5 py-1.5 text-[11.5px] font-bold text-gray-600 transition-colors hover:bg-slate-900/10 dark:bg-white/5 dark:text-gray-300 dark:hover:bg-white/10"
          >
            <X size={13} />
            پاک‌کردن همه‌ی مجوزها
          </button>
          <button
            type="button"
            onClick={() =>
              setOpenIds(allOpen ? new Set() : new Set(visible.map((s) => s.id)))
            }
            className="mr-auto flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold text-gray-500 transition-colors hover:bg-slate-900/5 dark:text-gray-400 dark:hover:bg-white/5"
          >
            {allOpen ? <ChevronsDownUp size={13} /> : <ChevronsUpDown size={13} />}
            {allOpen ? "بستن همه‌ی جزئیات" : "باز کردن همه‌ی جزئیات"}
          </button>
        </div>
      </div>

      {/* ---------- هشدار وابستگی‌ها ---------- */}
      {missingTotal > 0 && (
        <div className="flex flex-col gap-2 rounded-[1.5rem] border border-amber-500/25 bg-amber-500/[0.07] p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Sparkles size={15} className="mt-0.5 shrink-0 text-amber-500" />
            <div>
              <p className="text-[12.5px] font-extrabold text-amber-700 dark:text-amber-300">
                {missing.size} بخش به «مشاهده»‌ی {missingTotal} بخش دیگر هم نیاز دارند
              </p>
              <p className="mt-0.5 text-[11.5px] leading-5 text-amber-700/80 dark:text-amber-300/80">
                فرم‌ها برای پر کردن لیست‌های انتخابی (مثلاً مشتریان یا دپارتمان‌ها) آن‌ها را می‌خوانند.
                بدون مشاهده‌ی آن‌ها، همان درخواست خطای ۴۰۳ می‌دهد.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => grant([...new Set([...missing.values()].flat())])}
            className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-[12px] font-bold text-white transition-colors hover:bg-amber-600"
          >
            <Check size={13} />
            افزودن همه‌ی آن‌ها
          </button>
        </div>
      )}

      {/* ---------- هدر چسبان ستون‌ها ---------- */}
      <div className="sticky top-16 z-20 hidden rounded-2xl border border-gray-200/60 bg-white/85 px-3.5 py-2 backdrop-blur-md md:block dark:border-white/[0.06] dark:bg-slate-950/80">
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 text-[11.5px] font-bold text-gray-500 dark:text-gray-400">
            هر ستون را بزنید تا برای همه‌ی بخش‌ها یکجا فعال یا غیرفعال شود
          </p>
          <div className={TOGGLES_CLASS}>
            {PERM_ACTIONS.map((action) => {
              const cov = columnCoverage(action);
              return (
                <ActionToggle
                  key={action}
                  action={action}
                  coverage={cov}
                  alwaysLabel
                  title={`${ACTION_LABEL[action]} برای همه`}
                  onClick={() => onChange((s) => setActionForItems(s, allItems, action, cov !== "all"))}
                />
              );
            })}
          </div>
          <span className="w-8 shrink-0" />
        </div>
      </div>

      {/* ---------- بخش‌ها ---------- */}
      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[1.5rem] border border-dashed border-gray-200 py-14 dark:border-white/10">
          <Search size={24} className="text-gray-300 dark:text-gray-700" />
          <p className="text-[12.5px] text-gray-500 dark:text-gray-400">بخشی با این مشخصات پیدا نشد</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
            className="text-[12px] font-bold text-indigo-500 hover:underline"
          >
            پاک‌کردن فیلترها
          </button>
        </div>
      ) : (
        ACCESS_GROUPS.map((group) => {
          const sections = visible.filter((s) => s.group === group.id);
          if (sections.length === 0) return null;
          return (
            <div key={group.id} className="flex flex-col gap-2.5">
              <div className="mt-2 flex items-baseline gap-2 px-1">
                <h2 className="text-[13px] font-extrabold text-gray-800 dark:text-gray-100">{group.title}</h2>
                <p className="text-[11.5px] text-gray-400 dark:text-gray-500">{group.hint}</p>
              </div>
              {sections.map((section) => (
                <SectionCard
                  key={section.id}
                  section={section}
                  state={state}
                  open={openIds.has(section.id)}
                  missing={missing.get(section.id) ?? []}
                  onToggleOpen={() => toggleOpen(section.id)}
                  onChange={onChange}
                  onGrantMissing={grant}
                />
              ))}
            </div>
          );
        })
      )}

      {/* ---------- موارد خارج از نقش‌ها ---------- */}
      <div className="mt-2 rounded-[1.5rem] border border-gray-200/60 bg-slate-900/[0.025] p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
        <div className="mb-2 flex items-center gap-2">
          <Info size={14} className="text-gray-400" />
          <h3 className="text-[12.5px] font-extrabold text-gray-700 dark:text-gray-200">
            این موارد با نقش‌ها کنترل نمی‌شوند
          </h3>
        </div>
        <ul className="flex flex-col gap-1.5">
          {UNCONTROLLED_AREAS.map((a) => (
            <li key={a.title} className="text-[11.5px] leading-5 text-gray-500 dark:text-gray-400">
              <span className="font-extrabold text-gray-700 dark:text-gray-200">{a.title}</span>
              {" — "}
              {a.reason}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] leading-5 text-gray-400 dark:text-gray-500">
          نقش‌ها علاوه بر محدودیت‌های فعلی هر صفحه اعمال می‌شوند، نه جایگزین آن‌ها. ادمین همیشه دسترسی کامل دارد.
        </p>
      </div>
    </div>
  );
}

