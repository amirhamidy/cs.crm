import { useEffect, useState } from "react";
import axiosInstance from "@/lib/axiosInstance";

export interface PurchaseProduct {
    id: number;
    name: string;
    unit_type?: string;
}

interface ProductPage {
    results: PurchaseProduct[];
    next: string | null;
}

export default function usePurchaseProducts(open: boolean) {
    const [query, setQuery] = useState("");
    const [products, setProducts] = useState<PurchaseProduct[]>([]);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);

    function search(value: string) {
        setQuery(value);
        setPage(1);
        setProducts([]);
        setHasMore(false);
        setFailed(false);
        setLoading(true);
    }

    useEffect(() => {
        if (!open) {
            search("");
            return;
        }

        const controller = new AbortController();
        const { signal } = controller;
        const timer = window.setTimeout(async () => {
            try {
                const { data } = await axiosInstance.get<ProductPage>("/warehouse/api/v1/products/", {
                    params: { page, page_size: 20, search: query.trim() || undefined },
                    signal,
                });
                if (signal.aborted) return;
                setProducts((previous) => {
                    const items = page === 1 ? data.results : [...previous, ...data.results];
                    return Array.from(new Map(items.map((item) => [item.id, item])).values());
                });
                setHasMore(Boolean(data.next));
            } catch {
                if (!signal.aborted) setFailed(true);
            } finally {
                if (!signal.aborted) setLoading(false);
            }
        }, page === 1 && query ? 300 : 0);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [open, query, page, attempt]);

    function loadMore() {
        if (!hasMore || loading || failed) return;
        setLoading(true);
        setPage(page + 1);
    }

    function retry() {
        setFailed(false);
        setLoading(true);
        setAttempt((value) => value + 1);
    }

    return { products, query, search, loadMore, retry, failed, loading };
}
