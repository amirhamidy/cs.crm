"use client";

import { ArrowDownToLine, FileText, Image as ImageIcon, Paperclip } from "lucide-react";
import { resolveMediaUrl } from "@/lib/media";
import type { JourneyFile, JourneyTask } from "@/types/customerJourney";
import JourneyModalShell, { ModalEmpty } from "./JourneyModalShell";
import { Chip, MUTED } from "./JourneyParts";
import { fileKind, fmtDateTime, fmtNum, fmtSize, personText } from "./journeyUtils";

const TONE = "#3b82f6";

/** مودال ۳ — فایل‌ها و پیوست‌های همین وظیفه و مراحل آن. */
export default function JourneyFilesModal({ open, onClose, task, accent, files }: {
  open: boolean; onClose: () => void; task: JourneyTask; accent: string; files: JourneyFile[];
}) {
  const total = files.reduce((s, f) => s + (f.size || 0), 0);
  const subtitle = files.length ? `${fmtNum(files.length)} فایل · ${fmtSize(total)}` : "بدون فایل";

  return (
    <JourneyModalShell open={open} onClose={onClose} tone={TONE} icon={Paperclip} title="فایل‌ها و پیوست‌ها" subtitle={subtitle} task={task} accent={accent} maxWidth="max-w-[720px]">
      {!files.length ? <ModalEmpty icon={Paperclip} tone={TONE} text="فایلی برای این وظیفه ثبت نشده است" hint="پیوست‌های وظیفه و مراحل آن این‌جا نمایش داده می‌شود." /> : (
        <div className="grid gap-3 sm:grid-cols-2">
          {files.map((f) => {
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
                    {f.step_name && <Chip>{`مرحله ${f.step_name}`}</Chip>}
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
    </JourneyModalShell>
  );
}
