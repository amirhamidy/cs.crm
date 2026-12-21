"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { fade } from "./motion";
import { getOverlayCount } from "./Portal";

/** Keep the reference backdrop scoped to the journey; only opacity is animated. */
export function Backdrop({ onClick }: { onClick?: () => void }) {
    // Depth is fixed at mount so only the first layer gets blur.
    const [depth] = useState(() => getOverlayCount() + 1);
    useEffect(() => {
        if (process.env.NODE_ENV !== "production" && depth > 1) {
            console.warn("[Modal] Nested modal detected. Use useModalFlow + ModalViews instead.");
        }
    }, [depth]);
    return (
        <motion.div
            {...fade}
            aria-hidden="true"
            data-depth={depth}
            onClick={onClick}
            className={`absolute inset-0 bg-black/[0.42] [@media(prefers-reduced-transparency:reduce)]:bg-black/[0.65] ${depth === 1 ? "backdrop-blur-[4px] md:backdrop-blur-[6px] [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none!" : ""}`}
        />
    );
}
