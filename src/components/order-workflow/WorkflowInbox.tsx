"use client";
import CreatedAtFooter from "@/components/ui/CreatedAtFooter";
import { ChevronLeft, Inbox } from "lucide-react";
import type { OrderWorkflowListItem } from "@/types/orderWorkflow";

const number = (value: number) => value.toLocaleString("fa-IR");
export default function WorkflowInbox({ rows, loading, open, tone }: {rows: OrderWorkflowListItem[]; loading:boolean; open:(id:number)=>void; tone: Record<OrderWorkflowListItem['status'],string>}) {
  return <section aria-busy={loading} className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:border-white/10 dark:bg-gray-900">
    <header className="flex items-center gap-3 border-b border-gray-100 px-5 py-4 dark:border-white/10"><Inbox size={18} className="text-indigo-500"/><h2 className="text-[13px] font-bold">صندوق سفارش‌ها</h2>{!loading && <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-bold dark:bg-white/10">{number(rows.length)}</span>}</header>
    {loading ? <div role="status" className="space-y-4 p-5"><span className="sr-only">در حال دریافت سفارش‌ها</span>{[1,2,3].map(i=><div key={i} className="h-14 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5"/>)}</div> : !rows.length ? <div className="px-5 py-12 text-center"><Inbox className="mx-auto mb-3 text-gray-400"/><h3 className="text-sm font-bold">سفارشی برای نمایش نیست</h3><p className="mt-2 text-xs text-gray-500">وضعیت، مرحله یا عبارت جست‌وجو را تغییر دهید.</p></div> : <ul className="divide-y divide-gray-100 dark:divide-white/10">{rows.map(row=><li key={row.id}><button type="button" onClick={()=>open(row.id)} className="group grid w-full items-center gap-3 px-4 py-3 text-right transition hover:bg-indigo-50/60 focus-visible:outline-indigo-500 dark:hover:bg-indigo-500/10 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto_auto]">
      <span className="min-w-0"><strong className="block truncate text-[13px] font-bold text-gray-900 dark:text-white">{row.customer_name || row.task_title || 'سفارش'}</strong><span className="mt-1 block truncate text-[11px] text-gray-500 dark:text-gray-400">فرایند {number(row.id)}{row.customer_order ? ` · سفارش پرتال ${number(row.customer_order)}` : ` · تسک ${number(row.task)}`}</span></span>
      <span className="min-w-0"><span className="block text-[12px] font-semibold">{row.stage_display}</span>{row.department && <span className="mt-1 block truncate text-xs text-gray-500 dark:text-gray-400">{row.department}</span>}{row.available_actions.length > 0 && <span className="mt-1.5 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">نیاز به اقدام شما</span>}</span>
      <span className="flex items-center justify-between gap-2"><span className={`rounded-full px-2 py-1 text-[10.5px] font-bold ${tone[row.status]}`}>{row.status_display}</span><span className="text-xs text-indigo-600 sm:hidden">مشاهدهٔ جزئیات ←</span></span><ChevronLeft size={16} className="hidden text-gray-400 group-hover:text-indigo-600 sm:block"/>
      <CreatedAtFooter value={row.created_at} />
    </button></li>)}</ul>}
  </section>;
}
