"use client";

import { useState } from "react";
import { ArrowDownToLine, FileText, Image as ImageIcon } from "lucide-react";
import type { JourneyFile } from "./journeyView";
import { Chip, MUTED } from "./JourneyParts";
import { fileKind, fmtDateTime, personText } from "./journeyUtils";

export function previewKind(file: JourneyFile) {
  const extension = /\.([\da-z]+)$/i.exec(file.name)?.[1] ?? /\.([\da-z]+)$/i.exec(file.url.split(/[?#]/)[0])?.[1];
  return fileKind(extension);
}

export function JourneyFileCard({ file: f, inTask = false }: { file: JourneyFile; inTask?: boolean }) {
  const k = previewKind(f);
  const [failed, setFailed] = useState<string>();
  const image = k.label === "تصویر";
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white dark:border-white/[0.06] dark:bg-white/[0.025]">
      <div className="flex h-28 items-center justify-center overflow-hidden" style={{ backgroundColor: `${k.color}10` }}>
        {image && failed !== f.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={f.url} alt={f.name || "پیش‌نمایش فایل"} loading="lazy" onError={() => setFailed(f.url)} className="h-full w-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1" style={{ color: k.color }}>
            {image ? <ImageIcon size={26} /> : <FileText size={26} />}
            <span className="text-[11px] font-extrabold">{k.label}</span>
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <a href={f.url} target="_blank" rel="noopener noreferrer" download className="truncate text-[12px] font-extrabold text-gray-800 hover:underline dark:text-gray-100" title={f.name}><bdi>{f.name || `فایل #${f.id}`}</bdi></a>
        <div className={`text-[10.5px] ${MUTED}`}>{fmtDateTime(f.uploaded_at)}</div>
        <div className={`text-[10.5px] ${MUTED}`}>توسط {personText(f.uploaded_by)}</div>
        <div className="flex flex-wrap gap-1 break-words">
          {!inTask && <Chip>{`پرونده: ${f.case_title || f.case_id}`}</Chip>}
          {!inTask && f.task_title && <Chip color="#6366f1">{f.task_title}</Chip>}
          {f.step_name && <Chip>{`مرحله ${f.step_name}`}</Chip>}
          <Chip>{f.kind_display}</Chip>
        </div>
        <a href={f.url} target="_blank" rel="noopener noreferrer" download className="mt-auto flex items-center justify-center gap-1.5 rounded-xl bg-indigo-500/10 py-2 text-[11.5px] font-extrabold text-indigo-600 transition-colors hover:bg-indigo-600 hover:text-white dark:text-indigo-300">
          <ArrowDownToLine size={13} />دریافت فایل
        </a>
      </div>
    </article>
  );
}

export function JourneyFilesTable({ files }: { files: JourneyFile[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-100 dark:border-white/[0.06]">
      <table className="w-full min-w-[720px] text-right text-[11.5px] leading-6 text-gray-700 dark:text-gray-200">
        <thead className="bg-slate-900/5 dark:bg-white/5">
          <tr>{["نام فایل", "نوع", "آپلودکننده", "تاریخ بارگذاری", "پرونده", "وظیفه / سفارش"].map(label => <th scope="col" key={label} className="p-3">{label}</th>)}</tr>
        </thead>
        <tbody>
          {files.map(f => (
            <tr key={f.id} className="border-t border-gray-100 align-top dark:border-white/[0.06] [&>td]:p-3">
              <td><a href={f.url} target="_blank" rel="noopener noreferrer" download className="font-bold text-indigo-600 hover:underline dark:text-indigo-300 [overflow-wrap:anywhere]"><bdi>{f.name || `فایل #${f.id}`}</bdi></a></td>
              <td>{f.kind_display}</td><td>{personText(f.uploaded_by)}</td>
              <td>{fmtDateTime(f.uploaded_at)}</td><td>{f.case_title || f.case_id}</td>
              <td>{f.task_title || "—"}{f.step_name && <div className={MUTED}>مرحله: {f.step_name}</div>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
