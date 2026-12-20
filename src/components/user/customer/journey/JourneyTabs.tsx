"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDownToLine, Building2, ChevronDown, ExternalLink, FileText, FolderOpen, Image as ImageIcon, MessageSquareText, Paperclip, Route, Search, Star, UserRound, Workflow,
} from "lucide-react";
import { resolveMediaUrl } from "@/lib/media";
import type { CustomerJourney, JourneyCase } from "@/types/customerJourney";
import CaseBoard from "./JourneyBoard";
import { Avatar, Chip, Empty, FilterChips, MUTED, PANEL, Section, StatusChip, Stars, StepTrack } from "./JourneyParts";
import {
  EVENT_KIND, STATUS, accentFor, buildTimeline, deptAccent, deptName, fileKind, fmtDate, fmtDateTime, fmtDuration, fmtNum, fmtRelative, fmtSize, fmtTime, groupByDay, personText, scoreDistribution, stepName, taskStatus, toTime, type EventKind,
} from "./journeyUtils";

const KIND_ICON: Record<EventKind, typeof Star> = {
  customer: UserRound, case: FolderOpen, task: Workflow, step: Route, final: Star, comment: MessageSquareText, file: Paperclip, score: Star,
};

const searchBox = "h-10 w-full rounded-2xl border-0 bg-slate-900/5 pl-3 pr-9 text-[12.5px] text-gray-900 outline-none placeholder:text-gray-400 dark:bg-white/5 dark:text-gray-200 sm:w-64";

function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={searchBox} />
    </div>
  );
}

/* ═════════════════ Timeline ═════════════════ */

export function TimelineTab({ data, onOpenTask }: { data: CustomerJourney; onOpenTask: (taskId: number) => void }) {
  const [kind, setKind] = useState<"all" | EventKind>("all");
  const [limit, setLimit] = useState(60);
  const events = useMemo(() => buildTimeline(data), [data]);
  const counts = useMemo(() => {
    const m: Partial<Record<EventKind, number>> = {};
    events.forEach((e) => { m[e.kind] = (m[e.kind] ?? 0) + 1; });
    return m;
  }, [data, events]);
  const filtered = kind === "all" ? events : events.filter((e) => e.kind === kind);
  const visible = filtered.slice(0, limit);
  const groups = groupByDay(visible);

  const options = [{ id: "all" as const, label: "همه رویدادها", count: events.length }, ...(Object.keys(EVENT_KIND) as EventKind[]).filter((k) => counts[k]).map((k) => ({ id: k, label: EVENT_KIND[k].label, count: counts[k], color: EVENT_KIND[k].color }))];

  return (
    <Section icon={Route} title="خط زمانی کامل مشتری" hint="همه‌ی اتفاق‌های مشتری از جدید به قدیم؛ برای دیدن جزئیات هر وظیفه روی رویداد آن بزنید">
      <div className="mb-4"><FilterChips value={kind} onChange={(v) => { setKind(v); setLimit(60); }} options={options} /></div>
      {!groups.length ? <Empty icon={Route} text="هنوز رویدادی برای این مشتری ثبت نشده است." /> : (
        <div className="space-y-6">
          {groups.map((g) => (
            <div key={g.key}>
              <div className="sticky top-0 z-10 -mx-1 mb-3 bg-white/90 px-1 py-1 backdrop-blur dark:bg-[#0f172a]/80">
                <span className="rounded-full bg-gray-100 px-3 py-1 text-[11px] font-extrabold text-gray-600 dark:bg-white/[0.06] dark:text-gray-300">{g.label}</span>
              </div>
              <ol className="relative space-y-3 pr-9">
                <span className="absolute bottom-2 right-[13px] top-2 w-px bg-gray-200 dark:bg-white/10" />
                {g.items.map((e) => {
                  const Icon = KIND_ICON[e.kind];
                  const clickable = !!e.taskId;
                  return (
                    <li key={e.key} className="relative">
                      <span className="absolute -right-9 top-1 flex h-[27px] w-[27px] items-center justify-center rounded-full border-2 bg-white dark:bg-[#0f172a]" style={{ borderColor: `${e.color}66`, color: e.color }}>
                        <Icon size={12} />
                      </span>
                      <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]">
                        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[12px] font-extrabold text-gray-800 dark:text-gray-100">{e.title}</span>
                              {e.score !== undefined && <Stars value={e.score} size={11} />}
                            </div>
                            {e.body && <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap break-words text-[11.5px] leading-6 text-gray-600 dark:text-gray-300">{e.body}</p>}
                          </div>
                          <div className="shrink-0 text-left">
                            <div className="text-[11px] font-bold tabular-nums text-gray-500 dark:text-gray-400">{fmtTime(e.at)}</div>
                            <div className={`text-[10px] ${MUTED}`}>{fmtRelative(e.at)}</div>
                          </div>
                        </div>
                        {(e.meta.length > 0 || clickable) && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {e.meta.map((m, i) => <Chip key={i}>{m}</Chip>)}
                            {clickable && (
                              <button type="button" onClick={() => onOpenTask(e.taskId!)} className="mr-auto flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-extrabold text-indigo-600 transition-colors hover:bg-indigo-500/10 dark:text-indigo-300">
                                جزئیات وظیفه<ExternalLink size={10} />
                              </button>
                            )}
                            {e.fileUrl && (
                              <a href={resolveMediaUrl(e.fileUrl)} target="_blank" rel="noopener noreferrer" className="mr-auto flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-extrabold text-blue-600 hover:bg-blue-500/10 dark:text-blue-300">
                                دریافت<ArrowDownToLine size={10} />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
          {filtered.length > visible.length && (
            <button type="button" onClick={() => setLimit((l) => l + 60)} className="mx-auto flex items-center gap-2 rounded-2xl bg-slate-900/5 px-4 py-2 text-[12px] font-bold text-gray-600 transition-colors hover:bg-slate-900/10 dark:bg-white/5 dark:text-gray-300">
              نمایش رویدادهای قدیمی‌تر ({fmtNum(filtered.length - visible.length)})<ChevronDown size={14} />
            </button>
          )}
        </div>
      )}
    </Section>
  );
}

/* ═════════════════ Roadmap ═════════════════ */

export function RoadmapTab({ data, onOpenTask }: { data: CustomerJourney; onOpenTask: (taskId: number) => void }) {
  const items = data.roadmap || [];
  if (!items.length) return <Section icon={Route} title="نقشه مسیر مشتری"><Empty icon={Route} text="نقشه مسیری برای این مشتری ثبت نشده است." hint="با ساخته شدن اولین وظیفه برای مشتری، مسیر او اینجا نمایش داده می‌شود." /></Section>;

  const taskById = new Map((data.cases || []).flatMap((c) => c.tasks || []).map((t) => [t.id, t]));
  return (
    <Section icon={Route} title="نقشه مسیر مشتری" hint="وظایف از قدیم به جدید؛ هر کارت نشان می‌دهد وظیفه در دپارتمان کجا رسیده است">
      <ol className="relative space-y-1 pr-9">
        <span className="absolute bottom-6 right-[13px] top-6 w-px bg-gradient-to-b from-indigo-300 via-gray-200 to-transparent dark:from-indigo-500/40 dark:via-white/10" />
        {items.map((item, i) => {
          const dept = item.department;
          const accent = deptAccent(typeof dept === "string" ? dept : dept);
          const status = taskStatus({ result: item.result });
          const prev = items[i - 1];
          const gap = prev && toTime(item.started_at) && toTime(prev.started_at) ? fmtDuration(prev.started_at, item.started_at) : "";
          const task = taskById.get(item.task_id);
          return (
            <li key={item.task_id}>
              {gap && <div className={`mb-1 py-1.5 text-[10.5px] font-bold ${MUTED}`}>{gap} بعد</div>}
              <motion.div initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.2 }} className="relative">
                <span className="absolute -right-9 top-3 flex h-[27px] w-[27px] items-center justify-center rounded-full text-[11px] font-extrabold text-white shadow-sm" style={{ backgroundColor: accent }}>{fmtNum(i + 1)}</span>
                <div className="rounded-[1.3rem] border bg-white p-3.5 dark:bg-white/[0.025]" style={{ borderColor: `${accent}25` }}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-[12.5px] font-extrabold text-gray-900 dark:text-white">{item.title || `وظیفه #${item.task_id}`}</h4>
                      <div className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] ${MUTED}`}>
                        <span className="font-bold" style={{ color: accent }}>{deptName(dept)}</span>
                        {stepName(item.current_step) && <span>مرحله: {stepName(item.current_step)}</span>}
                        {item.case_title && <span>پرونده: {item.case_title}</span>}
                        <span>شروع: {fmtDateTime(item.started_at)}</span>
                      </div>
                    </div>
                    <StatusChip status={status} label={item.result?.status_display} />
                  </div>
                  <div className="mt-3"><StepTrack steps={item.steps || []} accent={accent} compact /></div>
                  {item.result?.note && (
                    <div className="mt-3 rounded-xl px-3 py-2 text-[11.5px] leading-6 text-gray-700 dark:text-gray-200" style={{ backgroundColor: `${STATUS[status].hex}0d`, border: `1px solid ${STATUS[status].hex}28` }}>
                      <strong style={{ color: STATUS[status].hex }}>نتیجه: </strong>{item.result.note}
                    </div>
                  )}
                  {task && (
                    <div className="mt-2.5 flex justify-end">
                      <button type="button" onClick={() => onOpenTask(item.task_id)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-extrabold text-indigo-600 transition-colors hover:bg-indigo-500/10 dark:text-indigo-300">
                        تاریخچه و جزئیات کامل<ExternalLink size={10} />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

/* ═════════════════ Cases & tasks ═════════════════ */

function CaseBlock({ cs, data, focusTaskId, defaultOpen }: { cs: JourneyCase; data: CustomerJourney; focusTaskId: number | null; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const accent = accentFor(cs.id);
  const tasks = cs.tasks || [];
  const hasFocus = focusTaskId !== null && tasks.some((t) => t.id === focusTaskId);
  useEffect(() => { if (hasFocus) setOpen(true); }, [hasFocus]);
  const byStatus = tasks.reduce<Record<string, number>>((acc, t) => { const k = taskStatus(t); acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});

  return (
    <section className="rounded-[1.45rem] border bg-white shadow-[0_6px_22px_rgba(15,23,42,0.025)] dark:bg-white/[0.025] dark:shadow-none" style={{ borderColor: `${accent}25` }}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-start gap-3 px-4 py-3.5 text-right">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${accent}16`, border: `1px solid ${accent}28` }}><Building2 size={16} style={{ color: accent }} /></span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-extrabold text-gray-900 dark:text-white">{cs.title || `پرونده #${cs.id}`}</span>
            <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${cs.active ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-gray-100 text-gray-500 dark:bg-white/[0.06] dark:text-gray-400"}`}>{cs.active ? "فعال" : "بسته‌شده"}</span>
          </span>
          <span className={`mt-1 block text-[11px] ${MUTED}`}>ثبت توسط {cs.created_by || "نامشخص"} · {fmtDate(cs.created_at)} · {fmtNum(cs.tasks_count ?? tasks.length)} وظیفه</span>
          <span className="mt-1.5 flex flex-wrap items-center gap-2">
            {(Object.keys(byStatus) as (keyof typeof STATUS)[]).map((k) => (
              <span key={k} className={`flex items-center gap-1 text-[11px] font-bold ${STATUS[k].text}`}><span className={`h-1.5 w-1.5 rounded-full ${STATUS[k].dot}`} />{fmtNum(byStatus[k])} {STATUS[k].short}</span>
            ))}
          </span>
        </span>
        <ChevronDown size={16} className={`mt-1 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="space-y-3 border-t px-4 pb-4 pt-3.5" style={{ borderColor: `${accent}18` }}>
          {cs.description && <p className="whitespace-pre-wrap break-words text-[12px] leading-7 text-gray-600 dark:text-gray-300">{cs.description}</p>}
          {!!cs.resources?.length && (
            <div className="flex flex-wrap items-center gap-1.5"><span className={`text-[11px] font-bold ${MUTED}`}>منابع:</span>{cs.resources.map((r) => <Chip key={r.id ?? r.title} color="#6366f1">{r.title}</Chip>)}</div>
          )}
          <CaseBoard tasks={tasks} comments={data.comments || []} files={data.files || []} focusTaskId={focusTaskId} />
        </div>
      )}
    </section>
  );
}

export function CasesTab({ data, focusTaskId }: { data: CustomerJourney; focusTaskId: number | null }) {
  const cases = useMemo(() => (data.cases || []).slice().reverse(), [data.cases]);
  const [filter, setFilter] = useState<"all" | "active" | "closed">("all");
  const ref = useRef<HTMLDivElement>(null);


  const shown = cases.filter((c) => filter === "all" || (filter === "active" ? c.active : !c.active));
  return (
    <div ref={ref} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FilterChips value={filter} onChange={setFilter} options={[
          { id: "all", label: "همه پرونده‌ها", count: cases.length },
          { id: "active", label: "فعال", count: cases.filter((c) => c.active).length, color: "#10b981" },
          { id: "closed", label: "بسته‌شده", count: cases.filter((c) => !c.active).length, color: "#9ca3af" },
        ]} />
      </div>
      {shown.length ? shown.map((c, i) => <CaseBlock key={c.id} cs={c} data={data} focusTaskId={focusTaskId} defaultOpen={i === 0 || c.tasks?.some((t) => t.id === focusTaskId) === true} />)
        : <div className={PANEL}><Empty icon={Building2} text="پرونده‌ای برای نمایش وجود ندارد." hint="پرونده‌های این مشتری در این بخش و همراه با وظایفشان نمایش داده می‌شود." /></div>}
    </div>
  );
}

/* ═════════════════ Comments ═════════════════ */

export function CommentsTab({ data, onOpenTask }: { data: CustomerJourney; onOpenTask: (taskId: number) => void }) {
  const [q, setQ] = useState("");
  const [taskId, setTaskId] = useState<number | "all">("all");
  const comments = data.comments || [];
  const taskById = useMemo(() => new Map((data.cases || []).flatMap((c) => (c.tasks || []).map((t) => [t.id, t] as const))), [data.cases]);
  const taskOptions = useMemo(() => {
    const m = new Map<number, string>();
    comments.forEach((c) => { if (c.task_id) m.set(c.task_id, c.task_title || taskById.get(c.task_id)?.title || `وظیفه #${c.task_id}`); });
    return Array.from(m.entries());
  }, [comments, taskById]);

  const filtered = comments.filter((c) => {
    if (taskId !== "all" && c.task_id !== taskId) return false;
    const needle = q.trim();
    return !needle || [c.text, personText(c.by), c.task_title, c.step_name, c.department_name].some((v) => (v || "").includes(needle));
  });

  // هر وظیفه یک گروه؛ گروهِ دارای تازه‌ترین نظر بالاتر
  const groups = useMemo(() => {
    const m = new Map<number, typeof comments>();
    filtered.forEach((c) => { const k = c.task_id ?? 0; m.set(k, [...(m.get(k) ?? []), c]); });
    return Array.from(m.entries())
      .map(([id, items]) => ({ id, items: items.slice().sort((a, b) => toTime(b.created_at) - toTime(a.created_at)) }))
      .sort((a, b) => toTime(b.items[0]?.created_at) - toTime(a.items[0]?.created_at));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comments, q, taskId]);

  return (
    <Section icon={MessageSquareText} accent="#ec4899" title="نظرات و تعاملات" hint="نظرها بر اساس وظیفه جدا شده‌اند؛ بالای هر گروه می‌بینید نظرها مربوط به کدام وظیفه است">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchInput value={q} onChange={setQ} placeholder="جستجو در متن و نام کارمند…" />
        {taskOptions.length > 1 && (
          <select value={String(taskId)} onChange={(e) => setTaskId(e.target.value === "all" ? "all" : Number(e.target.value))} className="h-10 max-w-full rounded-2xl border-0 bg-slate-900/5 px-3 text-[12.5px] text-gray-700 outline-none dark:bg-white/5 dark:text-gray-200">
            <option value="all">همه وظایف</option>
            {taskOptions.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
          </select>
        )}
        <span className={`mr-auto text-[11px] ${MUTED}`}>{fmtNum(filtered.length)} از {fmtNum(comments.length)} نظر · {fmtNum(groups.length)} وظیفه</span>
      </div>
      {!groups.length ? <Empty icon={MessageSquareText} text={comments.length ? "نظری با این فیلتر پیدا نشد." : "هنوز نظری برای این مشتری ثبت نشده است."} /> : (
        <div className="space-y-4">
          {groups.map((g) => {
            const task = g.id ? taskById.get(g.id) : undefined;
            const first = g.items[0];
            const title = g.id ? task?.title || first.task_title || `وظیفه #${g.id}` : "نظرهای بدون وظیفه مشخص";
            const dept = task?.department ?? (first.department_name ? { name: first.department_name } : undefined);
            const accent = g.id ? deptAccent(dept) : "#9ca3af";
            return (
              <section key={g.id} className="overflow-hidden rounded-[1.45rem] border bg-white dark:bg-white/[0.025]" style={{ borderColor: `${accent}30` }}>
                <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3" style={{ borderColor: `${accent}1a`, backgroundColor: `${accent}0b` }}>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="h-10 w-1 shrink-0 rounded-full" style={{ background: `linear-gradient(180deg,${accent},${accent}55)` }} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[10.5px] font-bold ${MUTED}`}>وظیفه:</span>
                        <h4 className="truncate text-[13px] font-extrabold text-gray-900 dark:text-white">{title}</h4>
                        {task && <StatusChip status={taskStatus(task)} label={task.result?.status_display || task.status_display} />}
                      </div>
                      {g.id > 0 && (
                        <div className={`mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] ${MUTED}`}>
                          <span className="font-bold" style={{ color: accent }}>{deptName(dept)}</span>
                          {task?.current_step?.name && <span>مرحله فعلی: {task.current_step.name}</span>}
                          {task?.case_title && <span>پرونده: {task.case_title}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full px-2.5 py-1 text-[10.5px] font-extrabold" style={{ backgroundColor: `${accent}18`, color: accent }}>{fmtNum(g.items.length)} نظر</span>
                    {g.id > 0 && task && (
                      <button type="button" onClick={() => onOpenTask(g.id)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-extrabold text-indigo-600 hover:bg-indigo-500/10 dark:text-indigo-300">مشاهده وظیفه<ExternalLink size={10} /></button>
                    )}
                  </div>
                </header>
                <div className="space-y-2 p-3">
                  {g.items.map((c) => (
                    <article key={c.id} className="flex gap-3 rounded-2xl border border-gray-100 bg-gray-50/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]">
                      <Avatar name={personText(c.by)} size={34} color="#ec4899" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                          <span className="text-[12px] font-extrabold text-gray-800 dark:text-gray-100">{personText(c.by)}</span>
                          <span className={`text-[10.5px] tabular-nums ${MUTED}`}>{fmtDateTime(c.created_at)} · {fmtRelative(c.created_at)}</span>
                        </div>
                        <p className="mt-1.5 whitespace-pre-wrap break-words text-[12px] leading-7 text-gray-700 dark:text-gray-300">{c.text || "—"}</p>
                        {(c.department_name || c.step_name) && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span className={`text-[10.5px] font-bold ${MUTED}`}>ثبت‌شده در:</span>
                            {c.department_name && <Chip>{c.department_name}</Chip>}
                            {c.step_name && <Chip>{`مرحله ${c.step_name}`}</Chip>}
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </Section>
  );
}

/* ═════════════════ Files ═════════════════ */

export function FilesTab({ data }: { data: CustomerJourney }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState<"all" | "images" | "docs" | "step_log">("all");
  const files = data.files || [];
  const filtered = files.filter((f) => {
    if (type === "images" && !fileKind(f.extension, f.is_image).label.includes("تصویر")) return false;
    if (type === "docs" && fileKind(f.extension, f.is_image).label === "تصویر") return false;
    if (type === "step_log" && f.origin !== "step_log") return false;
    const needle = q.trim();
    return !needle || [f.name, f.task_title, f.step_name, personText(f.uploaded_by)].some((v) => (v || "").includes(needle));
  });
  const totalSize = files.reduce((s, f) => s + (f.size || 0), 0);

  return (
    <Section icon={Paperclip} accent="#3b82f6" title="فایل‌ها و پیوست‌ها" hint={files.length ? `${fmtNum(files.length)} فایل · ${fmtSize(totalSize)}` : "پیوست‌های وظایف و مراحل مشتری"}>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchInput value={q} onChange={setQ} placeholder="جستجوی نام فایل یا وظیفه…" />
        <FilterChips value={type} onChange={setType} options={[
          { id: "all", label: "همه", count: files.length },
          { id: "images", label: "تصاویر", count: files.filter((f) => fileKind(f.extension, f.is_image).label === "تصویر").length },
          { id: "docs", label: "اسناد", count: files.filter((f) => fileKind(f.extension, f.is_image).label !== "تصویر").length },
          { id: "step_log", label: "پیوست مراحل", count: files.filter((f) => f.origin === "step_log").length },
        ]} />
      </div>
      {!filtered.length ? <Empty icon={Paperclip} text={files.length ? "فایلی با این فیلتر پیدا نشد." : "فایلی برای این مشتری ثبت نشده است."} hint="فقط پیوست‌های وظایف و مراحل در این بخش نمایش داده می‌شود." /> : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((f) => {
            const k = fileKind(f.extension, f.is_image);
            const url = resolveMediaUrl(f.download_url);
            return (
              <article key={f.id} className="flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white dark:border-white/[0.06] dark:bg-white/[0.025]">
                <div className="flex h-28 items-center justify-center overflow-hidden" style={{ backgroundColor: `${k.color}10` }}>
                  {f.is_image && url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt={f.name || "پیش‌نمایش فایل"} loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex flex-col items-center gap-1" style={{ color: k.color }}>
                      {k.label === "تصویر" ? <ImageIcon size={26} /> : <FileText size={26} />}
                      <span className="text-[11px] font-extrabold">{k.label}</span>
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-3">
                  <div className="truncate text-[12px] font-extrabold text-gray-800 dark:text-gray-100" title={f.name}>{f.name || `فایل #${f.id}`}</div>
                  <div className={`text-[10.5px] ${MUTED}`}>{fmtSize(f.size)} · {fmtDateTime(f.created_at)}</div>
                  <div className={`text-[10.5px] ${MUTED}`}>توسط {personText(f.uploaded_by)}</div>
                  <div className="flex flex-wrap gap-1">
                    {f.task_title && <Chip color="#6366f1">{f.task_title}</Chip>}
                    {f.step_name && <Chip>{f.step_name}</Chip>}
                    <Chip>{f.origin === "step_log" ? "پیوست مرحله" : "پیوست وظیفه"}</Chip>
                  </div>
                  {url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer" download className="mt-auto flex items-center justify-center gap-1.5 rounded-xl bg-indigo-500/10 py-2 text-[11.5px] font-extrabold text-indigo-600 transition-colors hover:bg-indigo-600 hover:text-white dark:text-indigo-300">
                      <ArrowDownToLine size={13} />دریافت فایل
                    </a>
                  ) : <span className={`mt-auto py-2 text-center text-[11px] ${MUTED}`}>لینک دانلود موجود نیست</span>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Section>
  );
}

/* ═════════════════ Scores ═════════════════ */

export function ScoresTab({ data }: { data: CustomerJourney }) {
  const items = data.scores?.items || [];
  const { buckets, max } = scoreDistribution(items);
  return (
    <div className="grid gap-3 lg:grid-cols-[300px_minmax(0,1fr)]">
      <Section icon={Star} accent="#f59e0b" title="خلاصه امتیازها">
        <div className="text-center">
          <div className="text-[44px] font-extrabold leading-none tabular-nums text-amber-500">{data.scores?.average != null ? Number(data.scores.average).toLocaleString("fa-IR", { maximumFractionDigits: 1 }) : "—"}</div>
          <div className="mt-2 flex justify-center"><Stars value={data.scores?.average ?? 0} size={16} /></div>
          <div className={`mt-1.5 text-[11px] ${MUTED}`}>میانگین از ۵ · {fmtNum(data.scores?.count ?? items.length)} امتیاز</div>
        </div>
        <div className="mt-5 space-y-2">
          {buckets.map((b) => (
            <div key={b.n} className="flex items-center gap-2 text-[11px]">
              <span className="flex w-6 shrink-0 items-center gap-0.5 font-extrabold tabular-nums text-gray-600 dark:text-gray-300">{fmtNum(b.n)}<Star size={9} className="fill-amber-400 text-amber-400" /></span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${(b.count / max) * 100}%` }} /></span>
              <span className={`w-5 shrink-0 text-left tabular-nums ${MUTED}`}>{fmtNum(b.count)}</span>
            </div>
          ))}
        </div>
      </Section>
      <Section icon={Star} accent="#f59e0b" title="سوابق امتیازدهی" hint="چه کسی، چه زمانی و به چه دلیلی امتیاز داده است">
        {!items.length ? <Empty icon={Star} text="هنوز امتیازی برای این مشتری ثبت نشده است." /> : (
          <div className="space-y-2">
            {items.map((s) => (
              <article key={s.id} className="rounded-2xl border border-gray-100 bg-gray-50/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar name={s.by?.full_name} size={32} color="#f59e0b" />
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-extrabold text-gray-800 dark:text-gray-100">{s.by?.full_name || "کارمند نامشخص"}</div>
                      <div className={`text-[10.5px] ${MUTED}`}>{fmtDateTime(s.created_at)} · {fmtRelative(s.created_at)}</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1"><Stars value={s.score} size={12} /><span className="text-[11px] font-extrabold tabular-nums text-amber-600">{fmtNum(s.score)} از ۵</span></div>
                </div>
                {s.reason && <p className="mt-2.5 whitespace-pre-wrap break-words border-t border-gray-200/70 pt-2.5 text-[12px] leading-7 text-gray-600 dark:border-white/[0.06] dark:text-gray-300">{s.reason}</p>}
              </article>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}
