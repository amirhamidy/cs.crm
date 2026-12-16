"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { AlertCircle, Lock, Plus } from "lucide-react";
import PageHeader, { HEADER_BTN_PRIMARY } from "@/components/ui/PageHeader";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/components/notifications/toast";
import { rolesApi } from "@/lib/api/roles";
import { apiMessage } from "@/lib/apiMessage";
import { toPayloadRows, stateFromRole } from "@/lib/permissionModel";
import type { Role } from "@/types/roles";
import RoleCard from "./RoleCard";

const GRID = "grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3";
const norm = (v: string) => v.replace(/ي/g, "ی").replace(/ك/g, "ک").toLowerCase().trim();

export default function RolesPage() {
  const router = useRouter();
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<Role | null>(null);
  const [deleting, setDeleting] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await rolesApi.list();
      if (alive.current) setRoles(data);
    } catch (err) {
      if (alive.current) setError(apiMessage(err, "دریافت نقش‌ها انجام نشد"));
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const q = norm(query);
  const filtered = useMemo(
    () => roles.filter((r) => !q || norm(r.name).includes(q) || norm(r.description ?? "").includes(q)),
    [roles, q],
  );

  const open = (role: Role, tab?: "users") =>
    router.push(`/admin/roles/edit/?id=${role.id}${tab ? `&tab=${tab}` : ""}`);

  const duplicate = async (role: Role) => {
    setBusyId(role.id);
    try {
      const rows = toPayloadRows(stateFromRole(role));
      const copy = await rolesApi.create({
        name: `${role.name} (کپی)`,
        description: role.description,
        permissions: rows,
      });
      toast.success("کپی نقش ساخته شد");
      router.push(`/admin/roles/edit/?id=${copy.id}`);
    } catch (err) {
      toast.error(apiMessage(err, "ساخت کپی انجام نشد؛ شاید نقشی با این نام وجود دارد"));
    } finally {
      if (alive.current) setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await rolesApi.remove(toDelete.id);
      setRoles((prev) => prev.filter((r) => r.id !== toDelete.id));
      toast.success("نقش حذف شد");
      setToDelete(null);
    } catch (err) {
      toast.error(apiMessage(err, "حذف نقش انجام نشد"));
    } finally {
      if (alive.current) setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 p-3 sm:p-4 md:p-6" dir="rtl">
      <PageHeader
        icon={Lock}
        title="نقش‌ها و دسترسی‌ها"
        subtitle={loading ? "در حال بارگذاری..." : `${roles.length.toLocaleString("fa-IR")} نقش تعریف شده`}
        search={{ value: query, onChange: setQuery, placeholder: "جست‌وجوی نقش..." }}
        onRefresh={() => {
          rolesApi.invalidate();
          void load();
        }}
        refreshing={loading}
      >
        <button type="button" onClick={() => router.push("/admin/roles/edit/")} className={HEADER_BTN_PRIMARY}>
          <Plus size={15} />
          نقش جدید
        </button>
      </PageHeader>

      <p className="max-w-3xl text-[12px] leading-6 text-gray-500 dark:text-gray-400">
        برای هر نقش مشخص کنید کارمند در هر بخش از سایدبار بتواند ببیند، بسازد، ویرایش کند یا حذف کند. تا وقتی به
        کارمندی نقشی داده نشود، مثل قبل کار می‌کند؛ پس می‌توانید آرام‌آرام نقش‌ها را روی افراد امتحان کنید.
      </p>

      {loading && roles.length === 0 && (
        <div className={GRID}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[17rem] rounded-[1.5rem]" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-red-500/15 bg-red-500/[0.04] py-12">
          <AlertCircle size={24} className="text-red-500" />
          <p className="text-[12.5px] font-semibold text-red-500">{error}</p>
          <button type="button" onClick={() => void load()} className="text-[12px] font-bold text-indigo-500 hover:underline">
            تلاش مجدد
          </button>
        </div>
      )}

      {!loading && !error && roles.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-[1.5rem] border border-dashed border-gray-200 py-16 dark:border-white/10">
          <Lock size={28} className="text-gray-300 dark:text-gray-700" />
          <p className="text-[13px] font-bold text-gray-700 dark:text-gray-200">هنوز نقشی نساخته‌اید</p>
          <p className="max-w-sm text-center text-[12px] leading-6 text-gray-500 dark:text-gray-400">
            مثلاً نقش «کارمند فروش» بسازید و فقط مشتریان، پرونده‌ها و وظایف را به آن بدهید.
          </p>
          <button type="button" onClick={() => router.push("/admin/roles/edit/")} className={HEADER_BTN_PRIMARY}>
            <Plus size={15} />
            ساخت اولین نقش
          </button>
        </div>
      )}

      {!error && roles.length > 0 && filtered.length === 0 && (
        <p className="py-12 text-center text-[12.5px] text-gray-500 dark:text-gray-400">نقشی با این نام پیدا نشد</p>
      )}

      {!error && filtered.length > 0 && (
        <div className={GRID}>
          <AnimatePresence>
            {filtered.map((role, index) => (
              <RoleCard
                key={role.id}
                role={role}
                index={index}
                busy={busyId === role.id}
                onOpen={() => open(role)}
                onUsers={() => open(role, "users")}
                onDuplicate={() => void duplicate(role)}
                onDelete={() => setToDelete(role)}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        danger
        loading={deleting}
        title={toDelete ? `حذف نقش «${toDelete.name}»` : ""}
        message={
          toDelete && toDelete.user_count > 0
            ? `${toDelete.user_count.toLocaleString("fa-IR")} کاربر این نقش را دارند و بعد از حذف بدون آن نقش می‌شوند.`
            : "این نقش حذف می‌شود."
        }
        confirmLabel="حذف نقش"
        onConfirm={() => void confirmDelete()}
        onCancel={() => !deleting && setToDelete(null)}
      />
    </div>
  );
}
