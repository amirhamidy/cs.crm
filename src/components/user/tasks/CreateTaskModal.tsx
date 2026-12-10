"use client";
import { notifySalesOrderCreated } from "@/components/order-workflow/salesOrderNotice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { m, AnimatePresence, useReducedMotion } from "framer-motion";
import { Backdrop } from "@/components/ui/Backdrop";
import { panelMotion } from "@/lib/motion";
import { X, ChevronDown, Upload, Check, ClipboardList, Search, Paperclip, AlertCircle, UserPlus } from "lucide-react";
import axiosInstance from "@/lib/axiosInstance";
import { departmentsApi, fetchPage } from "@/lib/api";
import { apiRoutes } from "@/lib/apiRoutes";
import AsyncSelect, { type AsyncOption } from "@/components/ui/AsyncSelect";
import type { Customer } from "@/types/customer";

import { BusyContent } from "@/components/ui/Button";
interface Case {
    id: number;
    title: string;
    customer: number;
    created_by?: number;
    assigned_employee?: unknown;
    employees?: unknown;
}

interface Department {
    id: number;
    name: string;
}

interface DepartmentEmployee {
    id: number;
    employee: number;
    employee_name: string;
    department: number;
    department_name: string;
}

interface Employee {
    id: number;
    username?: string;
    user_id?: number;
    user?: number | { id?: number };
    user_detail?: {
        id?: number;
    };
}

interface TaskItem {
    id: number;
    case?: number | { id?: number };
    case_id?: number;
    caseId?: number;
    assigned_employee?: unknown;
    created_by?: number;
    creator?: number;
    user?: number;
}

interface Props {
    open: boolean;
    onClose: () => void;
    onSuccess: () => void;
    departments?: Department[];
    employees?: DepartmentEmployee[];
}

interface DepartmentStep {
    id: number;
    department: number;
    name: string;
    order: number;
}

interface Option {
    id: number;
    label: string;
    sub?: string;
}

const EMPTY_DEPARTMENTS: Department[] = [];
const EMPTY_EMPLOYEES: DepartmentEmployee[] = [];

const GRADIENTS = [
    "from-blue-500 to-indigo-500",
    "from-violet-500 to-fuchsia-500",
    "from-emerald-500 to-teal-500",
    "from-amber-500 to-orange-500",
    "from-rose-500 to-pink-500",
    "from-cyan-500 to-sky-500",
];

const gradientOf = (seed: number) =>
    GRADIENTS[Math.abs(seed) % GRADIENTS.length];

const initialOf = (text: string) =>
    (text || "").trim().charAt(0) || "؟";

function customerDisplayName(c: Customer) {
    return (
        c.full_name?.trim() ||
        [c.first_name, c.last_name].filter(Boolean).join(" ").trim() ||
        c.company_name?.trim() ||
        `مشتری #${c.id}`
    );
}

const customerToOption = (customer: Customer): AsyncOption => ({
    id: customer.id,
    label: customerDisplayName(customer),
    sub: customer.phone_number || undefined,
});

const caseToOption = (item: Case): AsyncOption => ({ id: item.id, label: item.title });

function extractList<T>(data: unknown): T[] {
    if (Array.isArray(data)) return data;

    if (data && typeof data === "object") {
        const obj = data as {
            results?: T[];
            data?: T[];
        };

        if (Array.isArray(obj.results)) return obj.results;
        if (Array.isArray(obj.data)) return obj.data;
    }

    return [];
}

function FloatingInput({
    label,
    id,
    value,
    onChange,
}: {
    label: string;
    id: string;
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <div className="relative">
            <input
                id={id}
                type="text"
                placeholder=" "
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="peer h-[52px] w-full rounded-2xl border border-gray-100 bg-gray-50 px-4 pt-4 text-[12.5px] font-bold text-gray-900 outline-none transition-colors focus:border-blue-500 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-white dark:focus:border-blue-500/50"
            />
            <label
                htmlFor={id}
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[12px] font-semibold text-gray-400 transition-all duration-200 peer-focus:top-[15px] peer-focus:text-[10px] peer-focus:text-blue-500 peer-[:not(:placeholder-shown)]:top-[15px] peer-[:not(:placeholder-shown)]:text-[10px]"
            >
                {label}
            </label>
        </div>
    );
}

function NiceSelect({
    label,
    options,
    value,
    onChange,
    placeholder,
    disabled,
    emptyText,
    multiple = false,
}: {
    label: string;
    options: Option[];
    value: number | number[] | null;
    onChange: (id: number | number[]) => void;
    placeholder: string;
    disabled?: boolean;
    emptyText: string;
    multiple?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const ref = useRef<HTMLDivElement>(null);

    const selectedValues = Array.isArray(value)
        ? value
        : value !== null
            ? [value]
            : [];

    const selectedOptions = options.filter((option) =>
        selectedValues.includes(option.id)
    );

    useEffect(() => {
        const handler = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    useEffect(() => {
        if (!open) setQuery("");
    }, [open]);

    useEffect(() => {
        if (disabled) setOpen(false);
    }, [disabled]);

    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        return q
            ? options.filter((option) => option.label.toLowerCase().includes(q))
            : options;
    }, [options, query]);

    const handleSelect = (id: number) => {
        if (!multiple) {
            onChange(id);
            setOpen(false);
            return;
        }

        const current = Array.isArray(value) ? value : [];
        onChange(
            current.includes(id)
                ? current.filter((item) => item !== id)
                : [...current, id]
        );
    };

    const displayText = multiple
        ? selectedOptions.length > 0
            ? `${selectedOptions.length} کارمند انتخاب شد`
            : placeholder
        : selectedOptions[0]?.label || placeholder;

    return (
        <div ref={ref} className="relative">
            <label className="mb-2 block text-[11.5px] font-bold text-gray-400">
                {label}
            </label>

            <button
                type="button"
                disabled={disabled}
                onClick={() => setOpen((value) => !value)}
                className={`flex h-[52px] w-full items-center gap-2.5 rounded-2xl border px-3 text-right transition-all duration-200 ${open
                    ? "border-blue-500 bg-blue-50/50 dark:border-blue-500/50 dark:bg-blue-500/[0.06]"
                    : "border-gray-100 bg-gray-50 hover:border-gray-200 dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:border-white/[0.12]"
                    } ${disabled
                        ? "cursor-not-allowed opacity-40"
                        : "cursor-pointer"
                    }`}
            >
                {selectedOptions.length > 0 && !multiple ? (
                    <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-[12px] font-extrabold text-white ${gradientOf(
                            selectedOptions[0].id
                        )}`}
                    >
                        {initialOf(selectedOptions[0].label)}
                    </span>
                ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gray-100 dark:bg-white/[0.06]">
                        {multiple ? (
                            <UserPlus size={13} className="text-gray-400" />
                        ) : (
                            <ChevronDown size={13} className="text-gray-400" />
                        )}
                    </span>
                )}

                <span className="min-w-0 flex-1">
                    <span
                        className={`block truncate text-[12.5px] font-bold ${selectedOptions.length > 0
                            ? "text-gray-900 dark:text-white"
                            : "text-gray-400"
                            }`}
                    >
                        {displayText}
                    </span>

                    {multiple && selectedOptions.length > 0 && (
                        <span className="mt-0.5 block truncate text-[10.5px] text-gray-400">
                            {selectedOptions.map((option) => option.label).join("، ")}
                        </span>
                    )}
                </span>

                <m.span
                    animate={{ rotate: open ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                >
                    <ChevronDown size={14} className="shrink-0 text-gray-400" />
                </m.span>
            </button>

            <AnimatePresence>
                {open && (
                    <m.div
                        initial={{ opacity: 0, y: -6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.97 }}
                        transition={{ type: "spring", damping: 24, stiffness: 340 }}
                        className="absolute z-50 mt-2 w-full origin-top overflow-hidden rounded-[1.5rem] border border-gray-100 bg-white shadow-xl shadow-black/5 dark:border-white/[0.08] dark:bg-[#111827] dark:shadow-black/40"
                    >
                        {options.length > 5 && (
                            <div className="border-b border-gray-100 px-3 py-2.5 dark:border-white/[0.06]">
                                <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2 dark:bg-white/[0.04]">
                                    <Search size={13} className="shrink-0 text-gray-400" />
                                    <input
                                        autoFocus
                                        value={query}
                                        onChange={(e) => setQuery(e.target.value)}
                                        placeholder="جستجو..."
                                        className="w-full bg-transparent text-[12px] font-semibold text-gray-900 outline-none placeholder:text-gray-400 dark:text-white"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="max-h-56 overflow-y-auto p-1.5">
                            {visible.length === 0 ? (
                                <p className="py-6 text-center text-[12px] text-gray-400">
                                    {emptyText}
                                </p>
                            ) : (
                                visible.map((option, index) => {
                                    const active = selectedValues.includes(option.id);

                                    return (
                                        <m.button
                                            key={option.id}
                                            type="button"
                                            initial={{ opacity: 0, x: 6 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: index * 0.02 }}
                                            onClick={() => handleSelect(option.id)}
                                            className={`flex w-full items-center gap-2.5 rounded-2xl px-2.5 py-2 text-right transition-colors ${active
                                                ? "bg-blue-50 dark:bg-blue-500/10"
                                                : "hover:bg-gray-50 dark:hover:bg-white/[0.04]"
                                                }`}
                                        >
                                            <span
                                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-[12px] font-extrabold text-white ${gradientOf(
                                                    option.id
                                                )}`}
                                            >
                                                {initialOf(option.label)}
                                            </span>

                                            <span className="min-w-0 flex-1">
                                                <span
                                                    className={`block truncate text-[12.5px] font-bold ${active
                                                        ? "text-blue-600 dark:text-blue-400"
                                                        : "text-gray-900 dark:text-white"
                                                        }`}
                                                >
                                                    {option.label}
                                                </span>
                                                {option.sub && (
                                                    <span className="mt-0.5 block truncate text-[10.5px] text-gray-400">
                                                        {option.sub}
                                                    </span>
                                                )}
                                            </span>

                                            {active && (
                                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600">
                                                    <Check
                                                        size={11}
                                                        className="text-white"
                                                        strokeWidth={3}
                                                    />
                                                </span>
                                            )}
                                        </m.button>
                                    );
                                })
                            )}
                        </div>
                    </m.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default function CreateTaskModal({
    open,
    onClose,
    onSuccess,
    departments: initialDepartments = EMPTY_DEPARTMENTS,
    employees: initialEmployees = EMPTY_EMPLOYEES,
}: Props) {
    const reduced = useReducedMotion() ?? false;
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [departmentList, setDepartmentList] = useState<Department[]>(initialDepartments);
    const [employeeList, setEmployeeList] = useState<DepartmentEmployee[]>(initialEmployees);
    const [selectedCustomer, setSelectedCustomer] = useState<number | null>(null);
    const [selectedCustomerOpt, setSelectedCustomerOpt] = useState<AsyncOption | null>(null);
    const [selectedCaseOpt, setSelectedCaseOpt] = useState<AsyncOption | null>(null);
    const [selectedCase, setSelectedCase] = useState<number | null>(null);
    const [selectedDepartment, setSelectedDepartment] = useState<number | null>(null);
    const [departmentSteps, setDepartmentSteps] = useState<DepartmentStep[]>([]);
    const [selectedStep, setSelectedStep] = useState<number | null>(null);

    const [selectedEmployees, setSelectedEmployees] = useState<number[]>([]);
    const [title, setTitle] = useState("");
    const [files, setFiles] = useState<File[]>([]);
    const [isSalesOrder, setIsSalesOrder] = useState(false);

    const requestIdRef = useRef(0);

    useEffect(() => {
        if (!open) return;

        let cancelled = false;
        const requestId = ++requestIdRef.current;

        const isCurrentRequest = () =>
            !cancelled && requestId === requestIdRef.current;

        if (initialDepartments.length === 0) {
            departmentsApi
                .list()
                .then((response) => {
                    if (!isCurrentRequest()) return;
                    setDepartmentList(extractList<Department>(response));
                })
                .catch(() => {
                    if (isCurrentRequest()) setDepartmentList([]);
                });
        } else {
            setDepartmentList(initialDepartments);
        }

        axiosInstance
            .get("/department/api/v1/department_step/")
            .then((r) => {
                if (!isCurrentRequest()) return;
                setDepartmentSteps(extractList<DepartmentStep>(r.data));
            })
            .catch(() => {
                if (isCurrentRequest()) setDepartmentSteps([]);
            });

        departmentsApi
            .employees()
            .then((response) => {
                if (!isCurrentRequest()) return;
                setEmployeeList(extractList<DepartmentEmployee>(response));
            })
            .catch(() => {
                if (isCurrentRequest()) setEmployeeList(initialEmployees);
            });

        return () => {
            cancelled = true;
        };
    }, [open, initialDepartments, initialEmployees]);

    useEffect(() => {
        setSelectedEmployees([]);
        setSelectedStep(null);
    }, [selectedDepartment]);

    useEffect(() => {
        setSelectedCase(null);
        setSelectedCaseOpt(null);
    }, [selectedCustomer]);

    const fetchCustomers = useCallback(
        (p: { page: number; page_size: number; search?: string }, signal: AbortSignal) =>
            fetchPage<Customer>(apiRoutes.customers, p, signal),
        []
    );
    const fetchCases = useCallback(
        (p: { page: number; page_size: number; search?: string }, signal: AbortSignal) =>
            fetchPage<Case>(apiRoutes.cases, { ...p, customer: selectedCustomer }, signal),
        [selectedCustomer]
    );

    const filteredEmployees = useMemo(() => {
        if (!selectedDepartment) return [];

        return employeeList.filter(
            (employee) => Number(employee.department) === Number(selectedDepartment)
        );
    }, [employeeList, selectedDepartment]);

    const filteredSteps = useMemo(() => {
        if (!selectedDepartment) return [];

        return departmentSteps
            .filter((step) => Number(step.department) === Number(selectedDepartment))
            .sort((a, b) => a.order - b.order);
    }, [departmentSteps, selectedDepartment]);

    const canSubmit =
        title.trim().length > 0 &&
        selectedCase !== null &&
        selectedDepartment !== null &&
        selectedEmployees.length > 0 &&
        !submitting;

    function resetAll() {
        setSelectedCustomer(null);
        setSelectedCustomerOpt(null);
        setSelectedCaseOpt(null);
        setSelectedCase(null);
        setSelectedDepartment(null);
        setSelectedStep(null);
        setSelectedEmployees([]);
        setTitle("");
        setFiles([]);
        setIsSalesOrder(false);
        setSubmitError("");
    }

    function handleClose() {
        if (submitting) return;
        resetAll();
        onClose();
    }

    function parseBackendError(data: unknown): string {
        if (!data) return "خطایی رخ داد. دوباره تلاش کنید.";
        if (typeof data === "string") return data;
        if (Array.isArray(data)) return String(data[0]);

        if (typeof data === "object" && data !== null) {
            const first = Object.values(data as Record<string, unknown>)[0];

            if (Array.isArray(first)) return String(first[0]);
            if (typeof first === "string") return first;
        }

        return "خطایی رخ داد. دوباره تلاش کنید.";
    }

    async function handleSubmit() {
        if (!canSubmit) return;

        setSubmitError("");
        setSubmitting(true);

        try {
            const formData = new FormData();

            formData.append("title", title);
            formData.append("is_sales_order", isSalesOrder ? "true" : "false");
            formData.append("case", String(selectedCase));
            formData.append("department", String(selectedDepartment));

            if (selectedStep !== null) {
                formData.append("current_step", String(selectedStep));
            }

            selectedEmployees.forEach((id) => {
                formData.append("assigned_employee", String(id));
            });

            files.forEach((file) => {
                formData.append("files", file);
            });

            const created = await axiosInstance.post("/tasks/api/v1/tasks/create/", formData);
            if (isSalesOrder) notifySalesOrderCreated(created.data);

            onSuccess();
            resetAll();
            onClose();
        } catch (error) {
            const e = error as {
                response?: {
                    data?: unknown;
                };
            };

            setSubmitError(parseBackendError(e.response?.data));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <AnimatePresence>
            {open && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center px-4"
                >
                    <Backdrop onClick={handleClose} />
                    <m.div
                        {...panelMotion(false, reduced)}
                        dir="rtl"
                        className="relative flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border border-gray-100 bg-white shadow-sm dark:border-white/[0.06] dark:bg-[#111827]"
                    >
                        <div className="flex shrink-0 items-center justify-between px-8 pb-6 pt-8">
                            <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-500/10">
                                    <ClipboardList size={15} className="text-blue-500" />
                                </div>
                                <div>
                                    <h3 className="text-[14px] font-extrabold text-gray-900 dark:text-white">
                                        ایجاد وظیفه
                                    </h3>
                                    <p className="mt-0.5 text-[11px] text-gray-400">
                                        عنوان، ارجاع و مسئولین
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handleClose}
                                disabled={submitting}
                                className="flex h-8 w-8 items-center justify-center rounded-xl bg-gray-100 text-gray-400 transition-colors hover:text-gray-600 disabled:opacity-40 dark:bg-white/[0.05] dark:hover:text-gray-300"
                            >
                                <X size={15} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto px-8 pb-2">
                            <div className="flex flex-col gap-4">
                                <AnimatePresence>
                                    {submitError && (
                                        <m.div
                                            initial={{ opacity: 0, y: 6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 4 }}
                                            className="flex items-start gap-2.5 rounded-2xl bg-red-50 px-3.5 py-3 dark:bg-red-500/10"
                                        >
                                            <AlertCircle
                                                size={14}
                                                className="mt-0.5 shrink-0 text-red-500"
                                            />
                                            <p className="flex-1 text-[11.5px] font-semibold leading-5 text-red-500 dark:text-red-400">
                                                {submitError}
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => setSubmitError("")}
                                                className="shrink-0 text-red-400 transition-colors hover:text-red-600"
                                            >
                                                <X size={13} />
                                            </button>
                                        </m.div>
                                    )}
                                </AnimatePresence>

                                <AsyncSelect
                                    label="مشتری"
                                    placeholder="انتخاب مشتری"
                                    emptyText="مشتری‌ای برای شما یافت نشد"
                                    fetcher={fetchCustomers}
                                    toOption={customerToOption}
                                    value={selectedCustomer}
                                    selected={selectedCustomerOpt}
                                    onChange={(option) => {
                                        setSelectedCustomer(option.id);
                                        setSelectedCustomerOpt(option);
                                        setSubmitError("");
                                    }}
                                />

                                <AsyncSelect
                                    label="پرونده"
                                    placeholder={
                                        selectedCustomer
                                            ? "انتخاب پرونده"
                                            : "ابتدا مشتری را انتخاب کنید"
                                    }
                                    emptyText="پرونده‌ای برای این مشتری یافت نشد"
                                    disabled={!selectedCustomer}
                                    fetcher={fetchCases}
                                    toOption={caseToOption}
                                    depsKey={selectedCustomer}
                                    value={selectedCase}
                                    selected={selectedCaseOpt}
                                    onChange={(option) => {
                                        setSelectedCase(option.id);
                                        setSelectedCaseOpt(option);
                                        setSubmitError("");
                                    }}
                                />

                                <FloatingInput
                                    id="task_title"
                                    label="عنوان وظیفه"
                                    value={title}
                                    onChange={(value) => {
                                        setTitle(value);
                                        setSubmitError("");
                                    }}
                                />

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

                                <NiceSelect
                                    label="دپارتمان"
                                    placeholder="انتخاب دپارتمان"
                                    emptyText="دپارتمانی یافت نشد"
                                    options={departmentList.map((department) => ({
                                        id: department.id,
                                        label: department.name,
                                    }))}
                                    value={selectedDepartment}
                                    onChange={(id) => {
                                        setSelectedDepartment(id as number);
                                        setSubmitError("");
                                    }}
                                />

                                <NiceSelect
                                    label="مرحله شروع وظیفه (اختیاری)"
                                    placeholder={
                                        selectedDepartment
                                            ? "انتخاب مرحله شروع"
                                            : "ابتدا دپارتمان را انتخاب کنید"
                                    }
                                    emptyText="مرحله‌ای برای این دپارتمان یافت نشد"
                                    disabled={!selectedDepartment || filteredSteps.length === 0}
                                    options={filteredSteps.map((step) => ({
                                        id: step.id,
                                        label: step.name,
                                    }))}
                                    value={selectedStep}
                                    onChange={(id) => {
                                        setSelectedStep(id as number);
                                        setSubmitError("");
                                    }}
                                />

                                <NiceSelect
                                    label="کارمندان مسئول"
                                    placeholder={
                                        selectedDepartment
                                            ? "انتخاب کارمند"
                                            : "ابتدا دپارتمان را انتخاب کنید"
                                    }
                                    emptyText="کارمندی در این دپارتمان نیست"
                                    disabled={!selectedDepartment}
                                    multiple
                                    options={filteredEmployees.map((employee) => ({
                                        id: employee.employee,
                                        label: employee.employee_name,
                                        sub: employee.department_name,
                                    }))}
                                    value={selectedEmployees}
                                    onChange={(ids) => {
                                        setSelectedEmployees(ids as number[]);
                                        setSubmitError("");
                                    }}
                                />

                                <div>
                                    <label className="mb-2 block text-[11.5px] font-bold text-gray-400">
                                        فایل‌ها (اختیاری)
                                    </label>
                                    <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-dashed border-gray-200 bg-gray-50/60 px-3.5 py-3 transition-colors hover:border-blue-400 hover:bg-blue-50/40 dark:border-white/[0.1] dark:bg-white/[0.02] dark:hover:border-blue-500/40 dark:hover:bg-blue-500/[0.05]">
                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-gray-400 shadow-sm dark:bg-white/[0.06]">
                                            <Upload size={14} />
                                        </span>
                                        <span className="text-[12px] font-bold text-gray-500 dark:text-gray-400">
                                            {files.length > 0
                                                ? `${files.length} فایل انتخاب شد`
                                                : "افزودن فایل"}
                                        </span>
                                        <input
                                            type="file"
                                            multiple
                                            className="hidden"
                                            onChange={(e) =>
                                                setFiles((previous) => [
                                                    ...previous,
                                                    ...Array.from(e.target.files ?? []),
                                                ])
                                            }
                                        />
                                    </label>

                                    <AnimatePresence>
                                        {files.length > 0 && (
                                            <m.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: "auto" }}
                                                exit={{ opacity: 0, height: 0 }}
                                                className="mt-2 flex flex-col gap-1.5 overflow-hidden"
                                            >
                                                {files.map((file, index) => (
                                                    <m.div
                                                        key={`${file.name}-${index}`}
                                                        initial={{ opacity: 0, x: 8 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        exit={{ opacity: 0, x: 8 }}
                                                        transition={{ delay: index * 0.03 }}
                                                        className="flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2 dark:bg-white/[0.03]"
                                                    >
                                                        <Paperclip
                                                            size={12}
                                                            className="shrink-0 text-gray-400"
                                                        />
                                                        <span className="min-w-0 flex-1 truncate text-[11.5px] font-semibold text-gray-600 dark:text-gray-300">
                                                            {file.name}
                                                        </span>
                                                        <button type="button" onClick={() => { const url = URL.createObjectURL(file); window.open(url, "_blank", "noopener,noreferrer"); setTimeout(() => URL.revokeObjectURL(url), 60000); }} className="shrink-0 cursor-pointer rounded-lg bg-blue-50 px-2.5 py-1 text-[10.5px] font-bold text-blue-600 transition-colors hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:hover:bg-blue-500/20">مشاهده</button>
<button
                                                            type="button"
                                                            onClick={() =>
                                                                setFiles((previous) =>
                                                                    previous.filter(
                                                                        (_, itemIndex) =>
                                                                            itemIndex !== index
                                                                    )
                                                                )
                                                            }
                                                            className="shrink-0 text-gray-400 transition-colors hover:text-red-500"
                                                        >
                                                            <X size={12} />
                                                        </button>
                                                    </m.div>
                                                ))}
                                            </m.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 px-8 pb-8 pt-5">
                            <m.button
                                type="button"
                                whileTap={{ scale: 0.97 }}
                                onClick={handleSubmit}
                                disabled={!canSubmit}
                                className="relative flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-blue-600 text-[13px] font-bold text-white transition-colors hover:bg-blue-500 disabled:opacity-40"
                            >
                                <BusyContent busy={submitting}>
                                    <>
                                        <Check size={14} strokeWidth={3} />
                                        ثبت وظیفه
                                    </>
                                </BusyContent>
                            </m.button>
                        </div>
                    </m.div>
                </div>
            )}
        </AnimatePresence>
    );
}
