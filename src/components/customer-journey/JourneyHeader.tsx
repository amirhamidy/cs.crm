"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight, Building2, ChevronDown, FolderKanban, ListChecks, MapPin, MessageCircle, Phone, Receipt, RefreshCw, Sparkles, Star, UserRound,
} from "lucide-react";
import type { CustomerJourney } from "@/types/customerJourney";
import { CARD, gradientOf, initialOf } from "@/components/ui/ds";
import StatTile from "@/components/ui/StatTile";
import { RESULT_TONE, faDate, faNum, normalizeByStatus, resourceTitles, resultTone } from "./format";
import { Chip, FOCUS, Meta, NEUTRAL_CHIP } from "./ui";
import type { JumpTarget } from "./CustomerJourneyPage";

export default function JourneyHeader({
  data, refreshing, onBack, onRefresh, onJump,
}: {
  data: CustomerJourney;
  refreshing: boolean;
  onBack: () => void;
  onRefresh: () => void;
  onJump: (t: JumpTarget) => void;
}) {
  const { customer: c, summary, scores } = data;
  const [more, setMore] = useState(false);
  const byStatus = normalizeByStatus(summary.tasks_by_status);
  const totalTasks = byStatus.reduce((s, r) => s + r.count, 0);
  const caseResources = resourceTitles(c.case_resources);
  const became = c.became_active;
  const hasMore = Boolean(c.address || c.description || c.created_by || caseResources.length);
  const latest = scores.latest;

  return (
    <div className="flex flex-col gap-3">
      <div className={`${CARD} p-4 sm:p-5`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="بازگشت به لیست مشتریان"
              className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/[0.06] dark:hover:text-gray-200 ${FOCUS}`}
            >
              <ArrowRight size={16} />
            </button>

            <span className={`flex h-14 w-14 shrink-0 select-none items-center justify-center rounded-2xl bg-gradient-to-br text-[22px] font-extrabold text-white ${gradientOf(c.id)}`} aria-hidden>
              {initialOf(c.full_name, "؟")}
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[17px] font-extrabold leading-7 text-gray-900 dark:text-white">{c.full_name}</h1>
                <Chip className={c.is_potential ? "bg-slate-500/10 text-slate-600 dark:text-slate-300" : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"} icon={<span className={`h-1.5 w-1.5 rounded-full ${c.is_potential ? "bg-slate-400" : "bg-emerald-500"}`} />}>
                  {c.status_display || (c.is_potential ? "بالقوه" : "بالفعل")}
                </Chip>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11.5px] font-semibold text-gray-500 dark:text-gray-400">
                {(c.company_name || c.job_title) && (
                  <span className="inline-flex items-center gap-1.5"><Building2 size={12} />{[c.company_name, c.job_title].filter(Boolean).join(" — ")}</span>
                )}
                {c.phone_number && (
                  <a href={`tel:${c.phone_number.replace(/[^\d+]/g, "")}`} className={`inline-flex items-center gap-1.5 rounded hover:text-indigo-600 dark:hover:text-indigo-300 ${FOCUS}`}>
                    <Phone size={12} /><span dir="ltr">{c.phone_number}</span>
                  </a>
                )}
                {c.source && <span className="inline-flex items-center gap-1.5"><Sparkles size={12} />منبع آشنایی: {c.source}</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="rounded-2xl bg-amber-500/10 px-3.5 py-2 text-center">
              <div className="flex items-center justify-center gap-1.5 text-amber-600 dark:text-amber-300">
                <Star size={15} className="fill-current" />
                <span className="text-[17px] font-black leading-none">{scores.average === null || scores.average === undefined ? "—" : scores.average.toLocaleString("fa-IR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
              </div>
              <p className="mt-1 text-[10px] font-bold text-amber-700/70 dark:text-amber-200/60">
                {scores.count ? `${faNum(scores.count)} امتیاز` : "بدون امتیاز"}
              </p>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              title={`بروزرسانی — آخرین دریافت: ${faDate(data.generated_at)}`}
              aria-label="بروزرسانی"
              className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gray-900/[0.05] text-gray-600 transition-colors hover:bg-gray-900/[0.09] disabled:opacity-50 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-white/[0.09] ${FOCUS}`}
            >
              <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {latest && (
          <p className="mt-3.5 rounded-2xl bg-gray-50 px-3.5 py-2.5 text-[11.5px] font-medium leading-6 text-gray-600 dark:bg-white/[0.03] dark:text-gray-300">
            <span className="font-extrabold text-gray-800 dark:text-gray-100">آخرین امتیاز: {faNum(latest.score)} از ۵</span>
            {latest.by?.full_name ? ` از ${latest.by.full_name}` : ""} · {faDate(latest.created_at)}
            {latest.reason ? <><br />{latest.reason}</> : null}
          </p>
        )}

        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[11px] font-bold">
          {became ? (
            <button
              type="button"
              disabled={!became.task_id && !became.case_id}
              onClick={() => became.task_id ? onJump({ kind: "task", id: became.task_id, caseId: became.case_id ?? undefined }) : became.case_id && onJump({ kind: "case", id: became.case_id, caseId: became.case_id })}
              className={`inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-emerald-700 enabled:hover:bg-emerald-500/15 dark:text-emerald-300 ${FOCUS}`}
            >
              <Sparkles size={12} />
              بالفعل شد: {faDate(became.at)}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1.5 text-gray-500 dark:bg-white/[0.06] dark:text-gray-400">
              {c.is_potential ? "هنوز بالقوه است" : "زمان بالفعل‌شدن ثبت نشده است"}
            </span>
          )}
          <span className="text-gray-400">ثبت: {[c.created_by, faDate(c.created_at)].filter(Boolean).join(" · ")}</span>
        </div>

        {hasMore && (
          <>
            <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} className={`mt-3 flex items-center gap-1.5 rounded-lg text-[11px] font-extrabold text-indigo-600 dark:text-indigo-300 ${FOCUS}`}>
              <ChevronDown size={13} className={`transition-transform ${more ? "rotate-180" : ""}`} />
              {more ? "کمتر" : "اطلاعات تکمیلی مشتری"}
            </button>
            <AnimatePresence initial={false}>
              {more && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                  <div className="mt-3 grid gap-x-6 gap-y-3 rounded-2xl bg-gray-50 px-4 py-3.5 sm:grid-cols-2 dark:bg-white/[0.03]">
                    {c.address && <Meta label="نشانی"><span className="inline-flex items-start gap-1 whitespace-normal"><MapPin size={11} className="mt-1 shrink-0 text-gray-400" />{c.address}</span></Meta>}
                    {c.created_by && <Meta label="ثبت‌کننده"><span className="inline-flex items-center gap-1"><UserRound size={11} className="text-gray-400" />{c.created_by}</span></Meta>}
                    {c.description && <div className="sm:col-span-2"><p className="text-[10px] font-bold text-gray-400">توضیحات</p><p className="mt-0.5 whitespace-pre-line text-[11.5px] font-medium leading-6 text-gray-600 dark:text-gray-300">{c.description}</p></div>}
                    {caseResources.length > 0 && (
                      <div className="sm:col-span-2">
                        <p className="text-[10px] font-bold text-gray-400">منابع پرونده‌ها</p>
                        <div className="mt-1 flex flex-wrap gap-1.5">{caseResources.map((r) => <Chip key={r} className={NEUTRAL_CHIP}>{r}</Chip>)}</div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="پرونده‌ها" value={faNum(summary.cases_count)} icon={<FolderKanban size={15} />} tone="indigo" />
        <StatTile label="وظایف" value={faNum(summary.tasks_count)} icon={<ListChecks size={15} />} tone="emerald" />
        <StatTile label="سفارش‌های انبار" value={faNum(summary.order_tasks_count)} icon={<Receipt size={15} />} tone="amber" />
        <StatTile label="نظرات" value={faNum(summary.comments_count)} icon={<MessageCircle size={15} />} tone="indigo" />
      </div>

      {totalTasks > 0 && (
        <div className={`${CARD} px-5 py-4`}>
          <p className="mb-2.5 text-[11.5px] font-extrabold text-gray-500 dark:text-gray-400">وضعیت وظایف</p>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-white/[0.06]" role="img" aria-label={byStatus.map((s) => `${resultTone(s.status).label}: ${s.count}`).join("، ")}>
            {byStatus.map((s) => <span key={s.status} style={{ width: `${(s.count / totalTasks) * 100}%`, background: resultTone(s.status).color }} />)}
          </div>
          <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
            {byStatus.map((s) => (
              <li key={s.status} className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500 dark:text-gray-400">
                <span className="h-2 w-2 rounded-full" style={{ background: resultTone(s.status).color }} />
                {RESULT_TONE[s.status as keyof typeof RESULT_TONE]?.label ?? s.status}
                <span className="font-extrabold text-gray-800 dark:text-gray-100">{faNum(s.count)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
