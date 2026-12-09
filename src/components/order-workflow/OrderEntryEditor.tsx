"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, FileImage, ImagePlus, Loader2, Package, Plus, Trash2, UploadCloud } from "lucide-react";
import { FloatingInput } from "@/components/ui/FloatingField";
import { NiceSelect } from "@/components/ui/NiceSelect";
import { orderWorkflowApi } from "@/lib/api/orderWorkflow";
import { apiMessage } from "@/lib/apiMessage";
import { toast } from "@/components/notifications/toast";
import type { OrderWorkflowDetail, OrderWorkflowProduct } from "@/types/orderWorkflow";
import type { SelectOption } from "@/components/ui/NiceSelect";

type EntryMode = "items" | "photo";

const formatMoney = (value: string | number) =>
  `${Number(value || 0).toLocaleString("fa-IR")} ریال`;

export default function OrderEntryEditor({
  detail,
  onUpdated,
}: {
  detail: OrderWorkflowDetail;
  onUpdated: (next: OrderWorkflowDetail) => void;
}) {
  const [mode, setMode] = useState<EntryMode>(detail.mode === "photo" ? "photo" : "items");
  const [products, setProducts] = useState<OrderWorkflowProduct[]>([]);
  const [search, setSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [items, setItems] = useState<Array<{ product: number; product_name: string; quantity: number }>>(
    (detail.items ?? []).map((item) => ({
      product: typeof item.product === "number" ? item.product : item.product.id,
      product_name: item.product_name,
      quantity: item.quantity,
    })),
  );
  const [image, setImage] = useState<File | null>(null);
  const [savingItems, setSavingItems] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoadingProducts(true);
      try {
        const result = await orderWorkflowApi.searchProducts(search, controller.signal);
        if (active) setProducts(result);
      } catch (error) {
        if (active && !controller.signal.aborted) {
          toast.error(apiMessage(error, "دریافت فهرست کالاها ناموفق بود"));
        }
      } finally {
        if (active) setLoadingProducts(false);
      }
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  const selected = products.find((product) => product.id === selectedProduct) ?? null;
  const options: SelectOption[] = useMemo(
    () => products.map((product) => ({
      id: product.id,
      label: product.name,
      sub: `قیمت فروش: ${formatMoney(product.sale_price)}`,
    })),
    [products],
  );
  const [localImagePreview, setLocalImagePreview] = useState<string | null>(null);
  useEffect(() => {
    if (!image) {
      setLocalImagePreview(null);
      return;
    }
    const previewUrl = URL.createObjectURL(image);
    setLocalImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [image]);


  const addItem = () => {
    if (!selected) {
      toast.error("ابتدا کالا را انتخاب کنید");
      return;
    }
    const count = Number(quantity);
    if (!Number.isFinite(count) || count <= 0) {
      toast.error("مقدار باید عددی بزرگ‌تر از صفر باشد");
      return;
    }
    setItems((current) => {
      const exists = current.find((item) => item.product === selected.id);
      if (exists) {
        return current.map((item) =>
          item.product === selected.id ? { ...item, quantity: item.quantity + count } : item,
        );
      }
      return [...current, { product: selected.id, product_name: selected.name, quantity: count }];
    });
    setSelectedProduct(null);
    setQuantity("1");
  };

  const saveItems = async () => {
    if (!items.length) {
      toast.error("حداقل یک قلم کالا به سفارش اضافه کنید");
      return;
    }
    setSavingItems(true);
    try {
      const updated = await orderWorkflowApi.saveItems(
        detail.id,
        items.map(({ product, quantity: count }) => ({ product, quantity: count })),
      );
      onUpdated(updated);
      setItems((updated.items ?? []).map((item) => ({
        product: typeof item.product === "number" ? item.product : item.product.id,
        product_name: item.product_name,
        quantity: item.quantity,
      })));
      toast.success("اقلام سفارش ثبت شد");
    } catch (error) {
      toast.error(apiMessage(error, "ثبت اقلام سفارش انجام نشد"));
    } finally {
      setSavingItems(false);
    }
  };

  const uploadPhoto = async () => {
    if (!image) {
      toast.error("ابتدا تصویر سفارش را انتخاب کنید");
      return;
    }
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    const extension = image.name.split(".").pop()?.toLowerCase();
    const allowedExtensions = ["jpg", "jpeg", "png", "webp", "gif"];
    if (!allowed.includes(image.type) && !allowedExtensions.includes(extension ?? "")) {
      toast.error("فرمت تصویر باید JPG، PNG، WEBP یا GIF باشد");
      return;
    }
    if (image.size > 10 * 1024 * 1024) {
      toast.error("حجم تصویر نباید بیشتر از ۱۰ مگابایت باشد");
      return;
    }
    setUploadingPhoto(true);
    try {
      const updated = await orderWorkflowApi.uploadPhoto(detail.id, image);
      onUpdated(updated);
      setImage(null);
      toast.success("تصویر سفارش ثبت شد");
    } catch (error) {
      toast.error(apiMessage(error, "بارگذاری تصویر سفارش انجام نشد"));
    } finally {
      setUploadingPhoto(false);
    }
  };

  if (!detail.can_edit_order || detail.stage !== "marketing_review") return null;

  return (
    <section className="overflow-visible rounded-2xl border border-indigo-200 bg-white p-4 dark:border-indigo-400/20 dark:bg-white/[0.025]">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
            <Package size={19} />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-gray-900 dark:text-white">اطلاعات سفارش فروش دستی</h3>
            <p className="mt-1 text-xs leading-6 text-gray-500 dark:text-gray-400">
              پیش از تأیید بازاریابی، یکی از دو روش زیر را انتخاب و ثبت کنید. ثبت روش جدید، روش قبلی را جایگزین می‌کند.
            </p>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${
          detail.mode ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
        }`}>
          {detail.mode ? `ثبت‌شده: ${detail.mode_display || (detail.mode === "items" ? "اقلام سفارش" : "عکس سفارش")}` : "هنوز ثبت نشده"}
        </span>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1 dark:bg-white/[0.04]">
        <button type="button" onClick={() => setMode("items")} className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-xs font-bold transition ${mode === "items" ? "bg-white text-indigo-700 shadow-sm dark:bg-gray-800 dark:text-indigo-300" : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"}`}>
          <Package size={15} /> انتخاب اقلام
        </button>
        <button type="button" onClick={() => setMode("photo")} className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-xs font-bold transition ${mode === "photo" ? "bg-white text-indigo-700 shadow-sm dark:bg-gray-800 dark:text-indigo-300" : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"}`}>
          <FileImage size={15} /> عکس سفارش دستی
        </button>
      </div>

      {mode === "items" ? (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
            <FloatingInput id={`workflow-product-search-${detail.id}`} label="جست‌وجوی کالا" value={search} onChange={(event) => setSearch(event.target.value)} autoComplete="off" />
            <div className="relative">
              <NiceSelect label="انتخاب کالا" placeholder={loadingProducts ? "در حال دریافت کالاها..." : "کالا را انتخاب کنید"} options={options} value={selectedProduct} onChange={setSelectedProduct} disabled={loadingProducts || options.length === 0} />
              {loadingProducts && <Loader2 size={14} className="absolute left-3 top-10 animate-spin text-gray-400" />}
            </div>
            <div className="flex items-end gap-2">
              <div className="w-24">
                <FloatingInput id={`workflow-product-quantity-${detail.id}`} label="مقدار" inputMode="decimal" value={quantity} onChange={(event) => setQuantity(event.target.value.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1"))} />
              </div>
              <button type="button" onClick={addItem} disabled={!selected} className="flex h-[46px] items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40">
                <Plus size={15} /> افزودن
              </button>
            </div>
          </div>
          {products.length === 0 && !loadingProducts && (
            <p className="rounded-xl bg-gray-50 px-3 py-3 text-xs text-gray-500 dark:bg-white/[0.03]">
              کالایی پیدا نشد. عبارت جست‌وجو را تغییر دهید.
            </p>
          )}

          <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-white/10">
            <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
              <span className="text-xs font-extrabold text-gray-800 dark:text-gray-200">اقلام انتخاب‌شده</span>
              <span className="text-[11px] text-gray-500">{items.length.toLocaleString("fa-IR")} قلم کالا</span>
            </div>
            {items.length ? (
              <div className="divide-y divide-gray-100 dark:divide-white/10">
                {items.map((item) => (
                  <div key={item.product} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-gray-900 dark:text-white">{item.product_name}</p>
                      <p className="mt-1 text-[10px] text-gray-500">شناسه کالا: {item.product.toLocaleString("fa-IR")}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-700 dark:text-gray-300">مقدار: {item.quantity.toLocaleString("fa-IR")}</span>
                      <button type="button" onClick={() => setItems((current) => current.filter((row) => row.product !== item.product))} aria-label={`حذف ${item.product_name}`} className="rounded-lg p-2 text-rose-500 transition hover:bg-rose-50 dark:hover:bg-rose-500/10">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-4 py-8 text-center">
                <Package size={22} className="mx-auto mb-2 text-gray-300" />
                <p className="text-xs text-gray-500">هنوز کالایی به سفارش اضافه نشده است.</p>
              </div>
            )}
            <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 text-[11px] leading-6 text-gray-500 dark:border-white/10 dark:bg-white/[0.03]">
              قیمت نهایی و مبلغ قابل وصول مطابق اطلاعات مالی سفارش در مراحل حسابداری محاسبه می‌شود.
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-xl text-[11px] leading-6 text-gray-500 dark:text-gray-400">
              بعد از تأیید حسابداری، اقلام سفارش به‌صورت خودکار از موجودی انبارها تأمین می‌شوند. موجودی هنگام ثبت و هنگام ورود به مرحله انبار بررسی خواهد شد.
            </p>
            <button type="button" onClick={saveItems} disabled={savingItems || items.length === 0} className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
              {savingItems ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
              ثبت اقلام سفارش
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50/70 px-4 py-7 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-white/15 dark:bg-white/[0.02] dark:hover:bg-indigo-500/[0.06]">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300"><ImagePlus size={20} /></span>
            <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{image ? image.name : "برای انتخاب تصویر سفارش کلیک کنید"}</span>
            <span className="text-[10px] text-gray-500">JPG، JPEG، PNG، WEBP یا GIF · حداکثر ۱۰ مگابایت</span>
            <input type="file" accept=".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={(event) => setImage(event.target.files?.[0] ?? null)} />
          </label>
          {localImagePreview && (
            <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-white/10">
              <img src={localImagePreview} alt="پیش‌نمایش تصویر انتخاب‌شده" className="max-h-[360px] w-full object-contain bg-gray-50 dark:bg-black/20" />
            </div>
          )}
          {image && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gray-50 px-3 py-2 dark:bg-white/[0.03]">
              <span className="truncate text-[11px] text-gray-600 dark:text-gray-300">{image.name} · {(image.size / 1024 / 1024).toFixed(2)} MB</span>
              <button type="button" onClick={() => setImage(null)} className="text-[11px] font-bold text-rose-600">حذف انتخاب</button>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-xl text-[11px] leading-6 text-gray-500 dark:text-gray-400">در روش عکس، اعضای انبار سفارش را با تصویر بررسی می‌کنند. توضیحات هنگام تأیید انبار و ارسال الزامی خواهد بود و مبلغ پیش‌فاکتور را حسابداری ثبت می‌کند.</p>
            <button type="button" onClick={uploadPhoto} disabled={!image || uploadingPhoto} className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
              {uploadingPhoto ? <Loader2 size={15} className="animate-spin" /> : <UploadCloud size={15} />}
              بارگذاری و ثبت تصویر
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
