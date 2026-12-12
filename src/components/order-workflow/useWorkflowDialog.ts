"use client";

import { useEffect, useRef } from "react";

// Keep keyboard navigation inside the active panel and return to its opener.
export function useWorkflowDialog() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    const opener = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.focus({ preventScroll: true });
    function trap(e: KeyboardEvent) {
      if (e.key !== "Tab" || !panel) return;
      const controls = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'button:enabled,input:enabled,select:enabled,textarea:enabled,a[href],[tabindex="0"]',
        ),
      ).filter((el) => el.getClientRects().length && !el.closest("[inert]"));
      const index = controls.findIndex((el) => el === document.activeElement);
      if (index < 0 || index === (e.shiftKey ? 0 : controls.length - 1)) {
        e.preventDefault();
        (controls[e.shiftKey ? controls.length - 1 : 0] ?? panel).focus();
      }
    }
    document.addEventListener("keydown", trap);
    return () => {
      document.removeEventListener("keydown", trap);
      document.body.style.overflow = overflow;
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);
  return ref;
}
