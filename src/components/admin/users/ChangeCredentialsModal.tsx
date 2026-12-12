"use client";

import { useState, useEffect, forwardRef, type InputHTMLAttributes } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader, KeyRound, Eye, EyeOff } from "lucide-react";
import type { ApiEmployee } from "@/types/users";
import { accountsApi } from "@/lib/api";

interface ChangeCredentialsModalProps {
    isOpen: boolean;
    onClose: () => void;
    employee: ApiEmployee;
    onUpdated: (updatedEmployee: ApiEmployee) => void;
}

interface FloatingInputProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    id: string;
}

const FloatingInput = forwardRef<HTMLInputElement, FloatingInputProps>(
    ({ label, id, className = "", ...props }, ref) => (
        <div className="relative">
            <input
                ref={ref}
                id={id}
                placeholder=" "
                autoComplete="new-password"
                className={`
                    peer w-full border border-gray-200 rounded-4xl
                    px-5 py-3 text-sm text-black outline-none
                    transition-all duration-200
                    focus:border-gray-400
                    dark:bg-white/[0.04] dark:border-white/[0.08] dark:text-white
                    dark:focus:border-indigo-500
                    ${className}
                `}
                {...props}
            />
            <label
                htmlFor={id}
                className="
                    absolute right-5 top-1/2 -translate-y-1/2
                    text-sm text-gray-400 pointer-events-none
                    transition-all duration-200
                    bg-white dark:bg-[#0f172a] px-1.5 rounded
                    peer-focus:top-0 peer-focus:text-xs peer-focus:text-gray-500
                    peer-[:not(:placeholder-shown)]:top-0
                    peer-[:not(:placeholder-shown)]:text-xs
                    peer-[:not(:placeholder-shown)]:text-gray-500
                "
            >
                {label}
            </label>
        </div>
    )
);
FloatingInput.displayName = "FloatingInput";

function getErrorMessage(err: unknown, fallback: string): string {
    if (typeof err === "object" && err !== null) {
        const error = err as {
            response?: {
                data?: {
                    detail?: string;
                    username?: string | string[];
                    password?: string | string[];
                    non_field_errors?: string | string[];
                };
                status?: number;
            };
        };

        const data = error.response?.data;
        if (data) {
            if (typeof data.detail === "string") return data.detail;
            if (typeof data.username === "string") return data.username;
            if (Array.isArray(data.username) && data.username[0]) return data.username[0];
            if (typeof data.password === "string") return data.password;
            if (Array.isArray(data.password) && data.password[0]) return data.password[0];
            if (typeof data.non_field_errors === "string") return data.non_field_errors;
            if (Array.isArray(data.non_field_errors) && data.non_field_errors[0]) return data.non_field_errors[0];
        }

        if (error.response?.status === 404) {
            return "کارمند یافت نشد یا شما دسترسی به ویرایش آن ندارید";
        }
        if (error.response?.status === 403) {
            return "شما دسترسی به این عملیات ندارید";
        }
    }
    return fallback;
}

export default function ChangeCredentialsModal({
    isOpen,
    onClose,
    employee,
    onUpdated,
}: ChangeCredentialsModalProps) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        if (!isOpen) return;

        setUsername(employee.username || "");
        setPassword("");
        setShowPassword(false);
        setError("");
        setSuccess("");
    }, [isOpen, employee]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        const trimmedUsername = username.trim();
        const trimmedPassword = password.trim();

        if (!trimmedUsername && !trimmedPassword) {
            setError("حداقل یکی از فیلدها باید پر شود");
            return;
        }

        if (trimmedPassword && trimmedPassword.length < 3) {
            setError("رمز عبور باید حداقل ۳ کاراکتر باشد");
            return;
        }

        setLoading(true);
        setError("");
        setSuccess("");

        try {
            const payload: { username?: string; password?: string } = {};
            
            if (trimmedUsername && trimmedUsername !== employee.username) {
                payload.username = trimmedUsername;
            }
            
            if (trimmedPassword) {
                payload.password = trimmedPassword;
            }

            if (Object.keys(payload).length === 0) {
                setError("هیچ تغییری انجام نشده است");
                setLoading(false);
                return;
            }

            const result = await accountsApi.employees.updateCredentials(employee.id, payload);

            setSuccess(result.detail || "اطلاعات ورود با موفقیت تغییر کرد");
            
            // Update employee data with new username if changed
            if (payload.username) {
                const updatedEmployee = {
                    ...employee,
                    username: result.username || payload.username,
                };
                onUpdated(updatedEmployee);
            }

            setTimeout(() => {
                onClose();
            }, 1500);
        } catch (err) {
            setError(getErrorMessage(err, "خطا در تغییر اطلاعات ورود"));
        } finally {
            setLoading(false);
        }
    }

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center px-4"
                    style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(3px)" }}
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 16 }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                        className="w-full max-w-sm rounded-[2rem] border border-gray-100 bg-white p-8 shadow-sm dark:border-white/[0.06] dark:bg-[#0f172a]"
                        onClick={(e) => e.stopPropagation()}
                        dir="rtl"
                    >
                        <div className="mb-6 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/10">
                                    <KeyRound size={15} className="text-indigo-500" />
                                </div>
                                <div>
                                    <h3 className="text-[14px] font-extrabold text-gray-900 dark:text-white">
                                        تغییر اطلاعات ورود
                                    </h3>
                                    <p className="mt-0.5 text-[11px] text-gray-400">
                                        {employee.full_name || employee.username}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={loading}
                                className="flex h-8 w-8 items-center justify-center rounded-xl bg-gray-100 text-gray-400 transition-colors hover:text-gray-600 disabled:opacity-40 dark:bg-white/[0.05] dark:hover:text-gray-300"
                            >
                                <X size={15} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} autoComplete="off" className="flex flex-col gap-6">
                            <FloatingInput
                                label="نام کاربری جدید"
                                id="new_username"
                                type="text"
                                value={username}
                                onChange={(e) => {
                                    setUsername(e.target.value);
                                    setError("");
                                    setSuccess("");
                                }}
                                dir="ltr"
                                maxLength={150}
                            />

                            <div className="relative">
                                <FloatingInput
                                    label="رمز عبور جدید"
                                    id="new_password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        setError("");
                                        setSuccess("");
                                    }}
                                    dir="ltr"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-gray-300"
                                    tabIndex={-1}
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>

                            <p className="text-[11px] text-gray-500 dark:text-gray-400 -mt-3">
                                هر دو فیلد اختیاری هستند. رمز عبور باید حداقل ۳ کاراکتر باشد.
                            </p>

                            {error && (
                                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-500/20 dark:bg-red-500/10">
                                    <p className="text-center text-[11.5px] font-semibold text-red-600 dark:text-red-400">
                                        {error}
                                    </p>
                                </div>
                            )}

                            {success && (
                                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-500/20 dark:bg-emerald-500/10">
                                    <p className="text-center text-[11.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                                        {success}
                                    </p>
                                </div>
                            )}

                            <motion.button
                                type="submit"
                                disabled={loading || !!success}
                                whileTap={{ scale: 0.97 }}
                                className="flex items-center justify-center rounded-full bg-indigo-600 py-3 text-sm font-bold text-white transition-colors hover:bg-indigo-500 disabled:opacity-50"
                            >
                                {loading ? (
                                    <Loader size={18} className="animate-spin" />
                                ) : success ? (
                                    "تغییر یافت ✓"
                                ) : (
                                    "ذخیره تغییرات"
                                )}
                            </motion.button>
                        </form>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
