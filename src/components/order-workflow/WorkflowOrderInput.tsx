"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Info, ListPlus, Loader2, Minus, Plus, Search, Trash2, Upload } from "lucide-react";
import { orderWorkflowApi } from "@/lib/api/orderWorkflow";
import { fetchAllPages, fetchPage } from "@/lib/api/_core";
import { WAREHOUSE_ENDPOINTS } from "@/lib/warehouseApi";
import { apiMessage } from "@/lib/apiMessage";
import { toast } from "@/components/notifications/toast";
import type { ApiProduct, ApiStockInfo } from "@/types/warehouse";
import type { OrderWorkflowDetail, WorkflowMode } from "@/types/orderWorkflow";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

interface Line {
  product: number;
  name: string;
  quantity: string;
}

const fa = (v: number | string) => Number(v).toLocaleString("fa-IR");

function linesFrom(detail: OrderWorkflowDetail): Line[] {
  return (detail.items ?? []).map((i) => ({
    product: i.product,
    name: i.product_name,
    quantity: String(Number(i.quantity)),
  }));
}

export default function WorkflowOrderInput({
  detail,
  onSaved,
  onSaving,
}: {
  onSaving: (saving: boolean) => void;
  detail: OrderWorkflowDetail;
  onSaved: (d: OrderWorkflowDetail) => void;
}) {
  const [tab, setTab] = useState<WorkflowMode>(detail.mode === "photo" ? "photo" : "items");
  const [lines, setLines] = useState<Line[]>(() => linesFrom(detail));
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ApiProduct[]>([]);
  const [stock, setStock] = useState<Map<number, number> | null>(null);
  const [stockFailed, setStockFailed] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [searching, setSearching] = useState(false);
  const [saving, setLocalSaving] = useState(false);
  function setSaving(value: boolean) {
    setLocalSaving(value);
    onSaving(value);
  }
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (tab !== "items") return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const products = await fetchAllPages<ApiProduct>(({ page }) =>
          fetchPage<ApiProduct>(
            WAREHOUSE_ENDPOINTS.products,
            { search: query.trim(), page, page_size: 100 },
            controller.signal,
          ),
        );
        if (!controller.signal.aborted) setResults(products);
      } catch {
        if (!controller.signal.aborted) setResults([]);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, tab]);

  useEffect(() => {
    if (tab !== "items") return;
    const controller = new AbortController();
    setStock(null);
    setStockFailed(false);
    fetchAllPages<ApiStockInfo>(({ page }) =>
      fetchPage<ApiStockInfo>(WAREHOUSE_ENDPOINTS.stock, { page, page_size: 100 }, controller.signal),
    ).then((rows) => {
      if (controller.signal.aborted) return;
      const totals = new Map<number, number>();
      for (const row of rows) {
        const id = Number(row.product);
        const quantity = Number(row.current_quantity);
        if (!Number.isFinite(quantity) || !id) throw new Error("Invalid stock row");
        totals.set(id, (totals.get(id) ?? 0) + Math.max(0, quantity));
      }
      setStock(totals);
    }).catch(() => {
      if (!controller.signal.aborted) setStockFailed(true);
    });
    return () => controller.abort();
  }, [tab, detail.id, refresh]);

  function stockLabel(id: number, requested = 0) {
    const available = stock?.get(id) ?? 0;
    const short = available < requested;
    return (
      <span className={`block text-[11px] font-medium ${!stock ? "text-gray-500" : short || !available ? "text-red-500" : "text-emerald-600 dark:text-emerald-400"}`}>
        موجودی: {stock ? fa(available) : stockFailed ? "نامشخص" : "…"}
        {stock && short && " (کسری موجودی)"}
      </span>
    );
  }

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const add = (p: ApiProduct) =>
    setLines((cur) =>
      cur.some((l) => l.product === p.id)
        ? cur.map((l) => (l.product === p.id ? { ...l, quantity: String(Number(l.quantity || 0) + 1) } : l))
        : [...cur, { product: p.id, name: p.name, quantity: "1" }],
    );
  const setQty = (id: number, quantity: string) =>
    setLines((cur) => cur.map((l) => (l.product === id ? { ...l, quantity } : l)));
  const bump = (id: number, d: number) =>
    setLines((cur) =>
      cur.map((l) => (l.product === id ? { ...l, quantity: String(Math.max(0, Number(l.quantity || 0) + d)) } : l)),
    );
  function remove(line: Line) {
    const remaining = lines.filter((l) => l.product !== line.product);
    setError("");
    if (!detail.items?.some((item) => item.product === line.product)) {
      setLines(remaining);
      return;
    }
    if (!remaining.length) {
      setError("حذف آخرین قلم ثبت‌شده ممکن نیست. ابتدا کالای جایگزین را اضافه کنید.");
      return;
    }
    if (window.confirm(`«${line.name}» از سفارش حذف و همه تغییرات اقلام باقی‌مانده ثبت شود؟`)) {
      void saveItems(remaining, line.product);
    }
  }

  async function saveItems(next: Line[], removed?: number) {
    if (!next.length) return setError("حداقل یک کالا انتخاب کنید");
    if (next.some((l) => !(Number(l.quantity) > 0) || !Number.isFinite(Number(l.quantity)))) {
      return setError("تعداد هر کالا باید بیشتر از صفر باشد");
    }
    setSaving(true);
    setError("");
    try {
      const data = await orderWorkflowApi.setItems(
        detail.id,
        next.map((l) => ({ product: l.product, quantity: Number(l.quantity) })),
      );
      if (!data.items?.length || data.items.some((i) => i.product === removed)) {
        setError("ثبت تغییرات تأیید نشد. سفارش را دوباره بررسی کنید.");
        return;
      }
      setLines(linesFrom(data));
      toast.success(removed !== undefined ? "کالا از سفارش حذف شد" : "اقلام سفارش ثبت شد");
      onSaved(data);
    } catch (err) {
      setError(apiMessage(err, "ثبت اقلام انجام نشد"));
    } finally {
      setSaving(false);
    }
  }

  function pickFile(f: File | undefined) {
    setError("");
    if (!f) return;
    if (!IMAGE_TYPES.includes(f.type)) return setError("فرمت عکس باید jpg، png، webp یا gif باشد");
    if (f.size > MAX_IMAGE_BYTES) return setError("حجم عکس نباید بیشتر از ۱۰ مگابایت باشد");
    setFile(f);
  }

  async function savePhoto() {
    if (!file) return setError("ابتدا عکس سفارش را انتخاب کنید");
    setSaving(true);
    setError("");
    try {
      const data = await orderWorkflowApi.uploadPhoto(detail.id, file);
      toast.success("عکس سفارش ثبت شد");
      setFile(null);
      onSaved(data);
    } catch (err) {
      setError(apiMessage(err, "بارگذاری عکس انجام نشد"));
    } finally {
      setSaving(false);
    }
  }

  const switching = detail.mode && detail.mode !== tab;

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-3 sm:p-4 dark:border-white/10 dark:bg-white/[.025]">
      <h3 className="flex items-center gap-2 text-[13px] font-extrabold text-gray-900 dark:text-white">
        <span className="rounded-xl bg-indigo-500/10 p-2 text-indigo-600 dark:text-indigo-300">
          <ListPlus size={16} />
        </span>
        محتوای سفارش
      </h3>
      <p className="mt-1 text-[11px] text-gray-600 dark:text-gray-400">
        تا قبل از تأیید بازاریابی یکی از دو حالت را انتخاب کنید. هر ثبت جدید، ورودی قبلی را جایگزین می‌کند.
      </p>

      <div
        role="group"
        aria-label="روش ثبت سفارش"
        className="mt-3 flex gap-1 rounded-2xl bg-gray-100 p-1 dark:bg-white/5"
      >
        {(
          [
            ["items", "انتخاب اقلام", ListPlus],
            ["photo", "عکس سفارش دستی", ImagePlus],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => {
              setTab(key);
              setError("");
            }}
            className={`flex flex-1 flex-wrap items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-[11.5px] font-bold transition ${
              tab === key
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
            }`}
          >
            <Icon size={14} />
            {label}
            {detail.mode === key && <span className="rounded-full bg-white/25 px-1.5 text-[9px]">ثبت‌شده</span>}
          </button>
        ))}
      </div>

      {switching && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-[11px] text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
          <Info size={14} className="mt-0.5 shrink-0" />
          با ثبت در این تب، {detail.mode === "items" ? "اقلام ثبت‌شده" : "عکس ثبت‌شده"} جایگزین می‌شود و تسک‌های انبارِ
          نگه‌داشته‌شده لغو می‌شوند.
        </p>
      )}

      {tab === "items" ? (
        <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
          <div className="col-span-full flex items-center justify-between gap-2 text-[11px]">
            <span role="status">{stockFailed ? "دریافت موجودی انبارها ناموفق بود" : stock ? "مجموع موجودی انبارها" : "در حال دریافت موجودی…"}</span>
            <button type="button" className="text-indigo-600 dark:text-indigo-300" onClick={() => setRefresh((n) => n + 1)}>
              {stockFailed ? "تلاش مجدد" : "به‌روزرسانی موجودی"}
            </button>
          </div>
          <div className="min-w-0 space-y-2">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="جست‌وجوی کالا"
                placeholder="نام کالا را جست‌وجو کنید…"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pr-9 pl-3 text-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-white/5 dark:text-white"
              />
              {searching && (
                <Loader2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 animate-spin text-indigo-500" />
              )}
            </div>

            <div className="scrollbar-thin max-h-44 overflow-y-auto rounded-xl border border-gray-200 bg-white dark:border-white/10 dark:bg-white/5">
              {results.length === 0 ? (
                <p className="p-4 text-center text-[11px] text-gray-500">
                  {searching ? "در حال جست‌وجو…" : "کالایی پیدا نشد"}
                </p>
              ) : (
                results.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => add(p)}
                    className="flex w-full items-center justify-between gap-2 border-b border-gray-100 px-3 py-2 text-right text-xs last:border-0 hover:bg-indigo-50 dark:border-white/5 dark:hover:bg-indigo-500/10"
                  >
                    <span className="min-w-0 truncate font-bold text-gray-800 dark:text-gray-100">{p.name}{stockLabel(p.id)}</span>
                    <span className="flex shrink-0 items-center gap-2 text-[10.5px] text-gray-500">
                      {fa(p.sale_price)} تومان
                      <Plus size={14} className="text-indigo-600" />
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="min-w-0 rounded-2xl bg-gray-50 p-3 dark:bg-white/[.03]">
            <p className="mb-2 text-[11.5px] font-bold text-gray-700 dark:text-gray-300">
              اقلام انتخاب‌شده ({fa(lines.length)})
            </p>
            {lines.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-300 p-3 text-center text-[11px] text-gray-500 dark:border-white/10">
                هنوز کالایی اضافه نشده است
              </p>
            ) : (
              <ul className="flex max-h-52 flex-col gap-2 overflow-y-auto">
                {lines.map((l) => (
                  <li
                    key={l.product}
                    className="grid grid-cols-[1fr_auto] items-center gap-1 rounded-xl bg-white p-2 dark:bg-white/5"
                  >
                    <span className="col-span-full min-w-0 text-xs font-bold text-gray-800 dark:text-gray-100">
                      {l.name}{stockLabel(l.product, Number(l.quantity))}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="کم کردن"
                        onClick={() => bump(l.product, -1)}
                        className="rounded-lg p-1.5 hover:bg-gray-100 dark:hover:bg-white/10"
                      >
                        <Minus size={13} />
                      </button>
                      <input
                        inputMode="decimal"
                        value={l.quantity}
                        onChange={(e) =>
                          setQty(
                            l.product,
                            e.target.value
                              .replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) % 16))
                              .replace("٫", ".")
                              .replace(/[^0-9.]/g, ""),
                          )
                        }
                        className={`w-16 rounded-lg border bg-white px-2 py-1 text-center text-xs dark:bg-white/5 dark:text-white ${
                          Number(l.quantity) > 0 ? "border-gray-300 dark:border-white/10" : "border-red-400"
                        }`}
                        aria-label={`تعداد ${l.name}`}
                      />
                      <button
                        type="button"
                        aria-label="زیاد کردن"
                        onClick={() => bump(l.product, 1)}
                        className="rounded-lg p-1.5 hover:bg-gray-100 dark:hover:bg-white/10"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label={`حذف ${l.name}`}
                      onClick={() => remove(l)}
                      className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <p className="col-span-full flex items-start gap-2 text-[11px] leading-5 text-gray-500 dark:text-gray-400">
            <Info size={13} className="mt-0.5 shrink-0" />
            موجودی هنگام ثبت دوباره بررسی می‌شود (رزرو نمی‌شود). بعد از تأیید حسابداری، کالاها خودکار از انبارها برداشته
            می‌شود.
          </p>

          <button
            type="button"
            onClick={() => void saveItems(lines)}
            disabled={saving || !lines.length}
            className="col-span-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            ثبت اقلام
          </button>
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          <input
            ref={fileRef}
            type="file"
            accept={IMAGE_TYPES.join(",")}
            className="hidden"
            onChange={(e) => {
              pickFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              pickFile(e.dataTransfer.files?.[0]);
            }}
            className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-indigo-400 bg-indigo-500/[.04] p-7 text-xs text-gray-600 hover:bg-indigo-500/10 dark:border-indigo-500/40 dark:text-gray-300"
          >
            <Upload size={22} className="text-indigo-500" />
            <span className="font-bold">{file ? file.name : "انتخاب یا رها کردن عکس سفارش"}</span>
            <span className="text-[10.5px] text-gray-500">jpg، png، webp، gif — حداکثر ۱۰ مگابایت</span>
          </button>

          {(preview || detail.order_image) && (
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview ?? detail.order_image ?? ""}
                alt="پیش‌نمایش عکس سفارش"
                className="mx-auto max-h-64 w-auto object-contain"
              />
              <p className="border-t border-gray-100 py-1 text-center text-[10.5px] text-gray-500 dark:border-white/10">
                {preview ? "پیش‌نمایش (هنوز ثبت نشده)" : "عکس ثبت‌شده فعلی"}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={savePhoto}
            disabled={saving || !file}
            className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            ثبت عکس سفارش
          </button>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-red-50 p-3 text-[11.5px] font-medium text-red-700 dark:bg-red-500/10 dark:text-red-300"
        >
          {error}
        </p>
      )}
    </section>
  );
}
