"use client";

import { useEffect, useState } from "react";
import { Archive } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/components/ui/Pagination";
import InternalTaskArchiveCard from "@/components/user/Internaltasks/InternalTaskArchiveCard";
import TicketBoardSkeleton from "@/components/user/Internaltasks/TicketBoardSkeleton";
import { usePaginatedList } from "@/hooks/usePaginatedList";
import { internalTasksApi } from "@/lib/api";
import { toPersianDigits } from "@/lib/jalali";

export default function TicketArchivePage() {
    const list = usePaginatedList(internalTasksApi.archive, { pageSize: 12, scrollTop: true });
    const [routineIds, setRoutineIds] = useState(new Set<number>());

    useEffect(() => {
        let active = true;
        internalTasksApi.routinesAll().then(rows => {
            if (active) setRoutineIds(new Set(rows.map(row => row.task)));
        }).catch(() => { /* Routine badges are optional. */ });
        return () => { active = false; };
    }, []);

    return (
        <div dir="rtl" className="flex flex-col gap-5">
            <PageHeader
                icon={Archive}
                title="بایگانی درخواست‌های داخلی"
                subtitle={`درخواست‌های داخلی و روتین‌هایی که انجام یا لغو شده‌اند. مجموع: ${toPersianDigits(list.count)} مورد`}
                search={{ value: list.search, onChange: list.setSearch, placeholder: "جستجو بر اساس عنوان، شماره یا نام فرد" }}
            />
            {!!list.error && (
                <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl bg-red-500/5 px-4 py-3 text-xs font-bold text-red-500">
                    دریافت بایگانی با خطا مواجه شد.
                    <button type="button" onClick={() => void list.refetch()}>تلاش مجدد</button>
                </div>
            )}
            {list.data.length ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {list.data.map((task, index) => (
                        <InternalTaskArchiveCard key={task.id} task={task} index={index}
                            isRoutine={routineIds.has(task.task_id)} showHistory />
                    ))}
                </div>
            ) : list.loading ? <TicketBoardSkeleton count={5} /> : !list.error && (
                <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-gray-200 text-xs text-gray-500 dark:border-white/[0.07] dark:text-gray-400">
                    <Archive size={28} />
                    {list.search.trim() ? "نتیجه‌ای برای این جستجو پیدا نشد." : "هنوز موردی در بایگانی ثبت نشده است."}
                </div>
            )}
            {list.totalPages > 1 && <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} />}
        </div>
    );
}
