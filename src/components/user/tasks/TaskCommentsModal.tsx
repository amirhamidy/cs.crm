"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Backdrop } from "@/components/ui/Backdrop";
import { panelMotion } from "@/lib/motion";
import { createPortal } from "react-dom";
import { X, StickyNote, Send, Loader2, User, Layers, Building2, Clock } from "lucide-react";
import { tasksApi } from "@/lib/api";
import type { TaskComment } from "@/types/task";

interface TaskCommentsModalProps {
    isOpen: boolean;
    onClose: () => void;
    taskId: number;
    taskTitle?: string;
    departmentName?: string;
    stepName?: string;
}

function formatFaDateTime(iso?: string) {
    if (!iso) return "";
    try {
        return new Date(iso).toLocaleString("fa-IR", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return iso;
    }
}

export default function TaskCommentsModal({
    isOpen,
    onClose,
    taskId,
    taskTitle,
    departmentName,
    stepName,
}: TaskCommentsModalProps) {
    const [comments, setComments] = useState<TaskComment[]>([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [text, setText] = useState("");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        let active = true;
        setLoading(true);
        setError(null);
        tasksApi
            .comments(taskId)
            .then((data) => {
                if (active) setComments(Array.isArray(data) ? data : []);
            })
            .catch(() => {
                if (active) setError("خطا در دریافت یادداشت‌ها");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [isOpen, taskId]);

    const reduced = !!useReducedMotion();
    if (typeof document === "undefined") return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = text.trim();
        if (!trimmed || submitting) return;

        setSubmitting(true);
        setError(null);
        try {
            const created = await tasksApi.addComment(taskId, trimmed);
            setComments((prev) => [...prev, created].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)));
            setText("");
        } catch {
            setError("خطا در ثبت یادداشت. لطفاً دوباره تلاش کنید.");
        } finally {
            setSubmitting(false);
        }
    };

    return createPortal(
        <AnimatePresence>
        {isOpen && <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4" dir="rtl">
            <Backdrop onClick={onClose} />
            <m.div
                {...panelMotion(false, reduced)}
                role="dialog" aria-modal="true" aria-label="یادداشت‌های مرحله"
                className="relative flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-[1.7rem] border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#101827]"
            >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-white/[.06]">
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <StickyNote size={16} />
                            </span>
                            <h3 className="truncate text-sm font-extrabold text-gray-900 dark:text-white">
                                یادداشت‌های مرحله
                            </h3>
                        </div>
                        {taskTitle && (
                            <p className="mt-1 truncate text-xs font-bold text-gray-500 dark:text-gray-400">
                                {taskTitle}
                            </p>
                        )}
                        {(departmentName || stepName) && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                {departmentName && (
                                    <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                                        <Building2 size={10} />
                                        {departmentName}
                                    </span>
                                )}
                                {stepName && (
                                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
                                        <Layers size={10} />
                                        مرحله فعلی: {stepName}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                    <button
                        type="button"
                        aria-label="بستن یادداشت‌ها"
                        onClick={onClose}
                        className="rounded-xl p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-white/[.06]"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Form */}
                <form
                    onSubmit={handleSubmit}
                    className="border-b border-gray-100 bg-gray-50/60 p-4 dark:border-white/[.06] dark:bg-white/[.02]"
                >
                    <textarea
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        rows={3}
                        placeholder="یادداشت خود را برای این مرحله بنویسید..."
                        className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs text-gray-800 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-white/10 dark:bg-[#12141a] dark:text-gray-100"
                    />
                    {error && (
                        <p className="mt-1.5 text-[11px] font-bold text-red-500">{error}</p>
                    )}
                    <div className="mt-2.5 flex justify-end">
                        <button
                            type="submit"
                            disabled={submitting || !text.trim()}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {submitting ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : (
                                <Send size={14} />
                            )}
                            ثبت یادداشت
                        </button>
                    </div>
                </form>

                {/* Comments List */}
                <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                    {loading ? (
                        <div className="flex items-center justify-center py-8 text-xs font-bold text-gray-400">
                            <Loader2 size={16} className="ml-2 animate-spin" />
                            در حال بارگذاری یادداشت‌ها...
                        </div>
                    ) : comments.length === 0 ? (
                        <div className="py-8 text-center text-xs font-bold text-gray-400">
                            هنوز یادداشتی برای این تسک ثبت نشده است.
                        </div>
                    ) : (
                        comments.map((c) => (
                            <div
                                key={c.id}
                                className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-white/[.06] dark:bg-white/[.03]"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-500 dark:text-gray-400">
                                    <span className="inline-flex items-center gap-1 font-extrabold text-gray-700 dark:text-gray-200">
                                        <User size={11} />
                                        {c.user_name || "کاربر"}
                                    </span>
                                    <span className="inline-flex items-center gap-1">
                                        <Clock size={10} />
                                        {formatFaDateTime(c.created_at)}
                                    </span>
                                </div>
                                {(c.department_name || c.step_name) && (
                                    <div className="mt-1.5 flex flex-wrap gap-1">
                                        {c.department_name && (
                                            <span className="rounded-md bg-gray-200/70 px-1.5 py-0.5 text-[9.5px] font-bold text-gray-600 dark:bg-white/[.06] dark:text-gray-300">
                                                {c.department_name}
                                            </span>
                                        )}
                                        {c.step_name && (
                                            <span className="rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-700 dark:text-amber-400">
                                                {c.step_name}
                                            </span>
                                        )}
                                    </div>
                                )}
                                <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-gray-800 dark:text-gray-200">
                                    {c.text}
                                </p>
                            </div>
                        ))
                    )}
                </div>
            </m.div>
        </div>}
        </AnimatePresence>,
        document.body
    );
}
