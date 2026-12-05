"use client";

import { Paperclip, ExternalLink } from "lucide-react";
import { resolveMediaUrl } from "@/lib/media";

interface Attachment {
    id?: number | string;
    file: string;
    original_file_name?: string | null;
    file_name?: string | null;
    uploaded_by_username?: string | null;
}
interface AttachmentLog {
    action?: string;
    note?: string | null;
    attachments?: unknown[] | null;
}

// Transfers own their files through a step log, not through the task's attachments.
export function collectTaskFiles(attachments?: unknown[] | null, logs: AttachmentLog[] = []) {
    const files = new Map<string, { attachment: Attachment; note?: string }>();
    function add(raw: unknown, note?: string) {
        if (!raw || typeof raw !== "object") return;
        const file = raw as Attachment;
        if (typeof file.file !== "string" || !file.file.trim()) return;
        const key = file.id == null ? file.file : String(file.id);
        files.set(key, { attachment: file, note: note || files.get(key)?.note });
    }
    attachments?.forEach(file => add(file));
    for (const log of logs) {
        if (log.action === "transferred") log.attachments?.forEach(file => add(file, log.note?.trim()));
    }
    return [...files.values()];
}

export default function TaskFileButtons({ attachments, logs }: { attachments?: unknown[] | null; logs?: AttachmentLog[] }) {
    const items = collectTaskFiles(attachments, logs);
    if (!items.length) return null;
    return (
        <section className="mb-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-3">
            <h4 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-indigo-500"><Paperclip size={12} />فایل‌های وظیفه</h4>
            <div className="space-y-2">
                {items.map(({ attachment: a, note }) => (
                    <div key={a.id ?? a.file}>
                        <a href={resolveMediaUrl(a.file)} target="_blank" rel="noopener noreferrer" title={a.uploaded_by_username ?? undefined} className="inline-flex max-w-full items-center gap-1.5 rounded-xl bg-indigo-500/10 px-2.5 py-2 text-[11px] font-bold text-indigo-500 hover:bg-indigo-500/20">
                            <ExternalLink size={12} className="shrink-0" />
                            <span className="truncate">{a.original_file_name || a.file_name || "مشاهده فایل"}</span>
                        </a>
                        {note && <p className="mt-1 whitespace-pre-wrap break-words text-[11px] text-gray-500 dark:text-gray-400"><strong>توضیح انتقال: </strong>{note}</p>}
                    </div>
                ))}
            </div>
        </section>
    );
}
