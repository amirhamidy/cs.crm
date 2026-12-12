"use client";

import { useState, useEffect, useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Clock,
  CheckCircle,
  XCircle,
  User,
  Building2,
  ArrowRight,
  FileText,
  Loader,
  Eye,
} from "lucide-react";
import {
  fetchTransferRequests,
  approveTransferRequest,
  rejectTransferRequest,
} from "@/lib/api/transferRequests";
import type { TransferRequest, TransferRequestStatus } from "@/types/transferRequest";
import { formatDistanceToNow } from "date-fns";
import { faIR } from "date-fns/locale";
import { toast } from "@/components/notifications/toast";
import { apiMessage } from "@/lib/apiMessage";
import PageHeader from "@/components/ui/PageHeader";
import { NiceSelect } from "@/components/ui/NiceSelect";
import type { SelectOption } from "@/components/ui/NiceSelect";
import { FloatingTextarea } from "@/components/ui/FloatingField";
import { Backdrop } from "@/components/ui/Backdrop";
import { panelMotion } from "@/lib/motion";

const statusConfig: Record<
  TransferRequestStatus,
  { label: string; badge: string; dot: string; color: string }
> = {
  pending: {
    label: "در انتظار",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    dot: "bg-amber-500",
    color: "text-amber-600 dark:text-amber-400",
  },
  approved: {
    label: "تأیید شده",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    dot: "bg-emerald-500",
    color: "text-emerald-600 dark:text-emerald-400",
  },
  rejected: {
    label: "رد شده",
    badge: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
    dot: "bg-rose-500",
    color: "text-rose-600 dark:text-rose-400",
  },
  cancelled: {
    label: "لغو شده",
    badge: "bg-gray-100 text-gray-700 dark:bg-gray-500/15 dark:text-gray-300",
    dot: "bg-gray-500",
    color: "text-gray-600 dark:text-gray-400",
  },
};

const STATUS_OPTIONS: (SelectOption & { value: TransferRequestStatus | "all" })[] = [
  { id: 1, value: "all", label: "همه وضعیت‌ها" },
  { id: 2, value: "pending", label: "در انتظار تأیید" },
  { id: 3, value: "approved", label: "تأیید شده" },
  { id: 4, value: "rejected", label: "رد شده" },
  { id: 5, value: "cancelled", label: "لغو شده" },
];

export default function TransferRequestManagementPage() {
  const reduced = useReducedMotion();
  const [requests, setRequests] = useState<TransferRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<TransferRequestStatus | "all">("pending");
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalAction, setModalAction] = useState<"approve" | "reject" | "view" | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<TransferRequest | null>(null);
  const [modalNote, setModalNote] = useState("");
  const [modalDepartment, setModalDepartment] = useState<number | undefined>(undefined);

  const selectedStatusOption = useMemo(
    () => STATUS_OPTIONS.find((opt) => opt.value === filterStatus) ?? STATUS_OPTIONS[0],
    [filterStatus]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: requests.length };
    requests.forEach((req) => {
      counts[req.status] = (counts[req.status] ?? 0) + 1;
    });
    return counts;
  }, [requests]);

  const statusOptionsWithCounts = useMemo(
    () =>
      STATUS_OPTIONS.map((opt) => ({
        ...opt,
        label: `${opt.label}${statusCounts[opt.value] ? ` (${statusCounts[opt.value]})` : ""}`,
      })),
    [statusCounts]
  );

  useEffect(() => {
    loadRequests();
  }, [filterStatus]);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const params = filterStatus !== "all" ? { status: filterStatus } : undefined;
      const data = await fetchTransferRequests(params);
      setRequests(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(apiMessage(error, "خطا در بارگذاری درخواست‌ها"));
      console.error(error);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (id: number) => {
    const option = STATUS_OPTIONS.find((opt) => opt.id === id);
    if (option) {
      setFilterStatus(option.value);
    }
  };

  const openModal = (request: TransferRequest, action: "approve" | "reject" | "view") => {
    setSelectedRequest(request);
    setModalAction(action);
    setModalNote("");
    setModalDepartment(request.to_department || undefined);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setTimeout(() => {
      setSelectedRequest(null);
      setModalAction(null);
    }, 300);
  };

  const confirmAction = async () => {
    if (!selectedRequest || !modalAction || modalAction === "view") return;

    setActionLoading(selectedRequest.id);
    try {
      if (modalAction === "approve") {
        await approveTransferRequest(selectedRequest.id, {
          department: modalDepartment,
          note: modalNote,
        });
        toast.success("درخواست انتقال تأیید شد");
      } else {
        if (!modalNote.trim()) {
          toast.error("دلیل رد الزامی است");
          setActionLoading(null);
          return;
        }
        await rejectTransferRequest(selectedRequest.id, { note: modalNote });
        toast.success("درخواست انتقال رد شد");
      }
      closeModal();
      loadRequests();
    } catch (error) {
      toast.error(apiMessage(error, `خطا در ${modalAction === "approve" ? "تأیید" : "رد"} درخواست`));
      console.error(error);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredRequests = useMemo(() => {
    if (filterStatus === "all") return requests;
    return requests.filter((req) => req.status === filterStatus);
  }, [requests, filterStatus]);

  if (loading) {
    return (
      <div className="space-y-5">
        <PageHeader
          icon={ArrowRight}
          iconClassName="text-indigo-500"
          title="مدیریت درخواست‌های انتقال"
          subtitle="بررسی و تأیید درخواست‌های انتقال تسک‌ها"
        />
        <div className="flex h-96 items-center justify-center">
          <Loader size={28} className="animate-spin text-indigo-500" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={ArrowRight}
        iconClassName="text-indigo-500"
        title="مدیریت درخواست‌های انتقال"
        subtitle={`${filteredRequests.length} درخواست`}
        onRefresh={loadRequests}
        refreshing={loading}
        leading={
          <NiceSelect
            label="وضعیت"
            placeholder="انتخاب وضعیت"
            options={statusOptionsWithCounts}
            value={selectedStatusOption.id}
            onChange={handleStatusChange}
          />
        }
      />

      {filteredRequests.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-[1.45rem] border border-gray-200/70 bg-white/50 py-20 dark:border-white/[0.07] dark:bg-white/[0.02]">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20">
            <ArrowRight size={28} className="text-indigo-500" />
          </div>
          <div className="text-center">
            <h3 className="text-[13px] font-bold text-gray-900 dark:text-gray-100">
              درخواستی یافت نشد
            </h3>
            <p className="mt-1 text-[11.5px] text-gray-500 dark:text-gray-400">
              {filterStatus === "all"
                ? "هیچ درخواست انتقالی ثبت نشده است"
                : `درخواستی با وضعیت "${statusConfig[filterStatus]?.label}" وجود ندارد`}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filteredRequests.map((request, index) => {
              const isPending = request.status === "pending";
              const isApproved = request.status === "approved";
              const isRejected = request.status === "rejected";

              return (
                <motion.div
                  key={request.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{
                    layout: { type: "spring", stiffness: 300, damping: 30 },
                    opacity: { duration: 0.2 },
                    delay: Math.min(index, 8) * 0.03,
                  }}
                  className="group relative flex min-h-[130px] flex-col overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] transition-all duration-300 hover:border-gray-300/50 hover:shadow-[0_4px_16px_rgba(15,23,42,0.1)] dark:border-white/[0.07] dark:bg-white/[0.03] dark:shadow-none dark:hover:border-white/[0.12] dark:hover:shadow-[0_0_20px_rgba(99,102,241,0.1)]"
                >
                  {/* Background gradient accent */}
                  <div
                    className={`absolute -right-12 -top-12 h-24 w-24 rounded-full opacity-5 transition-opacity group-hover:opacity-10 ${
                      isPending
                        ? "bg-amber-500"
                        : isApproved
                          ? "bg-emerald-500"
                          : isRejected
                            ? "bg-rose-500"
                            : "bg-gray-500"
                    }`}
                  />

                  <div className="relative flex flex-1 flex-col p-4">
                    {/* Header with status badge */}
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[9.5px] font-bold ${statusConfig[request.status].badge}`}
                      >
                        <span className="relative flex h-1.5 w-1.5">
                          {isPending && (
                            <span
                              className={`absolute inline-flex h-full w-full animate-ping rounded-full ${statusConfig[request.status].dot} opacity-60`}
                            />
                          )}
                          <span
                            className={`relative inline-flex h-1.5 w-1.5 rounded-full ${statusConfig[request.status].dot}`}
                          />
                        </span>
                        {request.status_display}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="mb-3 line-clamp-2 text-[12.5px] font-bold text-gray-900 dark:text-gray-100">
                      {request.task_title}
                    </h3>

                    {/* Task ID */}
                    <p className="mb-3 text-[10px] text-gray-500 dark:text-gray-400">
                      تسک #{request.task}
                    </p>

                    {/* Department Transfer */}
                    <div className="mb-4 flex items-center gap-2 rounded-lg bg-gray-50/50 p-2.5 dark:bg-white/[0.03]">
                      <div className="flex flex-1 items-center gap-1.5 min-w-0">
                        <Building2
                          size={12}
                          className="shrink-0 text-gray-400 dark:text-gray-500"
                        />
                        <span className="truncate text-[10px] font-medium text-gray-700 dark:text-gray-300">
                          {request.from_department_name || "نامشخص"}
                        </span>
                      </div>
                      <ArrowRight size={12} className="shrink-0 text-gray-400 dark:text-gray-500" />
                      <div className="flex flex-1 items-center gap-1.5 min-w-0">
                        <span className="truncate text-[10px] font-medium text-gray-700 dark:text-gray-300">
                          {request.to_department_name || "نامشخص"}
                        </span>
                      </div>
                    </div>

                    {/* Requester */}
                    <div className="mb-4 flex items-center gap-2 text-[10px] text-gray-600 dark:text-gray-400">
                      <User size={12} className="shrink-0 opacity-70" />
                      <span className="truncate">
                        {request.requested_by_name || "نامشخص"}
                      </span>
                    </div>

                    {/* Footer with time */}
                    <div className="mb-3 text-[9px] text-gray-400 dark:text-gray-500">
                      {formatDistanceToNow(new Date(request.created_at), {
                        addSuffix: true,
                        locale: faIR,
                      })}
                    </div>

                    {/* Actions */}
                    <div className="mt-auto flex gap-2 border-t border-gray-100 pt-3 dark:border-white/[0.06]">
                      {isPending ? (
                        <>
                          <button
                            onClick={() => openModal(request, "approve")}
                            disabled={actionLoading === request.id}
                            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500/10 px-2.5 py-2 text-[10px] font-bold text-emerald-600 transition-all hover:bg-emerald-500/20 disabled:opacity-50 dark:bg-emerald-500/15 dark:text-emerald-400 dark:hover:bg-emerald-500/25"
                          >
                            {actionLoading === request.id ? (
                              <Loader size={11} className="animate-spin" />
                            ) : (
                              <>
                                <CheckCircle size={11} />
                                تأیید
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => openModal(request, "reject")}
                            disabled={actionLoading === request.id}
                            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-500/10 px-2.5 py-2 text-[10px] font-bold text-rose-600 transition-all hover:bg-rose-500/20 disabled:opacity-50 dark:bg-rose-500/15 dark:text-rose-400 dark:hover:bg-rose-500/25"
                          >
                            {actionLoading === request.id ? (
                              <Loader size={11} className="animate-spin" />
                            ) : (
                              <>
                                <XCircle size={11} />
                                رد
                              </>
                            )}
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => openModal(request, "view")}
                          className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-500/10 px-2.5 py-2 text-[10px] font-bold text-indigo-600 transition-all hover:bg-indigo-500/20 dark:bg-indigo-500/15 dark:text-indigo-400 dark:hover:bg-indigo-500/25"
                        >
                          <Eye size={11} />
                          مشاهده
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {showModal && selectedRequest && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <Backdrop onClick={closeModal} />
            <motion.div
              {...panelMotion(false, reduced ?? false)}
              className="relative z-10 w-full max-w-md overflow-hidden rounded-[1.45rem] border border-gray-200/70 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#111827]"
            >
              <div className="p-6">
                {/* Header */}
                <div className="mb-5 flex items-start gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      modalAction === "approve"
                        ? "bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
                        : modalAction === "reject"
                          ? "bg-rose-500/15 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400"
                          : "bg-indigo-500/15 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400"
                    }`}
                  >
                    {modalAction === "approve" ? (
                      <CheckCircle size={20} />
                    ) : modalAction === "reject" ? (
                      <XCircle size={20} />
                    ) : (
                      <Eye size={20} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[14px] font-extrabold text-gray-900 dark:text-white">
                      {modalAction === "approve"
                        ? "تأیید درخواست انتقال"
                        : modalAction === "reject"
                          ? "رد درخواست انتقال"
                          : "جزئیات درخواست"}
                    </h3>
                    <p className="mt-1 text-[11.5px] text-gray-500 dark:text-gray-400">
                      {modalAction === "approve"
                        ? "تسک به دپارتمان مقصد منتقل خواهد شد"
                        : modalAction === "reject"
                          ? "درخواست رد شده و تسک در دپارتمان فعلی باقی می‌ماند"
                          : "اطلاعات کامل درخواست انتقال"}
                    </p>
                  </div>
                </div>

                {/* Request Details */}
                <div className="mb-5 space-y-2 rounded-xl border border-gray-200/70 bg-gray-50/50 p-3 dark:border-white/[0.05] dark:bg-white/[0.02]">
                  <div className="text-[11.5px]">
                    <span className="font-bold text-gray-700 dark:text-gray-300">تسک: </span>
                    <span className="text-gray-600 dark:text-gray-400">
                      #{selectedRequest.task} — {selectedRequest.task_title}
                    </span>
                  </div>
                  <div className="text-[11.5px]">
                    <span className="font-bold text-gray-700 dark:text-gray-300">از: </span>
                    <span className="text-gray-600 dark:text-gray-400">
                      {selectedRequest.from_department_name || "نامشخص"}
                    </span>
                  </div>
                  <div className="text-[11.5px]">
                    <span className="font-bold text-gray-700 dark:text-gray-300">به: </span>
                    <span className="text-gray-600 dark:text-gray-400">
                      {selectedRequest.to_department_name || "نامشخص"}
                    </span>
                  </div>
                  <div className="text-[11.5px]">
                    <span className="font-bold text-gray-700 dark:text-gray-300">درخواست‌کننده: </span>
                    <span className="text-gray-600 dark:text-gray-400">
                      {selectedRequest.requested_by_name || "نامشخص"}
                    </span>
                  </div>
                </div>

                {/* Original Note */}
                {selectedRequest.note && (
                  <div className="mb-5">
                    <div className="mb-2 flex items-center gap-1.5">
                      <FileText size={13} className="text-gray-500" />
                      <h4 className="text-[11.5px] font-bold text-gray-700 dark:text-gray-300">
                        توضیحات درخواست:
                      </h4>
                    </div>
                    <p className="text-[11.5px] leading-relaxed text-gray-600 dark:text-gray-400">
                      {selectedRequest.note}
                    </p>
                  </div>
                )}

                {/* Decision Info (for view) */}
                {modalAction === "view" && selectedRequest.decided_by_name && (
                  <div className="mb-5 space-y-2 rounded-xl border border-gray-200/70 bg-white/50 p-3 dark:border-white/[0.05] dark:bg-white/[0.03]">
                    <div className="text-[11.5px]">
                      <span className="font-bold text-gray-700 dark:text-gray-300">
                        تصمیم‌گیرنده:{" "}
                      </span>
                      <span className="text-gray-600 dark:text-gray-400">
                        {selectedRequest.decided_by_name}
                      </span>
                    </div>
                    {selectedRequest.decided_at && (
                      <div className="text-[11.5px]">
                        <span className="font-bold text-gray-700 dark:text-gray-300">زمان: </span>
                        <span className="text-gray-600 dark:text-gray-400">
                          {formatDistanceToNow(new Date(selectedRequest.decided_at), {
                            addSuffix: true,
                            locale: faIR,
                          })}
                        </span>
                      </div>
                    )}
                    {selectedRequest.decision_note && (
                      <div>
                        <div className="mb-1.5 font-bold text-gray-700 dark:text-gray-300 text-[11.5px]">
                          توضیحات تصمیم:
                        </div>
                        <p className="text-[11.5px] leading-relaxed text-gray-600 dark:text-gray-400">
                          {selectedRequest.decision_note}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Note Input (for approve/reject) */}
                {modalAction !== "view" && (
                  <div className="mb-5">
                    <FloatingTextarea
                      id="modal-note"
                      label={`توضیحات ${modalAction === "reject" ? "(الزامی)" : "(اختیاری)"}`}
                      value={modalNote}
                      onChange={(e) => setModalNote(e.target.value)}
                      rows={3}
                      placeholder={
                        modalAction === "reject"
                          ? "دلیل رد درخواست را وارد کنید..."
                          : "توضیحات اختیاری..."
                      }
                    />
                  </div>
                )}

                {/* Footer Actions */}
                <div className="flex gap-2.5">
                  <button
                    onClick={closeModal}
                    disabled={actionLoading !== null}
                    className="flex h-11 flex-1 items-center justify-center rounded-lg bg-gray-100 text-[12.5px] font-bold text-gray-700 transition-colors hover:bg-gray-200 disabled:opacity-50 dark:bg-white/[0.06] dark:text-gray-300 dark:hover:bg-white/[0.1]"
                  >
                    {modalAction === "view" ? "بستن" : "انصراف"}
                  </button>
                  {modalAction !== "view" && (
                    <button
                      onClick={confirmAction}
                      disabled={
                        actionLoading !== null || (modalAction === "reject" && !modalNote.trim())
                      }
                      className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-lg text-[12.5px] font-bold text-white transition-colors disabled:opacity-50 ${
                        modalAction === "approve"
                          ? "bg-emerald-600 hover:bg-emerald-700"
                          : "bg-rose-600 hover:bg-rose-700"
                      }`}
                    >
                      {actionLoading ? (
                        <>
                          <Loader size={14} className="animate-spin" />
                          در حال پردازش...
                        </>
                      ) : modalAction === "approve" ? (
                        <>
                          <CheckCircle size={14} />
                          تأیید
                        </>
                      ) : (
                        <>
                          <XCircle size={14} />
                          رد
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
