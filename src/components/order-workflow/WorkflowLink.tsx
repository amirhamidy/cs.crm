"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function WorkflowLink({ id, stage }: { id: number; stage?: string | null }) {
  const path = usePathname();
  return <Link className="inline-block rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200" href={`/${path?.startsWith("/admin/") ? "admin" : "user"}/order-workflow/?workflow=${id}`}>پیگیری فرایند سفارش{stage ? ` · ${stage}` : ""}</Link>;
}
