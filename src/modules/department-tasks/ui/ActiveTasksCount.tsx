"use client";

import { useEffect, useState } from "react";
import { ListChecks } from "lucide-react";
import { fetchAllTasks } from "@/lib/api";
import type { Department } from "@/modules/departments";
import type { Task } from "../api/types";
import { ACTIVE_EXCLUDED } from "./StageTasksSlot";

export default function ActiveTasksCount({ department }: { department: Department }) {
    const [n, setN] = useState(0);
    useEffect(() => {
        let alive = true;
        const ids = new Set((department.stages ?? []).map((s) => String(s.id)));
        fetchAllTasks()
            .then((all) => {
                if (!alive) return;
                setN((all as unknown as Task[]).filter((t) => {
                    const sid = typeof t.current_step === "object" ? String((t.current_step as { id?: unknown })?.id ?? "") : String(t.current_step ?? "");
                    return ids.has(sid) && !ACTIVE_EXCLUDED.includes(String(t.status ?? "").toLowerCase());
                }).length);
            })
            .catch(() => alive && setN(0));
        return () => { alive = false; };
    }, [department]);
    return <span className="flex items-center gap-1"><ListChecks size={9} />{n} تسک فعال</span>;
}
