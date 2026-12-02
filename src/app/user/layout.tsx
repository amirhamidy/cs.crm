"use client";

import AuthGate from "@/components/AuthGate";
import AppShell from "@/components/shell/AppShell";
import RouteGuard from "@/components/access/RouteGuard";

export default function UserLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <AuthGate role={2}>
            <AppShell>
                <RouteGuard>{children}</RouteGuard>
            </AppShell>
        </AuthGate>
    );
}
