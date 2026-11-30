"use client";

import { useMemo } from "react";
import * as Lucide from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { adminMenuItems, userMenuItems, type MenuItem } from "@/config/menu";
import { moduleManifests } from "@/generated/modules";

const icons = Lucide as unknown as Record<string, LucideIcon>;

export function useMenuItems() {
    const userType = useAuthStore((s) => s.userType);
    return useMemo(() => {
        const role = userType === 1 ? "admin" : "user";
        const base: MenuItem[] = role === "admin" ? adminMenuItems : userMenuItems;
        const seen = new Set(base.map((i) => i.href.replace(/\/$/, "")));
        const extra: MenuItem[] = [];
        for (const m of moduleManifests) {
            for (const e of m.menu ?? []) {
                if (e.role !== role) continue;
                const key = e.href.replace(/\/$/, "");
                if (seen.has(key)) continue;
                seen.add(key);
                extra.push({ icon: icons[e.icon] ?? Lucide.Circle, label: e.label, href: e.href });
            }
        }
        return [...base, ...extra];
    }, [userType]);
}
