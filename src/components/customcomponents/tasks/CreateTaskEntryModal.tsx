"use client";

import { useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ClipboardList, FilePlus2, Sparkles, ChevronLeft } from "lucide-react";
import CreateTaskFromScratchModal from "./CreateTaskFromScratchModal";

interface Props {
    open: boolean;
    onClose: () => void;
    onSuccess: () => void;
    /** مودال فعلی «ثبت وظیفه» (با پرونده‌ی موجود) */
    renderExisting: (onClose: () => void) => ReactNode;
}

type Mode = "choose" | "existing" | "scratch";

export default function CreateTaskEntryModal({ open, onClose, onSuccess, renderExisting }: Props) {
    const [mode, setMode] = useState<Mode>("choose");

    const close = () => { setMode("choose"); onClose(); };

    if (!open) return null;
    if (mode === "existing") return <>{renderExisting(close)}</>;
    if (mode === "scratch") return <CreateTaskFromScratchModal onClose={close} onSuccess={onSuccess} />;

    const options = [
        {
            key: "existing" as const,
            icon: <ClipboardList size={20} />,
            title: "ثبت وظیفه",
            text: "مشتری و پرونده قبلاً ثبت شده‌اند؛ فقط وظیفه را برای آن‌ها بساز.",
            tone: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
        },
        {
            key: "scratch" as const,
            icon: <Sparkles size={20} />,
            title: "ثبت وظیفه از صفر",
            text: "مشتری جدید، پرونده و وظیفه را یکجا و مرحله‌به‌مرحله ثبت کن.",
            tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
        },
    ];

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center px-4"
                style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(3px)" }}
                onClick={close}
            >
                <motion.div
                    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                    onClick={(e) => e.stopPropagation()} dir="rtl"
                    className="w-full max-w-md overflow-hidden rounded-[2rem] border border-gray-100 bg-white p-8 shadow-sm dark:border-white/[0.06] dark:bg-[#0f172a]"
                >
                    <div className="mb-6 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-500/10">
                                <FilePlus2 size={15} className="text-blue-500" />
                            </div>
                            <div>
                                <h3 className="text-[14px] font-extrabold text-gray-900 dark:text-white">ایجاد وظیفه</h3>
                                <p className="mt-0.5 text-[11px] text-gray-400">از کجا شروع کنیم؟</p>
                            </div>
                        </div>
                        <button type="button" onClick={close}
                            className="flex h-8 w-8 items-center justify-center rounded-xl bg-gray-100 text-gray-400 transition-colors hover:text-gray-600 dark:bg-white/[0.05] dark:hover:text-gray-300"
                        >
                            <X size={15} />
                        </button>
                    </div>

                    <div className="flex flex-col gap-3">
                        {options.map((o) => (
                            <motion.button key={o.key} type="button" whileTap={{ scale: 0.98 }} onClick={() => setMode(o.key)}
                                className="group flex cursor-pointer items-center gap-3.5 rounded-2xl border border-gray-100 bg-gray-50 p-4 text-right transition-all hover:border-blue-300 hover:bg-blue-50/40 dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:border-blue-500/40"
                            >
                                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${o.tone}`}>{o.icon}</span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-[13px] font-extrabold text-gray-900 dark:text-white">{o.title}</span>
                                    <span className="mt-1 block text-[11.5px] leading-5 text-gray-400">{o.text}</span>
                                </span>
                                <ChevronLeft size={16} className="shrink-0 text-gray-300 transition-transform group-hover:-translate-x-1" />
                            </motion.button>
                        ))}
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
