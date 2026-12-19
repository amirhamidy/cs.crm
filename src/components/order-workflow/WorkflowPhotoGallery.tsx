"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  ImagePlus,
  Loader2,
  Paperclip,
  Trash2,
  UploadCloud,
  UserRound,
  X,
  ZoomIn,
} from "lucide-react";
import { orderWorkflowApi } from "@/lib/api/orderWorkflow";
import { apiMessage } from "@/lib/apiMessage";
import { resolveMediaUrl } from "@/lib/media";
import { toast } from "@/components/notifications/toast";
import type { OrderWorkflowDetail, WorkflowOrderImage } from "@/types/orderWorkflow";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_BATCH_SIZE = 20;
const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif"]);
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("fa-IR", { dateStyle: "medium", timeStyle: "short" });
}

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} مگابایت`
    : `${Math.max(1, Math.round(bytes / 1024))} کیلوبایت`;
}

function validateFile(file: File): string | null {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXTENSIONS.has(extension) || (file.type && !ALLOWED_MIME_TYPES.has(file.type))) {
    return `فرمت «${file.name}» مجاز نیست. فقط jpg، jpeg، png، webp و gif قابل بارگذاری هستند.`;
  }
  if (file.size > MAX_FILE_SIZE) return `حجم «${file.name}» بیشتر از ۱۰ مگابایت است.`;
  return null;
}

function ImageTile({
  image,
  canDelete,
  deleting,
  onPreview,
  onDelete,
}: {
  image: WorkflowOrderImage;
  canDelete: boolean;
  deleting: boolean;
  onPreview: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/10 dark:bg-gray-950/40">
      <button
        type="button"
        onClick={onPreview}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-gray-100 dark:bg-white/[.04]"
        aria-label="نمایش بزرگ تصویر سفارش"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolveMediaUrl(image.image)}
          alt={`تصویر سفارش ${image.id}`}
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.025]"
        />
        <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-lg bg-slate-950/65 px-2 py-1 text-[9px] font-bold text-white opacity-0 transition group-hover:opacity-100">
          <ZoomIn size={12} /> مشاهده
        </span>
      </button>
      <div className="space-y-2 p-3">
        <div className="flex items-center gap-1.5 text-[10px] text-gray-500 dark:text-gray-400">
          <UserRound size={12} className="shrink-0" />
          <span className="truncate">{image.uploaded_by_name || "بارگذار نامشخص"}</span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-gray-500 dark:text-gray-400">
          <CalendarClock size={12} className="shrink-0" />
          <span>{formatDate(image.uploaded_at)}</span>
        </div>
        {canDelete && (
          <button
            type="button"
            disabled={deleting}
            onClick={onDelete}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] font-bold text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/15"
          >
            {deleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
            حذف تصویر
          </button>
        )}
      </div>
    </article>
  );
}

export default function WorkflowPhotoGallery({
  detail,
  onUpdated,
  disabled = false,
  onUploadingChange,
}: {
  detail: OrderWorkflowDetail;
  onUpdated: (data: OrderWorkflowDetail) => void;
  disabled?: boolean;
  onUploadingChange: (uploading: boolean) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<File[]>([]);
  const [validationError, setValidationError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [batchIndex, setBatchIndex] = useState(0);
  const [batchCount, setBatchCount] = useState(0);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [preview, setPreview] = useState<{ src: string; title: string } | null>(null);

  const images = detail.images ?? [];
  const legacyImage = detail.order_image || null;
  const totalSize = useMemo(() => selected.reduce((sum, file) => sum + file.size, 0), [selected]);

  useEffect(() => {
    if (!preview) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setPreview(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [preview]);

  function addFiles(fileList: FileList | File[]) {
    setValidationError("");
    setUploadError("");
    const incoming = Array.from(fileList);
    const valid: File[] = [];
    const errors: string[] = [];

    for (const file of incoming) {
      const problem = validateFile(file);
      if (problem) errors.push(problem);
      else if (selected.some((item) => item.name === file.name && item.size === file.size && item.lastModified === file.lastModified)
        || valid.some((item) => item.name === file.name && item.size === file.size && item.lastModified === file.lastModified)) {
        errors.push(`«${file.name}» قبلاً انتخاب شده است.`);
      } else {
        valid.push(file);
      }
    }

    if (valid.length) setSelected((current) => [...current, ...valid]);
    if (errors.length) setValidationError(errors.join(" "));
    if (inputRef.current) inputRef.current.value = "";
  }

  async function uploadSelected() {
    if (!selected.length || uploading || disabled) return;

    const switchingToPhoto = detail.mode !== "photo";
    if (
      switchingToPhoto &&
      !window.confirm(
        "هشدار تغییر نوع سفارش\n\nبا بارگذاری تصاویر، نوع سفارش به «عکس» تغییر می‌کند. اقلام ثبت‌شده فعلی حذف می‌شوند و تسک‌های باز سفارش طبق منطق گردش کار ممکن است لغو شوند. تصاویر قبلی حفظ خواهند شد.\n\nآیا ادامه می‌دهید؟",
      )
    ) return;

    const batches: File[][] = [];
    for (let index = 0; index < selected.length; index += MAX_BATCH_SIZE) {
      batches.push(selected.slice(index, index + MAX_BATCH_SIZE));
    }

    setUploading(true);
    onUploadingChange(true);
    setUploadError("");
    setBatchCount(batches.length);
    let remaining = [...selected];

    try {
      for (let index = 0; index < batches.length; index += 1) {
        const batch = batches[index];
        setBatchIndex(index + 1);
        setProgress(0);
        const updated = await orderWorkflowApi.uploadPhotos(detail.id, batch, setProgress);
        onUpdated(updated);
        remaining = remaining.slice(batch.length);
        setSelected(remaining);
        toast.success(
          batches.length > 1
            ? `بسته ${index + 1} از ${batches.length} با موفقیت بارگذاری شد`
            : "تصاویر سفارش با موفقیت ثبت شدند",
        );
      }
      setSelected([]);
      setProgress(100);
      setValidationError("");
    } catch (error) {
      setUploadError(apiMessage(error, "بارگذاری تصاویر انجام نشد. فایل‌های باقی‌مانده حفظ شده‌اند؛ دوباره تلاش کنید."));
      try {
        onUpdated(await orderWorkflowApi.get(detail.id));
      } catch {
        // Keep the last confirmed state and the remaining selected files.
      }
    } finally {
      setUploading(false);
      onUploadingChange(false);
    }
  }

  async function deleteImage(image: WorkflowOrderImage) {
    if (disabled || deletingId !== null) return;
    if (!window.confirm("این تصویر به‌صورت مستقل از سفارش حذف شود؟")) return;
    setDeletingId(image.id);
    onUploadingChange(true);
    try {
      const updated = await orderWorkflowApi.deletePhoto(detail.id, image.id);
      onUpdated(updated);
      toast.success("تصویر سفارش حذف شد");
    } catch (error) {
      toast.error(apiMessage(error, "حذف تصویر انجام نشد"));
      try {
        onUpdated(await orderWorkflowApi.get(detail.id));
      } catch {
        // Keep the last confirmed state when refresh is unavailable.
      }
    } finally {
      setDeletingId(null);
      onUploadingChange(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/10 dark:bg-white/[.025]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-4 dark:border-white/10">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
            <ImagePlus size={19} />
          </span>
          <div>
            <h3 className="text-[13px] font-extrabold text-gray-900 dark:text-white">تصاویر سفارش</h3>
            <p className="mt-1 text-[10px] text-gray-500 dark:text-gray-400">
              {images.length.toLocaleString("fa-IR")} تصویر ثبت‌شده
              {detail.mode === "photo" ? " · حالت عکس" : ""}
            </p>
          </div>
        </div>
        {detail.can_edit_order && (
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => inputRef.current?.click()}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ImagePlus size={14} />
            افزودن تصویر
          </button>
        )}
      </div>

      <div className="space-y-4 p-4">
        {detail.can_edit_order && (
          <div className="space-y-3">
            <input
              ref={inputRef}
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(event) => event.target.files && addFiles(event.target.files)}
            />
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => inputRef.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (!disabled && !uploading) addFiles(event.dataTransfer.files);
              }}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-indigo-300 bg-indigo-50/50 px-4 py-5 text-center transition hover:border-indigo-400 hover:bg-indigo-50 disabled:opacity-50 dark:border-indigo-500/30 dark:bg-indigo-500/[.04] dark:hover:bg-indigo-500/[.08]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                <UploadCloud size={20} />
              </span>
              <span className="text-[11px] font-extrabold text-gray-800 dark:text-gray-100">چند تصویر را انتخاب کنید یا اینجا رها کنید</span>
              <span className="text-[9.5px] text-gray-500 dark:text-gray-400">JPG · JPEG · PNG · WEBP · GIF — حداکثر ۱۰ مگابایت برای هر تصویر</span>
            </button>

            {selected.length > 0 && (
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-3 dark:border-indigo-500/20 dark:bg-indigo-500/[.05]">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] font-extrabold text-gray-800 dark:text-gray-100">
                    <Paperclip size={14} className="text-indigo-500" />
                    {selected.length.toLocaleString("fa-IR")} فایل انتخاب‌شده
                    <span className="font-medium text-gray-500">· {formatSize(totalSize)}</span>
                  </div>
                  {!uploading && (
                    <button type="button" onClick={() => setSelected([])} className="text-[10px] font-bold text-rose-600 hover:underline">
                      پاک‌کردن انتخاب‌ها
                    </button>
                  )}
                </div>
                <ul className="mb-3 max-h-32 space-y-1 overflow-y-auto">
                  {selected.map((file, index) => (
                    <li key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center justify-between gap-2 rounded-lg bg-white/80 px-2.5 py-2 text-[10px] dark:bg-black/10">
                      <span className="min-w-0 truncate text-gray-700 dark:text-gray-200">{file.name}</span>
                      <span className="shrink-0 text-gray-500">{formatSize(file.size)}</span>
                    </li>
                  ))}
                </ul>
                {uploading && (
                  <div className="mb-3 space-y-1.5">
                    <div className="flex justify-between text-[9.5px] text-gray-600 dark:text-gray-300">
                      <span>در حال ارسال بسته {batchIndex.toLocaleString("fa-IR")} از {batchCount.toLocaleString("fa-IR")}</span>
                      <span>{progress.toLocaleString("fa-IR")}٪</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-indigo-100 dark:bg-white/10">
                      <div className="h-full rounded-full bg-indigo-600 transition-[width]" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  disabled={uploading || disabled}
                  onClick={() => void uploadSelected()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-[11px] font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  {uploading ? <Loader2 size={14} className="animate-spin" /> : <UploadCloud size={14} />}
                  {uploading ? "در حال بارگذاری…" : "بارگذاری تصاویر"}
                </button>
              </div>
            )}
            {validationError && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-[10.5px] leading-5 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">{validationError}</p>}
            {uploadError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-[10.5px] leading-5 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{uploadError}</p>}
          </div>
        )}

        {detail.mode !== "photo" && detail.can_edit_order && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10.5px] leading-5 text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/[.07] dark:text-amber-200">
            <AlertTriangle size={15} className="mt-0.5 shrink-0" />
            <p>با اولین بارگذاری، نوع سفارش به «عکس» تغییر می‌کند؛ اقلام فعلی سفارش حذف و تسک‌های باز مرتبط طبق منطق بک‌اند لغو می‌شوند. تصاویر قبلی در این فرایند حفظ خواهند شد.</p>
          </div>
        )}

        {images.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3">
            {images.map((image) => (
              <ImageTile
                key={image.id}
                image={image}
                canDelete={Boolean(detail.can_edit_order)}
                deleting={deletingId === image.id}
                onPreview={() => setPreview({ src: resolveMediaUrl(image.image), title: `تصویر سفارش #${image.id}` })}
                onDelete={() => void deleteImage(image)}
              />
            ))}
            {legacyImage && (
              <article className="overflow-hidden rounded-2xl border border-dashed border-gray-300 bg-gray-50 dark:border-white/15 dark:bg-white/[.02]">
                <button
                  type="button"
                  onClick={() => setPreview({ src: resolveMediaUrl(legacyImage), title: "تصویر قدیمی سفارش" })}
                  className="block aspect-[4/3] w-full bg-gray-100 p-2 dark:bg-white/[.04]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={resolveMediaUrl(legacyImage)} alt="تصویر قدیمی سفارش" className="mx-auto h-full w-full object-contain" />
                </button>
                <p className="px-3 py-2 text-[9.5px] text-gray-500 dark:text-gray-400">تصویر قدیمی · order_image</p>
              </article>
            )}
          </div>
        ) : legacyImage ? (
          <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => setPreview({ src: resolveMediaUrl(legacyImage), title: "تصویر قدیمی سفارش" })}
              className="block w-full bg-gray-50 p-2 dark:bg-white/[.03]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resolveMediaUrl(legacyImage)} alt="تصویر قدیمی سفارش" className="mx-auto max-h-80 w-auto object-contain" />
            </button>
            <p className="border-t border-gray-100 px-3 py-2 text-[10px] text-gray-500 dark:border-white/10 dark:text-gray-400">
              تصویر قدیمی سفارش (order_image) · برای سازگاری با سفارش‌های قبلی
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/70 px-4 py-8 text-center dark:border-white/10 dark:bg-white/[.02]">
            <span className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-gray-100 text-gray-400 dark:bg-white/[.05]">
              <ImagePlus size={20} />
            </span>
            <p className="text-[11px] font-bold text-gray-600 dark:text-gray-300">تصویری برای این سفارش ثبت نشده است</p>
            {detail.can_edit_order && <p className="mt-1 text-[9.5px] text-gray-400">برای افزودن تصاویر از دکمه بالا استفاده کنید.</p>}
          </div>
        )}
      </div>

      {preview && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/90 p-3 backdrop-blur-sm sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={preview.title}
          onClick={() => setPreview(null)}
        >
          <button
            type="button"
            onClick={() => setPreview(null)}
            aria-label="بستن تصویر"
            className="absolute right-4 top-4 z-10 rounded-xl bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X size={20} />
          </button>
          <div className="flex max-h-full max-w-full flex-col items-center gap-2" onClick={(event) => event.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.src} alt={preview.title} className="max-h-[82dvh] max-w-full rounded-xl object-contain" />
            <span className="text-[11px] font-bold text-white/80">{preview.title}</span>
          </div>
        </div>
      )}
    </section>
  );
}
