"use client";

import { useState } from "react";
import ReportView from "@/components/admin/production/machine/ReportView";
import ActivityView from "@/components/admin/production/machine/ActivityView";
import LogCheckView from "@/components/admin/production/machine/LogCheckView";
import MoldsView from "@/components/admin/production/machine/MoldsView";
import DevicesView from "@/components/admin/production/machine/DevicesView";

const VIEWS = [
    { id: "report", label: "گزارش کارکرد", C: ReportView },
    { id: "activity", label: "فعالیت روزانه", C: ActivityView },
    { id: "check", label: "مقایسه با سوابق", C: LogCheckView },
    { id: "molds", label: "قالب و تعویض", C: MoldsView },
    { id: "devices", label: "اتصال دستگاه", C: DevicesView },
] as const;

export default function MachineReportPage() {
    const [view, setView] = useState<(typeof VIEWS)[number]["id"]>("report");
    const Active = VIEWS.find((v) => v.id === view)!.C;
    return (
        <div className="space-y-4" dir="rtl">
            <div className="flex flex-wrap gap-2 rounded-[1.6rem] border border-gray-100 bg-white p-2 shadow-sm dark:border-white/[0.08] dark:bg-[#111827]">
                {VIEWS.map((v) => (
                    <button key={v.id} onClick={() => setView(v.id)}
                        className={`rounded-full px-4 py-2 text-[12px] font-extrabold transition ${view === v.id ? "bg-indigo-600 text-white" : "bg-gray-50 text-gray-500 hover:bg-gray-100 dark:bg-white/[0.05] dark:text-gray-300"}`}>
                        {v.label}
                    </button>
                ))}
            </div>
            <Active />
        </div>
    );
}
