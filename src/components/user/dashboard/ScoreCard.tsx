"use client";

import { useCallback, type ReactNode } from "react";
import Link from "next/link";
import { Award, Star, TrendingDown } from "lucide-react";
import { accountsApi } from "@/lib/api";
import { scoreApi } from "@/lib/api/score";
import { useAuthStore } from "@/store/authStore";
import ScoreBar, { scoreTier } from "@/components/scores/ScoreBar";
import {
    fa,
    formatDateTime,
    SignedAmount,
    Status,
    useScoreData,
} from "@/components/scores/shared";

const RECENT_SIZE = 5;

interface ScoreCardProps {
    employeeName?: string;
}

export default function ScoreCard({ employeeName }: ScoreCardProps) {
    const username = useAuthStore((state) => state.username);
    const load = useCallback(
        () =>
            username
                ? accountsApi.employees.byUsername(username)
                : Promise.resolve(null),
        [username],
    );
    const me = useScoreData(load, 0);
    const displayName = employeeName || me.data?.full_name || me.data?.username;

    return (
        <div
            className="flex flex-col gap-4 rounded-2xl border border-black/[0.06] bg-[#fafafa] p-5 text-gray-900 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-white"
            dir="rtl"
        >
            <div className="flex items-center justify-between">
                <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="text-[13px] font-extrabold">امتیاز عملکرد</p>
                    {displayName && (
                        <p className="truncate text-[11.5px] text-gray-400 dark:text-gray-500">
                            {displayName}
                        </p>
                    )}
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-yellow-500/10">
                    <Star size={16} fill="#facc15" strokeWidth={0} />
                </div>
            </div>

            <div className="text-[12px]">
                <Status state={me}>
                    {me.data ? (
                        <MyScore employeeId={me.data.id} />
                    ) : (
                        <p className="py-6 text-center text-gray-500">
                            پروفایل کارمندی برای این کاربر پیدا نشد.
                        </p>
                    )}
                </Status>
            </div>
        </div>
    );
}

function MyScore({ employeeId }: { employeeId: number }) {
    const load = useCallback(
        (signal: AbortSignal) => scoreApi.current(employeeId, signal),
        [employeeId],
    );
    const current = useScoreData(load, 0);
    const data = current.data;

    return (
        <Status state={current}>
            {data && (
                <div className="flex flex-col gap-4">
                    <div className="flex items-end gap-3">
                        <span
                            className="text-[22px] font-black leading-none"
                            style={{ color: scoreTier(data.score).color }}
                        >
                            {fa(data.score)}
                        </span>
                        <div className="flex flex-col gap-1">
                            <span
                                className="rounded-lg bg-black/[0.04] px-2 py-0.5 text-[11px] font-bold dark:bg-white/[0.06]"
                                style={{ color: scoreTier(data.score).color }}
                            >
                                {scoreTier(data.score).label}
                            </span>
                            <span className="text-[10.5px] text-gray-400 dark:text-gray-500">
                                امتیاز پایه ماه: ۱۰۰
                            </span>
                        </div>
                    </div>

                    <ScoreBar score={data.score} />

                    <div className="grid grid-cols-2 gap-2">
                        <StatChip
                            icon={<Award size={12} />}
                            label="افزایش ماه جاری"
                            value={data.total_added}
                            tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        />
                        <StatChip
                            icon={<TrendingDown size={12} />}
                            label="کسر ماه جاری"
                            value={data.total_deducted}
                            tone="bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        />
                    </div>

                    <Recent
                        employeeId={employeeId}
                        year={data.year}
                        month={data.month}
                    />
                </div>
            )}
        </Status>
    );
}

function Recent({
    employeeId,
    year,
    month,
}: {
    employeeId: number;
    year: number;
    month: number;
}) {
    const load = useCallback(
        (signal: AbortSignal) =>
            scoreApi.history(
                employeeId,
                { year, month, page_size: RECENT_SIZE },
                signal,
            ),
        [employeeId, year, month],
    );
    const history = useScoreData(load, 0);
    const rows = history.data?.results ?? [];

    return (
        <div className="flex flex-col gap-2.5 border-t border-black/[0.05] pt-3 dark:border-white/[0.05]">
            <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold">آخرین تغییرات ماه جاری</p>
                <Link
                    href="/user/my-score"
                    className="text-[11px] font-bold text-indigo-500 hover:underline"
                >
                    همه‌ی تغییرات
                    {history.data ? ` (${fa(history.data.count)})` : ""}
                </Link>
            </div>

            <Status state={history}>
                {rows.length === 0 ? (
                    <p className="rounded-xl bg-emerald-500/5 px-3 py-2.5 text-center text-[10.5px] text-gray-400">
                        تغییری در امتیاز ثبت نشده است.
                    </p>
                ) : (
                    <ul className="flex flex-col gap-2">
                        {rows.map((item) => (
                            <li
                                key={item.id}
                                className="rounded-xl border border-black/[0.05] px-3 py-2.5 dark:border-white/[0.05]"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <p className="min-w-0 flex-1 break-words text-[10.5px] leading-5 text-gray-600 dark:text-gray-400">
                                        {item.reason || "—"}
                                    </p>
                                    <span className="text-[11px]">
                                        <SignedAmount
                                            action={item.action}
                                            amount={item.amount}
                                        />
                                    </span>
                                </div>
                                <p className="mt-1.5 text-[9.5px] text-gray-400 dark:text-gray-500">
                                    {formatDateTime(item.created_at)}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
            </Status>
        </div>
    );
}

function StatChip({
    icon,
    label,
    value,
    tone,
}: {
    icon: ReactNode;
    label: string;
    value: number;
    tone: string;
}) {
    return (
        <div className={`flex flex-col gap-1 rounded-xl px-3 py-2.5 ${tone}`}>
            <div className="flex items-center gap-1.5">
                {icon}
                <span className="text-[10.5px] font-semibold">{label}</span>
            </div>
            <span className="text-[16px] font-extrabold">{fa(value)}</span>
        </div>
    );
}
