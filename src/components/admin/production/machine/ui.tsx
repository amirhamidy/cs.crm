"use client";
import type { ReactNode } from "react";
import { CARD } from "@/components/ui/ds";
import { INPUT_CLS, JalaliDatePicker, NiceSelect, TimeField } from "@/components/admin/production/shared";

export const INPUT = INPUT_CLS.replace("w-full ", "");
export const BTN = "h-[52px] rounded-full bg-indigo-600 px-6 text-[13px] font-extrabold text-white transition hover:bg-indigo-700 disabled:opacity-50";
export const BTN2 = "h-[52px] rounded-full bg-gray-100 px-6 text-[13px] font-bold text-gray-600 transition-colors hover:bg-gray-200 disabled:opacity-50 dark:bg-white/[0.05] dark:text-gray-300 dark:hover:bg-white/[0.08]";

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="flex flex-col gap-1.5 text-[11.5px] font-bold text-gray-500">{label}{children}</label>
);
export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`${CARD} p-4 ${className}`}>{children}</div>
);
export const Estimate = () => (
  <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[9.5px] font-extrabold text-amber-600">تخمینی</span>
);
export const Note = ({ children }: { children: ReactNode }) => (
  <p className="rounded-2xl bg-amber-50 px-3 py-2 text-[10.5px] font-semibold leading-6 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">{children}</p>
);
export const Stat = ({ label, value, est }: { label: string; value: ReactNode; est?: boolean }) => (
  <div className="rounded-[1.4rem] bg-gray-50 p-4 dark:bg-white/[0.04]">
    <div className="flex items-center gap-1 text-[10px] font-bold text-gray-400">{label}{est && <Estimate />}</div>
    <div className="mt-1 text-[15px] font-extrabold text-gray-900 dark:text-white">{value}</div>
  </div>
);
export const DateField = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <div className="min-w-[170px]"><JalaliDatePicker label={label} value={value} onChange={onChange} /></div>
);
export const SelectField = ({ label, options, value, onChange, placeholder = "انتخاب…", width = "min-w-[200px]" }: {
  label: string; options: { id: number; label: string }[]; value: string; onChange: (v: string) => void; placeholder?: string; width?: string;
}) => (
  <div className={width}>
    <NiceSelect label={label} options={options} value={value ? Number(value) : null}
      onChange={(id) => onChange(id === null ? "" : String(id))} placeholder={placeholder} emptyText="موردی یافت نشد" />
  </div>
);
/** value: "YYYY-MM-DDTHH:mm" */
export const DateTimeField = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => {
  const [d, t = ""] = value.split("T");
  const set = (nd: string, nt: string) => onChange(nd ? `${nd}T${nt || "00:00"}` : "");
  return (
    <div className="flex items-end gap-2">
      <div className="min-w-[170px]"><JalaliDatePicker label={label} value={d} onChange={(v) => set(v, t)} /></div>
      <div className="w-[120px]"><TimeField label="ساعت" value={t} onChange={(v) => set(d || "", v)} /></div>
    </div>
  );
};
export const Table = ({ head, children }: { head: string[]; children: ReactNode }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-right text-[11.5px]" dir="rtl">
      <thead><tr className="border-b border-gray-100 text-[10.5px] text-gray-400 dark:border-white/10">
        {head.map((h) => <th key={h} className="whitespace-nowrap px-2 py-2 font-bold">{h}</th>)}
      </tr></thead>
      <tbody className="font-semibold text-gray-700 dark:text-gray-200 [&_td]:whitespace-nowrap [&_td]:px-2 [&_td]:py-2 [&_tr]:border-b [&_tr]:border-gray-50 dark:[&_tr]:border-white/5">{children}</tbody>
    </table>
  </div>
);
export const Loading = () => <p className="p-6 text-center text-[12px] font-bold text-gray-400">در حال دریافت…</p>;
