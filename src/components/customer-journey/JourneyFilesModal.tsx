"use client";

import { Paperclip } from "lucide-react";
import type { JourneyFile, JourneyTask } from "./journeyView";
import JourneyModalShell, { ModalEmpty } from "./JourneyModalShell";
import { JourneyFileCard } from "./JourneyFileViews";
import { fmtNum } from "./journeyUtils";

const TONE = "#3b82f6";

export default function JourneyFilesModal({ open, onClose, task, accent, files }: {
  open: boolean; onClose: () => void; task: JourneyTask; accent: string; files: JourneyFile[];
}) {
  const subtitle = files.length ? `${fmtNum(files.length)} فایل` : "بدون فایل";
  return (
    <JourneyModalShell open={open} onClose={onClose} tone={TONE} icon={Paperclip} title="فایل‌ها و پیوست‌ها" subtitle={subtitle} task={task} accent={accent} maxWidth="max-w-[720px]">
      {!files.length ? <ModalEmpty icon={Paperclip} tone={TONE} text="فایلی برای این وظیفه ثبت نشده است" hint="پیوست‌های وظیفه و مراحل آن این‌جا نمایش داده می‌شود." /> : (
        <div className="grid gap-3 sm:grid-cols-2">
          {files.map(file => <JourneyFileCard key={file.id} file={file} inTask />)}
        </div>
      )}
    </JourneyModalShell>
  );
}
