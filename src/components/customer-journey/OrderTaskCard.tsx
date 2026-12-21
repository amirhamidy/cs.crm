"use client";

import { useState } from "react";
import { Boxes, CalendarDays, Receipt, UserRound, Warehouse } from "lucide-react";
import type { JourneyOrderTask } from "@/types/customerJourney";
import { faDate, faNum, fileUrl, nameOf } from "./format";
import { Chip, FileChip, Meta, NEUTRAL_CHIP } from "./ui";

const ORDER_TONE = (status: string) => {
  const s = (status || "").toLowerCase();
  if (["completed", "done", "finished", "delivered"].includes(s)) return { color: "#10b981", chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" };
  if (["cancelled", "canceled", "rejected"].includes(s)) return { color: "#ef4444", chip: "bg-red-500/10 text-red-600 dark:text-red-300" };
  return { color: "#f59e0b", chip: "bg-amber-500/10 text-amber-600 dark:text-amber-300" };
};

/** شکل items در راهنما مشخص نیست؛ نام و تعداد از چند کلید رایج خوانده می‌شود. */
function itemRows(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  return raw.map((r: any, i) => {
    const name = nameOf(r?.product_name ?? r?.product ?? r?.name ?? r?.title ?? "");
    const qty = r?.quantity ?? r?.count ?? r?.qty ?? r?.amount;
    return { key: String(r?.id ?? i), name: name || `قلم ${i + 1}`, qty: qty === undefined || qty === null ? null : faNum(qty) };
  });
}

export default function OrderTaskCard({ order, highlighted }: { order: JourneyOrderTask; highlighted?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const tone = ORDER_TONE(order.status);
  const items = itemRows(order.items);
  const warehouse = nameOf(order.warehouse);

  return (
    <article
      id={`order-${order.id}`}
      className={`relative overflow-hidden rounded-[1.8rem] border bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.035)] dark:bg-[#111a2d] dark:shadow-none ${highlighted ? "border-teal-400 ring-4 ring-teal-500/20" : "border-gray-100 dark:border-white/[0.07]"}`}
    >
      <div className="absolute inset-y-0 right-0 w-1" style={{ background: `linear-gradient(180deg, ${tone.color}, ${tone.color}45)` }} />

      <div className="flex flex-wrap items-center gap-1.5 pr-1">
        <Chip className="bg-sky-500/10 text-sky-600 dark:text-sky-300" icon={<Receipt size={11} />}>سفارش انبار</Chip>
        <Chip className={tone.chip}>{order.status_display || order.status}</Chip>
        {warehouse && <Chip className={NEUTRAL_CHIP} icon={<Warehouse size={11} />}>{warehouse}</Chip>}
      </div>

      <h4 className="mt-2.5 pr-1 text-[14px] font-extrabold leading-6 text-gray-900 dark:text-white">{order.title || "سفارش بدون عنوان"}</h4>

      <div className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl bg-gray-50 px-3.5 py-3 sm:grid-cols-4 dark:bg-white/[0.03]">
        <Meta label="ثبت توسط"><span className="inline-flex items-center gap-1"><UserRound size={11} className="text-gray-400" />{order.created_by || "—"}</span></Meta>
        <Meta label="تاریخ ثبت"><span className="inline-flex items-center gap-1"><CalendarDays size={11} className="text-gray-400" />{faDate(order.created_at)}</span></Meta>
        <Meta label="انجام‌دهنده">{order.performed_by || "—"}</Meta>
        <Meta label="مهلت">{order.deadline ? faDate(order.deadline) : "بدون مهلت"}</Meta>
      </div>

      {(items.length > 0 || order.total_amount !== null) && (
        <div className="mt-3 rounded-2xl border border-gray-100 dark:border-white/[0.06]">
          {items.length > 0 && (
            <ul className="divide-y divide-gray-100 dark:divide-white/[0.05]">
              {items.map((it) => (
                <li key={it.key} className="flex items-center justify-between gap-3 px-3.5 py-2 text-[11.5px]">
                  <span className="flex min-w-0 items-center gap-1.5 font-bold text-gray-700 dark:text-gray-200"><Boxes size={12} className="shrink-0 text-gray-400" /><span className="truncate">{it.name}</span></span>
                  {it.qty && <span className="shrink-0 font-extrabold text-gray-500 dark:text-gray-400">{it.qty}</span>}
                </li>
              ))}
            </ul>
          )}
          {order.total_amount !== null && order.total_amount !== undefined && (
            <div className="flex items-center justify-between gap-3 rounded-b-2xl bg-gray-50 px-3.5 py-2.5 dark:bg-white/[0.03]">
              <span className="text-[11px] font-bold text-gray-500">مبلغ کل</span>
              <span className="text-[13px] font-black text-gray-900 dark:text-white">{faNum(order.total_amount)}</span>
            </div>
          )}
        </div>
      )}

      {order.attachments?.some((f) => f.url || f.note) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="text-[11px] font-bold text-indigo-500">اقدام‌ها و پیوست‌های سفارش {expanded ? '−' : '+'}</button>
          {expanded && order.attachments.map((f) => f.url ? (
            <FileChip key={f.id} href={fileUrl({ url: f.url })} label={f.note || "پیوست سفارش"} sub={[f.performed_by, faDate(f.created_at)].filter(Boolean).join(" · ")} />
          ) : f.note ? (
            <span key={f.id} className="break-words text-[11px] text-gray-600 dark:text-gray-300">{[f.note, f.performed_by, faDate(f.created_at)].filter(Boolean).join(" · ")}</span>
          ) : null)}
        </div>
      )}
    </article>
  );
}
