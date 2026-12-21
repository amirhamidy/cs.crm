"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import type SwiperCore from "swiper";
import { FreeMode } from "swiper/modules";
import "swiper/css";
import "swiper/css/free-mode";
import { Building2, ChevronLeft, Plus } from "lucide-react";
import { useIsMobile } from "./overlay/useIsMobile";
import type { JourneyComment, JourneyFile, JourneyStep, JourneyTask } from "./journeyView";
import JourneyTaskCard from "./JourneyTaskCard";
import { MUTED } from "./JourneyParts";
import { STATUS, accentFor, deptAccent, deptName, fmtNum, taskStatus, type StatusKey } from "./journeyUtils";

/* ───────── گروه‌بندی: دپارتمان ← مرحله ← وظیفه ───────── */

interface Group { key: string; name: string; accent: string; tasks: JourneyTask[] }
interface Col { key: string; id?: number; name: string; order: number; tasks: JourneyTask[] }

const deptKey = (d: JourneyTask["department"]) => (d?.id !== undefined ? `d${d.id}` : `n${deptName(d)}`);
const stepKey = (s: JourneyStep, i: number) => (s.id != null ? `s${s.id}` : `n${s.name ?? ""}-${s.order ?? i}`);

function groupByDepartment(tasks: JourneyTask[]): Group[] {
  const map = new Map<string, Group>();
  tasks.forEach((t) => {
    const key = deptKey(t.department);
    if (!map.has(key)) map.set(key, { key, name: deptName(t.department), accent: deptAccent(t.department), tasks: [] });
    map.get(key)!.tasks.push(t);
  });
  return [...map.values()];
}

/** ستون‌ها = مراحل دپارتمان (از مسیر وظیفه‌ها)؛ هر وظیفه در مرحله‌ی فعلی‌اش می‌نشیند. */
function buildColumns(tasks: JourneyTask[]): Col[] {
  const cols = new Map<string, Col>();
  tasks.forEach((t) => (t.path?.steps || []).forEach((s, i) => {
    const key = stepKey(s, i);
    if (!cols.has(key)) cols.set(key, { key, id: s.id, name: s.name || `مرحله ${fmtNum(i + 1)}`, order: s.order ?? i, tasks: [] });
  }));
  const list = [...cols.values()].sort((a, b) => a.order - b.order);
  const orphan: Col = { key: "none", name: "بدون مرحله مشخص", order: 9999, tasks: [] };

  tasks.forEach((t) => {
    const steps = t.path?.steps || [];
    let key: string | undefined;
    if (t.current_step?.id != null && cols.has(`s${t.current_step.id}`)) key = `s${t.current_step.id}`;
    else {
      let at = steps.findIndex((s) => s.state === "current");
      if (at < 0) at = steps.findIndex((s) => s.state === "sold" || s.state === "cancelled");
      if (at < 0) steps.forEach((s, i) => { if (s.state === "done") at = i; });
      if (at >= 0) key = stepKey(steps[at], at);
    }
    const target = key ? cols.get(key) : undefined;
    if (target) target.tasks.push(t); else orphan.tasks.push(t);
  });
  return orphan.tasks.length ? [...list, orphan] : list;
}

/* ───────── ستون مرحله — هم‌شکل StageColumn در /user/processes و StageCard در جزئیات دپارتمان ───────── */

function StatusDots({ tasks }: { tasks: JourneyTask[] }) {
  const counts = tasks.reduce<Partial<Record<StatusKey, number>>>((acc, t) => { const k = taskStatus(t); acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});
  const keys = (Object.keys(counts) as StatusKey[]);
  if (!keys.length) return null;
  return (
    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
      <span className="text-[10.5px] font-bold text-gray-400 dark:text-gray-500">وظیفه</span>
      {keys.map((k) => (
        <span key={k} className={`flex items-center gap-1 text-[10.5px] font-bold ${STATUS[k].text}`}>
          <span className="relative flex h-1.5 w-1.5">
            {k === "in_progress" && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${STATUS[k].dot} opacity-60`} />}
            <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${STATUS[k].dot}`} />
          </span>
          {fmtNum(counts[k])}
        </span>
      ))}
    </div>
  );
}

function StageColumn({ col, index, isLast, accent, showConnector, children }: {
  col: Col; index: number; isLast: boolean; accent: string; showConnector: boolean; children: React.ReactNode;
}) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="relative flex min-w-0 flex-col rounded-[1.45rem] border bg-white shadow-[0_6px_22px_rgba(15,23,42,0.025)] dark:bg-white/[0.025] dark:shadow-none" style={{ borderColor: `${accent}25` }}>
      {showConnector && !isLast && (
        <div className="pointer-events-none absolute top-[28px] z-20 flex h-5 w-5 items-center justify-center rounded-full border bg-white shadow-sm dark:bg-[#0f172a]" style={{ insetInlineEnd: -10, borderColor: `${accent}35`, color: accent }}>
          <ChevronLeft size={10} strokeWidth={2.5} />
        </div>
      )}
      <div className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold text-white shadow-sm" style={{ backgroundColor: accent }}>{fmtNum(index + 1)}</span>
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-1.5">
              <h4 className="truncate text-[12px] font-extrabold text-gray-800 dark:text-gray-100">{col.name}</h4>
              <span className="shrink-0 rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold" style={{ background: `${accent}12`, color: accent }}>{fmtNum(col.tasks.length)}</span>
            </div>
            <StatusDots tasks={col.tasks} />
          </div>
        </div>
      </div>
      <div className="h-px" style={{ background: `${accent}12` }} />
      {children}
    </motion.div>
  );
}

/* ───────── برد یک پرونده ───────── */

export default function CaseBoard({ tasks, comments, files, focusTaskId }: {
  tasks: JourneyTask[]; comments: JourneyComment[]; files: JourneyFile[]; focusTaskId: number | null;
}) {
  const isMobile = useIsMobile();
  const swiperRef = useRef<SwiperCore | null>(null);

  const groups = useMemo(() => groupByDepartment(tasks), [tasks]);
  const focusGroup = focusTaskId !== null ? groups.find((g) => g.tasks.some((t) => t.id === focusTaskId))?.key : undefined;
  const [activeKey, setActiveKey] = useState<string | undefined>(focusGroup ?? groups[0]?.key);
  const [stageKey, setStageKey] = useState<string | undefined>();
  useEffect(() => { if (focusGroup) setActiveKey(focusGroup); }, [focusGroup]);

  const group = groups.find((g) => g.key === activeKey) ?? groups[0];
  const columns = useMemo(() => (group ? buildColumns(group.tasks) : []), [group]);
  const focusCol = focusTaskId !== null ? columns.findIndex((c) => c.tasks.some((t) => t.id === focusTaskId)) : -1;
  const mobileCol = columns.find((c) => c.key === stageKey) ?? columns.find((c) => c.tasks.length) ?? columns[0];
  const mobileIndex = mobileCol ? columns.indexOf(mobileCol) : 0;

  // وقتی از جای دیگر صفحه («جزئیات وظیفه») آمدیم، ستونِ وظیفه را نشان بده و کارتش را وسط بیاور
  useEffect(() => {
    if (focusTaskId === null || focusCol < 0) return;
    if (isMobile) setStageKey(columns[focusCol].key); else swiperRef.current?.slideTo(focusCol, 0);
    const id = window.setTimeout(() => document.getElementById(`task-${focusTaskId}`)?.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" }), 220);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusTaskId, focusCol, isMobile, group?.key]);

  if (!group) return <p className={`py-4 text-center text-[11.5px] ${MUTED}`}>وظیفه‌ای در این پرونده ثبت نشده است.</p>;

  const people = (() => {
    const seen = new Map<string, { id?: number; name: string }>();
    group.tasks.forEach((t) => (t.assigned_employees || []).forEach((p) => { if (p?.full_name && !seen.has(String(p.id ?? p.full_name))) seen.set(String(p.id ?? p.full_name), { id: p.id, name: p.full_name }); }));
    return [...seen.values()];
  })();

  const renderCards = (col: Col, colAccent: string) => (
    col.tasks.length ? (
      <div className="scrollbar-thin flex max-h-[560px] flex-col gap-2 overflow-y-auto overscroll-contain p-2">
        {col.tasks.map((t, i) => (
          <motion.div key={t.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 6) * 0.025, duration: 0.18 }}>
            <JourneyTaskCard task={t} accent={colAccent} comments={comments} files={files} focused={focusTaskId === t.id} />
          </motion.div>
        ))}
      </div>
    ) : (
      <div className="flex h-24 flex-col items-center justify-center gap-1.5 px-3 text-center">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: `${colAccent}0c` }}><Plus size={11} style={{ color: `${colAccent}80` }} /></span>
        <p className="text-[10.5px] font-medium text-gray-400">وظیفه‌ای در این مرحله نیست</p>
      </div>
    )
  );
  const colAccent = (c: Col, i: number) => accentFor(c.id ?? i + 1);

  return (
    <div className="flex flex-col gap-3">
      {/* نوار دپارتمان‌ها — همان دکمه‌های /user/processes */}
      {groups.length > 1 && (
        <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
          {groups.map((g) => {
            const active = g.key === group.key;
            return (
              <button key={g.key} type="button" onClick={() => setActiveKey(g.key)} className="flex shrink-0 items-center gap-2 rounded-2xl border px-3.5 py-2 text-[11.5px] font-bold transition-colors" style={{ background: active ? g.accent : `${g.accent}0f`, borderColor: active ? g.accent : `${g.accent}30`, color: active ? "#fff" : g.accent }}>
                <Building2 size={12} />{g.name}
                <span className="rounded-full px-1.5 py-0.5 text-[10px]" style={{ background: active ? "rgba(255,255,255,.25)" : `${g.accent}18` }}>{fmtNum(g.tasks.length)}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* هدر پنل — هم‌ریتم با «فرآیندهای دپارتمان» */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${group.accent}16`, border: `1px solid ${group.accent}28` }}><Building2 size={15} style={{ color: group.accent }} /></span>
          <div className="min-w-0">
            <h3 className="truncate text-[13px] font-extrabold text-gray-900 dark:text-white">مسیر وظایف در «{group.name}»</h3>
            <p className="mt-0.5 text-[10.5px] font-medium text-gray-400 dark:text-gray-500">هر وظیفه در مرحله‌ای که الان هست قرار گرفته</p>
          </div>
        </div>
        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-gray-100 px-1.5 text-[10px] font-extrabold text-gray-500 dark:bg-white/[0.06] dark:text-gray-400">{fmtNum(group.tasks.length)}</span>
      </div>

      {/* نوار همکاران — مثل «همکاران این دپارتمان» */}
      {people.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-black/[0.04] bg-gray-50/70 px-3 py-2 dark:border-white/[0.05] dark:bg-white/[0.025]">
          <span className="text-[10px] font-extrabold text-gray-400">مسئولان روی این مشتری:</span>
          {people.map((p) => {
            const c = accentFor(p.id ?? p.name);
            return (
              <div key={`${p.id ?? p.name}`} className="flex items-center gap-1.5 rounded-full bg-white px-2 py-1 shadow-sm dark:bg-white/[0.05]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full text-[8.5px] font-extrabold text-white" style={{ background: c }}>{p.name.trim().charAt(0)}</span>
                <span className="text-[10px] font-bold text-gray-600 dark:text-gray-300">{p.name}</span>
              </div>
            );
          })}
        </div>
      )}

      {isMobile ? (
        <div className="flex flex-col gap-3">
          <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
            {columns.map((c, i) => {
              const active = c.key === mobileCol?.key;
              const color = colAccent(c, i);
              return (
                <button key={c.key} type="button" onClick={() => setStageKey(c.key)} className="flex shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 text-[11px] font-bold" style={{ color: active ? color : "#9ca3af", background: active ? `${color}14` : undefined, borderColor: active ? `${color}45` : "rgba(148,163,184,.25)" }}>
                  <span className="flex h-5 w-5 items-center justify-center rounded-lg text-[9px] text-white" style={{ background: color }}>{fmtNum(i + 1)}</span>
                  {c.name}<span>{fmtNum(c.tasks.length)}</span>
                </button>
              );
            })}
          </div>
          {mobileCol && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={mobileCol.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <StageColumn col={mobileCol} index={mobileIndex} isLast showConnector={false} accent={colAccent(mobileCol, mobileIndex)}>{renderCards(mobileCol, colAccent(mobileCol, mobileIndex))}</StageColumn>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      ) : (
        <Swiper dir="rtl" modules={[FreeMode]} freeMode slidesPerView="auto" spaceBetween={14} onSwiper={(s) => { swiperRef.current = s; }} className="!w-full !overflow-hidden !px-0.5">
          {columns.map((c, i) => (
            <SwiperSlide key={c.key} className={`${c.tasks.length ? "!w-[310px]" : "!w-[200px]"} !overflow-visible`}>
              <StageColumn col={c} index={i} isLast={i === columns.length - 1} showConnector accent={colAccent(c, i)}>{renderCards(c, colAccent(c, i))}</StageColumn>
            </SwiperSlide>
          ))}
        </Swiper>
      )}
    </div>
  );
}
