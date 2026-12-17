"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowRight, Loader2, Lock, RotateCcw, Save, Users } from "lucide-react";
import { toast } from "@/components/notifications/toast";
import { Skeleton } from "@/components/ui/Skeleton";
import { rolesApi } from "@/lib/api/roles";
import { apiMessage } from "@/lib/apiMessage";
import {
  cloneState,
  diffCount,
  emptyState,
  stateFromRole,
  toPayloadRows,
  totals,
  unknownRows,
  type PermState,
} from "@/lib/permissionModel";
import { ACTION_LABEL, PERM_ACTIONS, type Role } from "@/types/roles";
import PermissionMatrix from "./PermissionMatrix";
import RoleUsersPanel from "./RoleUsersPanel";
import { ACTION_STYLE, CARD, INPUT } from "./roleUi";

type Tab = "access" | "users";

function Editor() {
  const router = useRouter();
  const params = useSearchParams();
  const idParam = params.get("id");
  const roleId = idParam && Number.isFinite(Number(idParam)) ? Number(idParam) : null;

  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(roleId !== null);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [perms, setPerms] = useState<PermState>(emptyState);
  const [baseline, setBaseline] = useState<PermState>(emptyState);
  const [baseName, setBaseName] = useState("");
  const [baseDesc, setBaseDesc] = useState("");
  const [nameError, setNameError] = useState("");
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<Tab>(params.get("tab") === "users" ? "users" : "access");
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const apply = useCallback((r: Role) => {
    const state = stateFromRole(r);
    setRole(r);
    setName(r.name);
    setDescription(r.description ?? "");
    setPerms(cloneState(state));
    setBaseline(cloneState(state));
    setBaseName(r.name);
    setBaseDesc(r.description ?? "");
  }, []);

  const load = useCallback(async () => {
    if (roleId === null) return;
    setLoading(true);
    setLoadError("");
    try {
      const r = await rolesApi.get(roleId);
      if (alive.current) apply(r);
    } catch (err) {
      if (alive.current) setLoadError(apiMessage(err, "نقش پیدا نشد"));
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [roleId, apply]);

  useEffect(() => {
    void load();
  }, [load]);

  const changes = useMemo(() => diffCount(perms, baseline), [perms, baseline]);
  const metaChanged = name.trim() !== baseName.trim() || description.trim() !== baseDesc.trim();
  const dirty = changes > 0 || metaChanged || (roleId === null && name.trim() !== "");
  const t = useMemo(() => totals(perms), [perms]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError("نام نقش الزامی است.");
      setTab("access");
      document.getElementById("role-name")?.focus();
      return;
    }
    setNameError("");
    setSaving(true);
    try {
      const payload = {
        name: trimmed,
        description: description.trim(),
        permissions: toPayloadRows(perms, unknownRows(role)),
      };
      if (roleId === null) {
        const created = await rolesApi.create(payload);
        toast.success("نقش ساخته شد");
        router.replace(`/admin/roles/edit/?id=${created.id}`);
      } else {
        const updated = await rolesApi.update(roleId, payload);
        apply(updated);
        toast.success("تغییرات نقش ذخیره شد");
      }
    } catch (err) {
      const message = apiMessage(err, "ذخیره‌ی نقش انجام نشد");
      setNameError(/نام/.test(message) ? message : "");
      toast.error(message);
    } finally {
      if (alive.current) setSaving(false);
    }
  };

  const revert = () => {
    setPerms(cloneState(baseline));
    setName(baseName);
    setDescription(baseDesc);
    setNameError("");
  };

  const goBack = () => {
    if (dirty && !window.confirm("تغییرات ذخیره‌نشده از بین می‌رود. خارج می‌شوید؟")) return;
    router.push("/admin/roles/");
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4 p-3 sm:p-4 md:p-6" dir="rtl">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-36 rounded-[1.5rem]" />
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-[1.5rem]" />
        ))}
      </div>
    );
  }

  if (loadError) {
    return (
      <div
        className="m-6 flex h-64 flex-col items-center justify-center gap-3 rounded-3xl border border-red-500/20 bg-red-500/5"
        dir="rtl"
      >
        <AlertCircle size={28} className="text-red-500" />
        <p className="text-[13px] font-bold text-red-500">{loadError}</p>
        <button
          type="button"
          onClick={() => router.push("/admin/roles/")}
          className="rounded-2xl bg-indigo-600 px-4 py-2 text-[12px] font-extrabold text-white transition-transform active:scale-95"
        >
          بازگشت به فهرست
        </button>
      </div>
    );
  }

  const isNew = roleId === null;

  return (
    <div className="flex flex-col gap-4 p-3 pb-28 sm:p-4 md:p-6 md:pb-28" dir="rtl">
      {/* ---------- سربرگ ---------- */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={goBack}
            aria-label="بازگشت به فهرست نقش‌ها"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-gray-300"
          >
            <ArrowRight size={15} />
          </button>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/[0.09]">
            <Lock size={16} className="text-indigo-500" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-[14px] font-extrabold text-gray-900 dark:text-white">
              {isNew ? "نقش جدید" : name || "نقش بدون نام"}
            </h1>
            <p className="mt-0.5 text-[11.5px] text-gray-500 dark:text-gray-400">
              {t.sections.toLocaleString("fa-IR")} بخش از سایدبار دارای دسترسی
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PERM_ACTIONS.map((a) => (
            <span
              key={a}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900/[0.04] px-2.5 py-1.5 text-[11.5px] font-bold text-gray-600 dark:bg-white/[0.05] dark:text-gray-300"
            >
              <span className={`h-2 w-2 rounded-full ${t[a] ? ACTION_STYLE[a].dot : "bg-gray-300 dark:bg-gray-700"}`} />
              {ACTION_LABEL[a]}
              <span className="font-extrabold">{t[a].toLocaleString("fa-IR")}</span>
            </span>
          ))}
        </div>
      </div>

      {/* ---------- نام و توضیحات ---------- */}
      <div className={`${CARD} grid grid-cols-1 gap-3 p-4 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]`}>
        <div>
          <label htmlFor="role-name" className="mb-1.5 block text-[11.5px] font-bold text-gray-600 dark:text-gray-300">
            نام نقش
          </label>
          <input
            id="role-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError("");
            }}
            maxLength={100}
            placeholder="مثلاً کارمند فروش"
            aria-invalid={!!nameError}
            className={`${INPUT} ${nameError ? "border-red-400 focus:border-red-400" : ""}`}
          />
          {nameError && <p className="mt-1 text-[11px] font-semibold text-red-500">{nameError}</p>}
        </div>
        <div>
          <label htmlFor="role-desc" className="mb-1.5 block text-[11.5px] font-bold text-gray-600 dark:text-gray-300">
            توضیحات (اختیاری)
          </label>
          <input
            id="role-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="این نقش برای چه کسانی است؟"
            className={INPUT}
          />
        </div>
      </div>

      {/* ---------- تب‌ها ---------- */}
      <div className="flex items-center gap-1 self-start rounded-2xl bg-slate-900/5 p-1 dark:bg-white/5" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "access"}
          onClick={() => setTab("access")}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12px] font-bold transition-colors ${
            tab === "access"
              ? "bg-white text-indigo-600 shadow-sm dark:bg-white/10 dark:text-indigo-300"
              : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          }`}
        >
          <Lock size={13} />
          دسترسی‌ها
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "users"}
          disabled={isNew}
          title={isNew ? "اول نقش را ذخیره کنید" : undefined}
          onClick={() => setTab("users")}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            tab === "users"
              ? "bg-white text-indigo-600 shadow-sm dark:bg-white/10 dark:text-indigo-300"
              : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          }`}
        >
          <Users size={13} />
          کارمندان این نقش
          {role && <span className="font-extrabold">{role.user_count.toLocaleString("fa-IR")}</span>}
        </button>
      </div>

      {tab === "access" ? (
        <PermissionMatrix state={perms} onChange={setPerms} />
      ) : (
        roleId !== null && (
          <RoleUsersPanel
            key={roleId}
            roleId={roleId}
            onSaved={(count) => setRole((r) => (r ? { ...r, user_count: count } : r))}
          />
        )
      )}

      {/* ---------- نوار ذخیره ---------- */}
      <AnimatePresence>
        {dirty && tab === "access" && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-x-3 bottom-4 z-30 mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-[1.5rem] border border-gray-200/70 bg-white/95 px-4 py-3 shadow-2xl backdrop-blur-md md:right-[17rem] dark:border-white/10 dark:bg-slate-900/95"
          >
            <p className="text-[12px] font-bold text-gray-700 dark:text-gray-200">
              {isNew
                ? "نقش هنوز ذخیره نشده است"
                : `${(changes + (metaChanged ? 1 : 0)).toLocaleString("fa-IR")} تغییر ذخیره‌نشده`}
            </p>
            <div className="flex items-center gap-2">
              {!isNew && (
                <button
                  type="button"
                  onClick={revert}
                  disabled={saving}
                  className="flex h-9 items-center gap-1.5 rounded-xl bg-slate-900/5 px-3 text-[12px] font-bold text-gray-600 transition-colors hover:bg-slate-900/10 disabled:opacity-50 dark:bg-white/5 dark:text-gray-300"
                >
                  <RotateCcw size={13} />
                  بازگردانی
                </button>
              )}
              <button
                type="button"
                onClick={() => void save()}
                disabled={saving}
                className="flex h-9 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-[12.5px] font-bold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {isNew ? "ساخت نقش" : "ذخیره‌ی تغییرات"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function RoleEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center">
          <Loader2 size={22} className="animate-spin text-indigo-500" />
        </div>
      }
    >
      <Editor />
    </Suspense>
  );
}
