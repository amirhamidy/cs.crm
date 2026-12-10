"use client";
import { notifySalesOrderCreated } from "@/components/order-workflow/salesOrderNotice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, Loader, AlertCircle, ArrowRight, User, Briefcase, ClipboardList, Upload, Paperclip, UserPlus } from "lucide-react";
import axiosInstance from "@/lib/axiosInstance";
import { apiRoutes } from "@/lib/apiRoutes";
import { SourceSelect, NiceSelect, STATUS_OPTIONS, normalizePhoneNumber, getCustomersList, type CaseResource } from "@/components/user/customer/AddCustomerModal";

interface Department { id: number; name: string }
interface DepartmentStep { id: number; department: number; name: string; order: number }
interface DepartmentEmployee { id: number; employee: number; employee_name: string; department: number; department_name: string }

interface Props { onClose: () => void; onSuccess: () => void }

const STEPS = [
    { label: "مشتری", icon: User },
    { label: "پرونده", icon: Briefcase },
    { label: "وظیفه", icon: ClipboardList },
];

const inputCls = "w-full rounded-2xl bg-gray-50 dark:bg-white/[0.03] border border-gray-100 dark:border-white/[0.06] px-4 text-[12.5px] font-bold text-gray-900 dark:text-white outline-none transition-colors focus:border-blue-500 dark:focus:border-blue-500/50 placeholder:text-gray-400 placeholder:font-semibold";

function extractList<T>(data: unknown): T[] {
    if (Array.isArray(data)) return data as T[];
    if (data && typeof data === "object") {
        const obj = data as { results?: T[]; data?: T[] };
        if (Array.isArray(obj.results)) return obj.results;
        if (Array.isArray(obj.data)) return obj.data;
    }
    return [];
}

function toEnglishDigits(v: string) {
    return v.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}
const PHONE_REGEX = /^09\d{9}$/;

function parseBackendError(data: unknown): string {
    if (!data) return "خطایی رخ داد. دوباره تلاش کنید.";
    if (typeof data === "string") return data.length > 200 ? "خطایی رخ داد. دوباره تلاش کنید." : data;
    if (Array.isArray(data)) return String(data[0]);
    if (typeof data === "object") {
        const [k, v] = Object.entries(data as Record<string, unknown>)[0] ?? [];
        const val = Array.isArray(v) ? String(v[0]) : typeof v === "string" ? v : "";
        if (val) return k && k !== "detail" && k !== "message" ? `${k}: ${val}` : val;
    }
    return "خطایی رخ داد. دوباره تلاش کنید.";
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
    return (
        <div>
            <label className="mb-2 block text-[11.5px] font-bold text-gray-400">
                {label}{required && <span className="mr-1 text-red-400">*</span>}
            </label>
            {children}
        </div>
    );
}

function Stepper({ step }: { step: number }) {
    return (
        <div className="mb-6 flex items-center">
            {STEPS.map((s, i) => {
                const done = i < step, active = i === step, Icon = s.icon;
                return (
                    <div key={s.label} className="flex flex-1 items-center last:flex-none">
                        <div className="flex flex-col items-center gap-1.5">
                            <span className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${done ? "bg-emerald-500 text-white" : active ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-400 dark:bg-white/[0.06]"}`}>
                                {done ? <Check size={15} strokeWidth={3} /> : <Icon size={15} />}
                            </span>
                            <span className={`text-[10.5px] font-bold ${active ? "text-blue-600 dark:text-blue-400" : "text-gray-400"}`}>{s.label}</span>
                        </div>
                        {i < STEPS.length - 1 && (
                            <div className={`mx-2 mb-5 h-0.5 flex-1 rounded-full ${done ? "bg-emerald-500" : "bg-gray-100 dark:bg-white/[0.06]"}`} />
                        )}
                    </div>
                );
            })}
        </div>
    );
}

export default function CreateTaskFromScratchModal({ onClose, onSuccess }: Props) {
    const [step, setStep] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    // مشتری
    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");
    const [company, setCompany] = useState("");
    const [jobTitle, setJobTitle] = useState("");
    const [address, setAddress] = useState("");
    const [custDesc, setCustDesc] = useState("");
    const [custStatus, setCustStatus] = useState(1);
    const [source, setSource] = useState<number | null>(null);
    const [resources, setResources] = useState<CaseResource[]>([]);
    const [loadingResources, setLoadingResources] = useState(false);
    const [isAddingResource, setIsAddingResource] = useState(false);
    const [newResourceTitle, setNewResourceTitle] = useState("");
    const [creatingResource, setCreatingResource] = useState(false);
    const [deletingResourceId, setDeletingResourceId] = useState<number | null>(null);
    const [phoneAvail, setPhoneAvail] = useState<"idle" | "checking" | "available" | "taken">("idle");
    const phoneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastChecked = useRef("");
    // پرونده
    const [caseTitle, setCaseTitle] = useState("");
    const [caseDesc, setCaseDesc] = useState("");
    // وظیفه
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [isSalesOrder, setIsSalesOrder] = useState(false);
    const [department, setDepartment] = useState<number | null>(null);
    const [taskStep, setTaskStep] = useState<number | null>(null);
    const [selectedEmployees, setSelectedEmployees] = useState<number[]>([]);
    const [files, setFiles] = useState<File[]>([]);

    const [departments, setDepartments] = useState<Department[]>([]);
    const [steps, setSteps] = useState<DepartmentStep[]>([]);
    const [employees, setEmployees] = useState<DepartmentEmployee[]>([]);

    // برای جلوگیری از ثبت تکراری در صورت خطا و تلاش دوباره
    const createdCustomerId = useRef<number | null>(null);
    const createdCaseId = useRef<number | null>(null);

    useEffect(() => {
        axiosInstance.get("/department/api/v1/department/list/").then((r) => setDepartments(extractList<Department>(r.data))).catch(() => setDepartments([]));
        axiosInstance.get("/department/api/v1/department_step/").then((r) => setSteps(extractList<DepartmentStep>(r.data))).catch(() => setSteps([]));
        axiosInstance.get("/department/api/v1/department_employee/list/").then((r) => setEmployees(extractList<DepartmentEmployee>(r.data))).catch(() => setEmployees([]));
    }, []);

    useEffect(() => { setSelectedEmployees([]); setTaskStep(null); }, [department]);

    const filteredSteps = useMemo(() => department ? steps.filter((s) => s.department === department).sort((a, b) => a.order - b.order) : [], [steps, department]);
    const filteredEmployees = useMemo(() => department ? employees.filter((e) => e.department === department) : [], [employees, department]);

    const normalizedPhone = normalizePhoneNumber(phone);
    const customerValid = fullName.trim().length > 0 && PHONE_REGEX.test(normalizedPhone) && (createdCustomerId.current !== null || phoneAvail !== "taken");
    const caseValid = caseTitle.trim().length > 0;
    const taskValid = title.trim().length > 0 && department !== null && selectedEmployees.length > 0;

    const canNext = step === 0 ? customerValid : step === 1 ? caseValid : taskValid;

    const fetchResources = useCallback(async () => {
        try {
            setLoadingResources(true);
            const r = await axiosInstance.get("/tasks/api/v1/cases/resources/");
            setResources(extractList<CaseResource>(r.data));
        } catch { setResources([]); } finally { setLoadingResources(false); }
    }, []);
    useEffect(() => { fetchResources(); }, [fetchResources]);

    async function handleCreateResource() {
        const t = newResourceTitle.trim();
        if (!t || creatingResource) return;
        try {
            setCreatingResource(true);
            const r = await axiosInstance.post("/tasks/api/v1/cases/resources/create/", { title: t });
            const created = r.data as CaseResource;
            if (created?.id) { setResources((p) => [...p, created]); setSource(created.id); }
            else await fetchResources();
            setNewResourceTitle(""); setIsAddingResource(false);
        } catch { setError("خطا در افزودن منبع آشنایی"); } finally { setCreatingResource(false); }
    }
    async function handleDeleteResource(e: React.MouseEvent, id: number) {
        e.stopPropagation();
        if (deletingResourceId !== null) return;
        try {
            setDeletingResourceId(id);
            await axiosInstance.delete(`/tasks/api/v1/cases/resources/${id}/delete/`);
            setResources((p) => p.filter((r) => r.id !== id));
            setSource((s) => (s === id ? null : s));
        } catch { setError("خطا در حذف منبع آشنایی"); } finally { setDeletingResourceId(null); }
    }

    async function checkPhone(n: string) {
        if (!n || n === lastChecked.current) return;
        lastChecked.current = n;
        setPhoneAvail("checking");
        try {
            const list = await getCustomersList();
            setPhoneAvail(list.some((c) => normalizePhoneNumber(c.phone_number ?? "") === n) ? "taken" : "available");
        } catch { setPhoneAvail("idle"); }
    }
    function onPhoneChange(v: string) {
        const n = normalizePhoneNumber(v);
        setPhone(n); setError("");
        if (phoneTimer.current) clearTimeout(phoneTimer.current);
        setPhoneAvail("idle");
        if (!n) { lastChecked.current = ""; return; }
        phoneTimer.current = setTimeout(() => checkPhone(n), 600);
    }

    function handleClose() { if (!submitting) onClose(); }

    function next() {
        setError("");
        if (step === 0 && !customerValid) {
            setError(phoneAvail === "taken" ? "این شماره قبلاً ثبت شده است" : !fullName.trim() || !normalizedPhone ? "نام و شماره تماس اجباری‌ست" : "شماره موبایل معتبر نیست (مثال: 09123456789)");
            return;
        }
        if (step === 0 && phoneAvail === "checking") { setError("لطفاً صبر کنید، در حال بررسی شماره..."); return; }
        if (step < 2) setStep(step + 1);
        else handleSubmit();
    }

    async function handleSubmit() {
        if (!taskValid || submitting) return;
        setSubmitting(true); setError("");
        let phase = "مشتری";
        try {
            if (createdCustomerId.current === null) {
                phase = "مشتری";
                const res = await axiosInstance.post(apiRoutes.createCustomer, {
                    full_name: fullName.trim(),
                    phone_number: normalizedPhone,
                    company_name: company.trim(),
                    job_title: jobTitle.trim(), address: address.trim(), source, description: custDesc.trim(), status: custStatus,
                });
                createdCustomerId.current = res.data?.id ?? res.data?.data?.id ?? null;
                if (createdCustomerId.current === null) {
                    const list = await getCustomersList();
                    const found = list.find((c) => normalizePhoneNumber(c.phone_number ?? "") === normalizedPhone);
                    createdCustomerId.current = found?.id ?? null;
                }
                if (createdCustomerId.current === null) throw new Error("no customer id");
            }
            if (createdCaseId.current === null) {
                phase = "پرونده";
                const userId = localStorage.getItem("crm-user-id");
                const res = await axiosInstance.post(apiRoutes.createCase, {
                    customer: createdCustomerId.current,
                    created_by: userId ? Number(userId) : null,
                    title: caseTitle.trim(),
                    description: caseDesc.trim(),
                });
                createdCaseId.current = res.data?.id ?? res.data?.data?.id ?? null;
                if (createdCaseId.current === null) {
                    const lr = await axiosInstance.get(apiRoutes.cases);
                    const arr: any[] = Array.isArray(lr.data) ? lr.data : lr.data?.results ?? lr.data?.data ?? [];
                    const t = caseTitle.trim();
                    const cands = arr.filter((c) => c.title === t && Number(c.customer?.id ?? c.customer) === Number(createdCustomerId.current));
                    cands.sort((x, y) => Number(y.id) - Number(x.id));
                    createdCaseId.current = cands[0]?.id ?? null;
                }
                if (createdCaseId.current === null) throw new Error("no case id");
            }
            phase = "وظیفه";
            const fd = new FormData();
            fd.append("title", title.trim());
            fd.append("description", description.trim());
            fd.append("is_sales_order", isSalesOrder ? "true" : "false");
            fd.append("case", String(createdCaseId.current));
            fd.append("department", String(department));
            if (taskStep !== null) fd.append("current_step", String(taskStep));
            selectedEmployees.forEach((id) => fd.append("assigned_employee", String(id)));
            files.forEach((f) => fd.append("files", f));
            const created = await axiosInstance.post("/tasks/api/v1/tasks/create/", fd);
            if (isSalesOrder) notifySalesOrderCreated(created.data);
            onSuccess(); onClose();
        } catch (err) {
            const e = err as { response?: { data?: unknown } };
            console.error("create-from-scratch failed", phase, e.response?.data ?? err);
            const msg = e.response ? parseBackendError(e.response.data) : "خطایی رخ داد. دوباره تلاش کنید.";
            const saved = [createdCustomerId.current && "مشتری", createdCaseId.current && "پرونده"].filter(Boolean).join(" و ");
            setError(`ثبت ${phase} انجام نشد: ${msg}${saved ? ` (${saved} قبلاً ثبت شده و تکراری ساخته نمی‌شود)` : ""}`);
        } finally {
            setSubmitting(false);
        }
    }

    const toggleEmployee = (id: number) =>
        setSelectedEmployees((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);

    // مشتری/پرونده ثبت‌شده در تلاش قبلی قابل ویرایش نیستند
    const customerLocked = createdCustomerId.current !== null;
    const caseLocked = createdCaseId.current !== null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center px-4"
                style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(3px)" }}
                onClick={handleClose}
            >
                <motion.div
                    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                    onClick={(e) => e.stopPropagation()} dir="rtl"
                    className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border border-gray-100 bg-white shadow-sm dark:border-white/[0.06] dark:bg-[#0f172a]"
                >
                    <div className="flex shrink-0 items-center justify-between px-8 pb-5 pt-8">
                        <div>
                            <h3 className="text-[14px] font-extrabold text-gray-900 dark:text-white">ثبت وظیفه از صفر</h3>
                            <p className="mt-0.5 text-[11px] text-gray-400">مرحله {step + 1} از ۳ — {["اطلاعات مشتری", "اطلاعات پرونده", "اطلاعات وظیفه"][step]}</p>
                        </div>
                        <button type="button" onClick={handleClose} disabled={submitting}
                            className="flex h-8 w-8 items-center justify-center rounded-xl bg-gray-100 text-gray-400 transition-colors hover:text-gray-600 disabled:opacity-40 dark:bg-white/[0.05]">
                            <X size={15} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto px-8 pb-2">
                        <Stepper step={step} />

                        <AnimatePresence>
                            {error && (
                                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                                    className="mb-4 flex items-start gap-2.5 rounded-2xl bg-red-50 px-3.5 py-3 dark:bg-red-500/10">
                                    <AlertCircle size={14} className="mt-0.5 shrink-0 text-red-500" />
                                    <p className="flex-1 text-[11.5px] font-semibold leading-5 text-red-500 dark:text-red-400">{error}</p>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <AnimatePresence mode="wait">
                            <motion.div key={step} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}
                                transition={{ duration: 0.18 }} className="flex flex-col gap-4 pb-4">
                                {step === 0 && (
                                    <>
                                        <Field label="نام و نام خانوادگی" required>
                                            <input autoFocus value={fullName} disabled={customerLocked} onChange={(e) => { setFullName(e.target.value); setError(""); }}
                                                onKeyDown={(e) => e.key === "Enter" && canNext && next()}
                                                placeholder="مثلاً علی رضایی" className={`${inputCls} h-[48px]`} />
                                        </Field>
                                        <Field label="شماره موبایل" required>
                                            <input value={phone} disabled={customerLocked} onChange={(e) => onPhoneChange(e.target.value)}
                                                onKeyDown={(e) => e.key === "Enter" && canNext && next()}
                                                inputMode="tel" dir="ltr" placeholder="09123456789" className={`${inputCls} h-[48px] text-right ${phoneAvail === "taken" ? "!border-red-400" : ""}`} />
                                            {phoneAvail === "checking" && <span className="mt-1 block pr-1 text-[11px] text-gray-400">در حال بررسی شماره...</span>}
                                            {phoneAvail === "taken" && <span className="mt-1 block pr-1 text-[11px] font-semibold text-red-500">این شماره قبلاً ثبت شده</span>}
                                            {phoneAvail === "available" && <span className="mt-1 block pr-1 text-[11px] font-semibold text-green-500">شماره در دسترس است</span>}
                                        </Field>
                                        <Field label="نام شرکت (اختیاری)">
                                            <input value={company} disabled={customerLocked} onChange={(e) => setCompany(e.target.value)}
                                                onKeyDown={(e) => e.key === "Enter" && canNext && next()}
                                                className={`${inputCls} h-[48px]`} />
                                        </Field>
                                        <Field label="عنوان شغلی (اختیاری)">
                                            <input value={jobTitle} disabled={customerLocked} onChange={(e) => setJobTitle(e.target.value)} className={`${inputCls} h-[48px]`} />
                                        </Field>
                                        <Field label="آدرس (اختیاری)">
                                            <input value={address} disabled={customerLocked} onChange={(e) => setAddress(e.target.value)} className={`${inputCls} h-[48px]`} />
                                        </Field>
                                        <SourceSelect label="منبع آشنایی" options={resources} value={source} onChange={(id) => { setSource(id); setError(""); }}
                                            loading={loadingResources} isAdding={isAddingResource} newTitle={newResourceTitle} onNewTitleChange={setNewResourceTitle}
                                            onStartAdd={() => setIsAddingResource(true)} onCancelAdd={() => { setIsAddingResource(false); setNewResourceTitle(""); }}
                                            onConfirmAdd={handleCreateResource} creating={creatingResource} onDelete={handleDeleteResource} deletingId={deletingResourceId} />
                                        <NiceSelect label="وضعیت مشتری" options={STATUS_OPTIONS} value={custStatus} onChange={setCustStatus} disabled={customerLocked} />
                                        <Field label="توضیحات مشتری (اختیاری)">
                                            <textarea value={custDesc} disabled={customerLocked} onChange={(e) => setCustDesc(e.target.value)} rows={2} className={`${inputCls} py-3 resize-none`} />
                                        </Field>
                                    </>
                                )}

                                {step === 1 && (
                                    <>
                                        <div className="flex items-center gap-2.5 rounded-2xl bg-blue-50/60 px-3.5 py-2.5 dark:bg-blue-500/5">
                                            <User size={13} className="text-blue-500" />
                                            <span className="text-[11px] text-blue-500/80">مشتری:</span>
                                            <span className="truncate text-[12px] font-extrabold text-blue-700 dark:text-blue-300">{fullName}</span>
                                        </div>
                                        <Field label="عنوان پرونده" required>
                                            <input autoFocus value={caseTitle} disabled={caseLocked} onChange={(e) => { setCaseTitle(e.target.value); setError(""); }}
                                                onKeyDown={(e) => e.key === "Enter" && canNext && next()}
                                                className={`${inputCls} h-[48px]`} />
                                        </Field>
                                        <Field label="توضیحات (اختیاری)">
                                            <textarea value={caseDesc} rows={4} disabled={caseLocked} onChange={(e) => setCaseDesc(e.target.value)}
                                                className={`${inputCls} resize-none py-3`} />
                                        </Field>
                                    </>
                                )}

                                {step === 2 && (
                                    <>
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-blue-50/60 px-3.5 py-2.5 text-[11.5px] dark:bg-blue-500/5">
                                            <span className="font-extrabold text-blue-700 dark:text-blue-300">{fullName}</span>
                                            <span className="text-blue-300">‹</span>
                                            <span className="font-bold text-blue-600/80 dark:text-blue-300/80">{caseTitle}</span>
                                        </div>
                                        <Field label="عنوان وظیفه" required>
                                            <input autoFocus value={title} onChange={(e) => { setTitle(e.target.value); setError(""); }} className={`${inputCls} h-[48px]`} />
                                        </Field>
                                        <Field label="توضیحات (اختیاری)">
                                            <textarea value={description} rows={3} onChange={(e) => setDescription(e.target.value)} className={`${inputCls} resize-none py-3`} />
                                        </Field>
                                        <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-gray-100 bg-gray-50/70 px-3.5 py-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
                                            <input
                                                type="checkbox"
                                                checked={isSalesOrder}
                                                onChange={(e) => setIsSalesOrder(e.target.checked)}
                                                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="flex flex-col gap-0.5">
                                                <span className="text-[12px] font-bold text-gray-800 dark:text-gray-200">
                                                    سفارش فروش (ورود خودکار به گردش کار سفارش)
                                                </span>
                                                <span className="text-[11px] text-gray-500 dark:text-gray-400">
                                                    پس از ثبت، سفارش خودکار وارد فرایند سفارش می‌شود. سپس اقلام یا عکس سفارش را در صفحهٔ فرایند ثبت کنید؛ بدون آن، مدیر بازاریابی نمی‌تواند سفارش را تأیید کند.
                                                </span>
                                            </span>
                                        </label>
                                        <Field label="دپارتمان" required>
                                            <div className="flex flex-wrap gap-2">
                                                {departments.length === 0 && <span className="text-[11.5px] text-gray-400">دپارتمانی یافت نشد</span>}
                                                {departments.map((d) => (
                                                    <button key={d.id} type="button" onClick={() => { setDepartment(d.id); setError(""); }}
                                                        className={`rounded-full px-3.5 py-2 text-[12px] font-bold transition-colors ${department === d.id ? "bg-blue-600 text-white" : "bg-gray-50 text-gray-600 hover:bg-gray-100 dark:bg-white/[0.05] dark:text-gray-300"}`}>
                                                        {d.name}
                                                    </button>
                                                ))}
                                            </div>
                                        </Field>
                                        {department !== null && filteredSteps.length > 0 && (
                                            <Field label="مرحله شروع (اختیاری)">
                                                <div className="flex flex-wrap gap-2">
                                                    {filteredSteps.map((s) => (
                                                        <button key={s.id} type="button" onClick={() => setTaskStep(taskStep === s.id ? null : s.id)}
                                                            className={`rounded-full px-3.5 py-2 text-[12px] font-bold transition-colors ${taskStep === s.id ? "bg-blue-600 text-white" : "bg-gray-50 text-gray-600 hover:bg-gray-100 dark:bg-white/[0.05] dark:text-gray-300"}`}>
                                                            {s.name}
                                                        </button>
                                                    ))}
                                                </div>
                                            </Field>
                                        )}
                                        <Field label="کارمندان مسئول" required>
                                            {department === null ? (
                                                <p className="text-[11.5px] text-gray-400">ابتدا دپارتمان را انتخاب کنید</p>
                                            ) : filteredEmployees.length === 0 ? (
                                                <p className="text-[11.5px] text-gray-400">کارمندی در این دپارتمان نیست</p>
                                            ) : (
                                                <div className="flex flex-col gap-1.5">
                                                    {filteredEmployees.map((e) => {
                                                        const on = selectedEmployees.includes(e.employee);
                                                        return (
                                                            <button key={e.id} type="button" onClick={() => { toggleEmployee(e.employee); setError(""); }}
                                                                className={`flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-right transition-colors ${on ? "bg-blue-50 dark:bg-blue-500/10" : "bg-gray-50 hover:bg-gray-100 dark:bg-white/[0.03]"}`}>
                                                                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${on ? "bg-blue-600 text-white" : "bg-white text-gray-400 dark:bg-white/[0.06]"}`}>
                                                                    {on ? <Check size={13} strokeWidth={3} /> : <UserPlus size={12} />}
                                                                </span>
                                                                <span className={`flex-1 truncate text-[12.5px] font-bold ${on ? "text-blue-600 dark:text-blue-400" : "text-gray-800 dark:text-white"}`}>{e.employee_name}</span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </Field>
                                        <Field label="فایل‌ها (اختیاری)">
                                            <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-dashed border-gray-200 bg-gray-50/60 px-3.5 py-3 transition-colors hover:border-blue-400 dark:border-white/[0.1] dark:bg-white/[0.02]">
                                                <Upload size={14} className="text-gray-400" />
                                                <span className="text-[12px] font-bold text-gray-500 dark:text-gray-400">{files.length > 0 ? `${files.length} فایل انتخاب شد` : "افزودن فایل"}</span>
                                                <input type="file" multiple className="hidden" onChange={(e) => { setFiles((p) => [...p, ...Array.from(e.target.files ?? [])]); e.target.value = ""; }} />
                                            </label>
                                            {files.map((f, i) => (
                                                <div key={`${f.name}-${i}`} className="mt-1.5 flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2 dark:bg-white/[0.03]">
                                                    <Paperclip size={12} className="shrink-0 text-gray-400" />
                                                    <span className="min-w-0 flex-1 truncate text-[11.5px] font-semibold text-gray-600 dark:text-gray-300">{f.name}</span>
                                                    <button type="button" onClick={() => setFiles((p) => p.filter((_, j) => j !== i))} className="text-gray-400 hover:text-red-500"><X size={12} /></button>
                                                </div>
                                            ))}
                                        </Field>
                                    </>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 px-8 pb-8 pt-4">
                        {step > 0 && (
                            <button type="button" onClick={() => { setStep(step - 1); setError(""); }} disabled={submitting}
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-colors hover:bg-gray-200 disabled:opacity-40 dark:bg-white/[0.06] dark:text-gray-300">
                                <ArrowRight size={16} />
                            </button>
                        )}
                        <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={next} disabled={!canNext || submitting}
                            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-blue-600 text-[13px] font-bold text-white transition-colors hover:bg-blue-500 disabled:opacity-40">
                            {submitting ? <Loader size={15} className="animate-spin" /> : step < 2 ? "مرحله بعد" : <><Check size={14} strokeWidth={3} />ثبت نهایی</>}
                        </motion.button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
