"use client";

import { memo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ChevronDown, Eraser, ListChecks } from "lucide-react";
import {
  ITEM_BY_RESOURCE,
  itemActions,
  type AccessItem,
  type AccessSection,
} from "@/config/accessSections";
import {
  coverage as coverageOf,
  sectionCoverage,
  sectionSummary,
  setActionForItems,
  setAllForItems,
  type PermState,
} from "@/lib/permissionModel";
import { ACTION_LABEL, PERM_ACTIONS } from "@/types/roles";
import { ACTION_STYLE, ActionToggle, TOGGLES_CLASS } from "./roleUi";

type Updater = (fn: (s: PermState) => PermState) => void;

interface Props {
  section: AccessSection;
  state: PermState;
  open: boolean;
  missing: string[];
  onToggleOpen: () => void;
  onChange: Updater;
  onGrantMissing: (resources: string[]) => void;
}

function ItemDetails({ item, state }: { item: AccessItem; state: PermState }) {
  const row = state[item.resource];
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {PERM_ACTIONS.map((action) => {
        const lines = item.can[action] ?? [];
        const on = !!row?.[action];
        const style = ACTION_STYLE[action];
        return (
          <div
            key={action}
            className={`rounded-2xl border p-3 transition-colors ${on ? style.panelOn : style.panel}`}
          >
            <div className="mb-1.5 flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${on ? style.dot : "bg-gray-300 dark:bg-gray-700"}`} />
              <span className={`text-[11.5px] font-extrabold ${on ? style.text : "text-gray-500 dark:text-gray-400"}`}>
                {ACTION_LABEL[action]}
              </span>
              {on && <span className="text-[10.5px] font-medium text-gray-400">· فعال</span>}
            </div>
            {lines.length === 0 ? (
              <p className="text-[11px] leading-5 text-gray-400 dark:text-gray-600">
                در پنل کاری با این مجوز وجود ندارد.
              </p>
            ) : (
              <ul className="flex flex-col gap-1">
                {lines.map((line) => (
                  <li
                    key={line}
                    className={`text-[11.5px] leading-5 ${on ? "text-gray-700 dark:text-gray-200" : "text-gray-500 dark:text-gray-400"}`}
                  >
                    {line}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ItemToggles({
  item,
  state,
  onChange,
}: {
  item: AccessItem;
  state: PermState;
  onChange: Updater;
}) {
  const available = itemActions(item);
  return (
    <div className={TOGGLES_CLASS}>
      {PERM_ACTIONS.map((action) => {
        const isOn = !!state[item.resource]?.[action];
        const absent = !available.includes(action);
        return (
          <ActionToggle
            key={action}
            action={action}
            coverage={isOn ? "all" : "none"}
            absent={absent}
            disabled={absent && !isOn}
            onClick={() => onChange((s) => setActionForItems(s, [item], action, !isOn))}
          />
        );
      })}
    </div>
  );
}

function SectionCardBase({
  section,
  state,
  open,
  missing,
  onToggleOpen,
  onChange,
  onGrantMissing,
}: Props) {
  const Icon = section.icon;
  const accent = section.accent;
  const summary = sectionSummary(section, state);
  const overall = sectionCoverage(section, state);
  const single = section.items.length === 1;
  const [openItems, setOpenItems] = useState<Set<string>>(new Set());

  const toggleItem = (key: string) =>
    setOpenItems((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <section
      id={`section-${section.id}`}
      className="scroll-mt-40 overflow-hidden rounded-[1.5rem] border bg-white/60 transition-colors dark:bg-white/[0.015]"
      style={{
        borderColor: overall === "none" ? undefined : `${accent}40`,
      }}
    >
      <div className="flex flex-col gap-3 px-3.5 py-3 md:flex-row md:items-center md:gap-3">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-right focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500"
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{ background: `${accent}16`, border: `1px solid ${accent}28` }}
          >
            <Icon size={16} style={{ color: accent }} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-[13px] font-extrabold text-gray-900 dark:text-white">{section.title}</h3>
              {overall !== "none" && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold"
                  style={{ background: `${accent}14`, color: accent }}
                >
                  {overall === "all" ? "دسترسی کامل" : "دسترسی بخشی"}
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-[11.5px] text-gray-500 dark:text-gray-400">{section.summary}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1">
              <span className="text-[10.5px] text-gray-400 dark:text-gray-500">در سایدبار:</span>
              {section.sidebar.map((label) => (
                <span
                  key={label}
                  className="rounded-lg bg-slate-900/[0.05] px-1.5 py-0.5 text-[10.5px] font-medium text-gray-600 dark:bg-white/[0.06] dark:text-gray-300"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-3">
          <div className={TOGGLES_CLASS}>
            {PERM_ACTIONS.map((action) => {
              const s = summary[action];
              return (
                <ActionToggle
                  key={action}
                  action={action}
                  coverage={s.coverage}
                  absent={s.total === 0}
                  disabled={s.total === 0}
                  title={
                    single
                      ? ACTION_LABEL[action]
                      : `${ACTION_LABEL[action]} (${s.on} از ${s.total} مورد)`
                  }
                  onClick={() =>
                    onChange((st) =>
                      setActionForItems(st, section.items, action, s.coverage !== "all"),
                    )
                  }
                />
              );
            })}
          </div>
          <button
            type="button"
            onClick={onToggleOpen}
            aria-label={open ? "بستن جزئیات" : "دیدن جزئیات"}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl text-gray-400 transition-colors hover:bg-slate-900/5 hover:text-gray-600 md:flex dark:hover:bg-white/5"
          >
            <ChevronDown size={15} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>

      {missing.length > 0 && (
        <div className="mx-3.5 mb-3 flex flex-col gap-2 rounded-2xl border border-amber-500/25 bg-amber-500/[0.07] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-500" />
            <p className="text-[11.5px] leading-5 text-amber-700 dark:text-amber-300">
              این بخش برای پر کردن لیست‌ها به «مشاهده» این موارد هم نیاز دارد:{" "}
              <span className="font-extrabold">
                {missing.map((r) => ITEM_BY_RESOURCE[r]?.title ?? r).join("، ")}
              </span>
              . بدون آن، بعضی فرم‌ها خطای ۴۰۳ می‌گیرند.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onGrantMissing(missing)}
            className="shrink-0 rounded-xl bg-amber-500 px-3 py-1.5 text-[11.5px] font-bold text-white transition-colors hover:bg-amber-600"
          >
            افزودن مشاهده‌ی این موارد
          </button>
        </div>
      )}

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-3 border-t border-gray-100/80 px-3.5 pb-3.5 pt-3 dark:border-white/[0.05]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11.5px] font-medium text-gray-500 dark:text-gray-400">
                  {single
                    ? "این مجوزها دقیقاً چه کارهایی را باز می‌کنند:"
                    : `${section.items.length} بخش جدا در این قسمت از پنل هست؛ هرکدام را جدا تنظیم کنید:`}
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChange((s) => setAllForItems(s, section.items, true))}
                    className="flex items-center gap-1 rounded-lg bg-slate-900/5 px-2 py-1 text-[11px] font-bold text-gray-600 transition-colors hover:bg-slate-900/10 dark:bg-white/5 dark:text-gray-300 dark:hover:bg-white/10"
                  >
                    <ListChecks size={12} />
                    همه‌ی کارها
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange((s) => setAllForItems(s, section.items, false))}
                    className="flex items-center gap-1 rounded-lg bg-slate-900/5 px-2 py-1 text-[11px] font-bold text-gray-600 transition-colors hover:bg-slate-900/10 dark:bg-white/5 dark:text-gray-300 dark:hover:bg-white/10"
                  >
                    <Eraser size={12} />
                    هیچ‌کدام
                  </button>
                </div>
              </div>

              {single ? (
                <ItemDetails item={section.items[0]} state={state} />
              ) : (
                <div className="flex flex-col gap-2">
                  {section.items.map((item) => {
                    const itemOpen = openItems.has(item.resource);
                    const row = state[item.resource];
                    const on = PERM_ACTIONS.filter((a) => row?.[a]).length;
                    const total = itemActions(item).length;
                    const cov = coverageOf(on, total);
                    return (
                      <div
                        key={item.resource}
                        className="rounded-2xl border border-gray-200/60 bg-white/70 dark:border-white/[0.06] dark:bg-white/[0.02]"
                      >
                        <div className="flex flex-col gap-2.5 p-3 md:flex-row md:items-center md:gap-3">
                          <button
                            type="button"
                            onClick={() => toggleItem(item.resource)}
                            aria-expanded={itemOpen}
                            className="flex min-w-0 flex-1 items-center gap-2 text-right"
                          >
                            <ChevronDown
                              size={13}
                              className={`shrink-0 text-gray-400 transition-transform duration-200 ${itemOpen ? "rotate-180" : ""}`}
                            />
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-extrabold text-gray-800 dark:text-gray-100">
                                {item.title}
                                {cov !== "none" && (
                                  <span className="mr-1.5 text-[10.5px] font-bold" style={{ color: section.accent }}>
                                    {on} از {total}
                                  </span>
                                )}
                              </p>
                              {item.hint && (
                                <p className="mt-0.5 text-[11px] text-gray-400 dark:text-gray-500">{item.hint}</p>
                              )}
                            </div>
                          </button>
                          <div className="flex items-center gap-3">
                            <ItemToggles item={item} state={state} onChange={onChange} />
                            <span className="hidden w-8 shrink-0 md:block" />
                          </div>
                        </div>
                        <AnimatePresence initial={false}>
                          {itemOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.18, ease: "easeOut" }}
                              className="overflow-hidden"
                            >
                              <div className="border-t border-gray-100/80 p-3 dark:border-white/[0.05]">
                                <ItemDetails item={item} state={state} />
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}

              {section.needs && section.needs.length > 0 && (
                <p className="text-[11px] leading-5 text-gray-400 dark:text-gray-500">
                  لیست‌های انتخابی این بخش از این موارد می‌خوانند (فقط «مشاهده»):{" "}
                  {section.needs.map((n) => `${ITEM_BY_RESOURCE[n.resource]?.title ?? n.resource} (${n.why})`).join("، ")}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default memo(SectionCardBase);
