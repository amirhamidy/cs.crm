"use client";

import AiAnalysisPage from "@/components/admin/ai-analysis/AiAnalysisPage";
import { useAuthStore } from "@/store/authStore";

export default function AiAnalysis() {
    const userType = useAuthStore((s) => s.userType);

    if (userType !== 1) return null;

    return <AiAnalysisPage />;
}
