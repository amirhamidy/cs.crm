"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { ChevronLeft } from "lucide-react";
import { cn, normalizePath } from "@/lib/utils";
import { popoverMotion } from "@/lib/motion";
import { useIsMobile } from "@/hooks/useIsMobile";
import type { MenuItem } from "@/config/menu";

interface Props {
  item: MenuItem;
  pathname: string | null;
  onNavigate: () => void;
}

type Pos = { top: number; left?: number; right?: number; width?: number };

/**
 * آیتم سایدبار با دراپ‌داون مینیمال (هم‌سبک پنل اعلان‌های هدر).
 * پنل با portal رندر می‌شود تا داخل overflow سایدبار بریده نشود.
 */
export default function SidebarGroup({ item, pathname, onNavigate }: Props) {
  const children = item.children ?? [];
  const Icon = item.icon;
  const isMobile = useIsMobile();
  const reduced = useReducedMotion() ?? false;

  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Pos | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const current = normalizePath(pathname);
  const isActive = children.some((c) => normalizePath(c.href) === current);

  const close = useCallback(() => setOpen(false), []);

  const place = useCallback(() => {
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (isMobile) {
      // درایور موبایل: زیر دکمه و هم‌عرض آن
      setPos({ top: rect.bottom + 6, left: rect.left, width: rect.width });
    } else {
      // دسکتاپ: سمت چپ سایدبار، هم‌تراز آیتم
      setPos({ top: rect.top, right: window.innerWidth - rect.left + 8 });
    }
  }, [isMobile]);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (btnRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", close);
    };
  }, [open, close]);

  // با تغییر مسیر بسته شود
  useEffect(() => {
    close();
  }, [pathname, close]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-[13px] transition-colors duration-200",
          isActive
            ? "bg-blue-50/80 text-blue-600 before:absolute before:inset-y-0 before:right-0 before:w-0.5 before:rounded-full before:bg-blue-600 dark:bg-blue-500/10 dark:text-blue-400 dark:before:bg-blue-400"
            : open
              ? "bg-gray-100/60 text-gray-900 dark:bg-white/5 dark:text-white"
              : "text-gray-700 hover:bg-gray-100/60 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-white",
        )}
      >
        <Icon
          className={cn(
            "h-[18px] w-[18px] flex-shrink-0 transition-colors",
            isActive
              ? "text-blue-600 dark:text-blue-400"
              : "text-gray-500 group-hover:text-gray-700 dark:text-gray-400 dark:group-hover:text-gray-200",
          )}
          strokeWidth={isActive ? 2 : 1.5}
        />
        <span className="flex-1 font-medium">{item.label}</span>
        <ChevronLeft
          className={cn(
            "h-3.5 w-3.5 flex-shrink-0 text-gray-400 transition-transform duration-200",
            open && (isMobile ? "-rotate-90" : "-translate-x-0.5"),
          )}
          strokeWidth={1.75}
        />
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && pos && (
              <m.div
                ref={panelRef}
                role="menu"
                aria-label={item.label}
                dir="rtl"
                {...popoverMotion(reduced)}
                style={pos}
                className="fixed z-[60] min-w-[210px] overflow-hidden rounded-2xl border border-gray-200/60 bg-white p-1.5 shadow-[0_12px_40px_rgb(0,0,0,0.14)] dark:border-white/10 dark:bg-gray-900 dark:shadow-[0_12px_40px_rgb(0,0,0,0.5)]"
              >
                {children.map((c) => {
                  const CIcon = c.icon;
                  const active = normalizePath(c.href) === current;
                  return (
                    <Link
                      key={c.href}
                      href={c.href}
                      role="menuitem"
                      onClick={() => {
                        close();
                        onNavigate();
                      }}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors",
                        active
                          ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                          : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                          active
                            ? "bg-indigo-500/15 text-indigo-500"
                            : "bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400",
                        )}
                      >
                        <CIcon size={15} strokeWidth={1.75} />
                      </span>
                      <span className="flex-1">{c.label}</span>
                      {active && (
                        <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                      )}
                    </Link>
                  );
                })}
              </m.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
