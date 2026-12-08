"use client";

import { useEffect, useMemo, useState } from "react";
import axiosInstance from "@/lib/axiosInstance";

export type TimeRange = "weekly" | "monthly" | "yearly";

export interface SourceCount {
  resourceId: number;
  name: string;
  value: number;
  color: string;
  glow: string;
}

interface DashboardSource {
  name: string;
  count: number;
  percent: number;
}

interface DashboardResponse {
  period: TimeRange;
  total: number;
  items: DashboardSource[];
}

interface Resource {
  id: number;
  title: string;
}

const COLORS = [
  "#a78bfa",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#ef4444",
  "#06b6d4",
];

export function useCustomerSources() {
  const [data, setData] = useState<Record<TimeRange, SourceCount[]>>({
    weekly: [],
    monthly: [],
    yearly: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        // Fetch resources and all periods in parallel
        const [resourcesRes, weeklyRes, monthlyRes, yearlyRes] = await Promise.all([
          axiosInstance.get<{ results: Resource[] }>("/tasks/api/v1/cases/resources/"),
          axiosInstance.get<DashboardResponse>("/dashboard/api/v1/customer-sources/", {
            params: { period: "weekly" },
          }),
          axiosInstance.get<DashboardResponse>("/dashboard/api/v1/customer-sources/", {
            params: { period: "monthly" },
          }),
          axiosInstance.get<DashboardResponse>("/dashboard/api/v1/customer-sources/", {
            params: { period: "yearly" },
          }),
        ]);

        // Build resource map
        const resources = resourcesRes.data?.results ?? [];
        const resourceMap = new Map(resources.map((r) => [r.id, r.title]));

        // Transform dashboard data
        const transformItems = (items: DashboardSource[], index: number) =>
          (items ?? []).map((item, idx) => {
            const resourceId = parseInt(item.name, 10);
            const name = resourceMap.get(resourceId) ?? item.name;
            const color = COLORS[(index + idx) % COLORS.length];

            return {
              resourceId,
              name,
              value: item.count,
              color,
              glow: `${color}20`,
            };
          });

        if (!cancelled) {
          setData({
            weekly: transformItems(weeklyRes.data?.items ?? [], 0),
            monthly: transformItems(monthlyRes.data?.items ?? [], 1),
            yearly: transformItems(yearlyRes.data?.items ?? [], 2),
          });
        }
      } catch (err) {
        console.error("[useCustomerSources]", err);
        if (!cancelled) {
          setError("خطا در بارگذاری داده‌ها");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  return useMemo(
    () => ({
      data,
      loading,
      error,
    }),
    [data, loading, error],
  );
}
