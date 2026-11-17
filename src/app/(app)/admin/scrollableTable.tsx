"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
    children: React.ReactNode;
};

// Thin scrollbar in the theme's divider color.
// scrollbar-color/width cover Firefox and newer Chrome, the ::-webkit-scrollbar rules cover Safari.
const SCROLLBAR_CLASSES =
    "[scrollbar-color:var(--divider)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-divider [&::-webkit-scrollbar-track]:bg-transparent";

/**
 * Lets the admin table scroll sideways when it doesn't fit.
 * Shows a fade on the right edge while there are more columns to scroll to,
 * and sets data-scrolled so the sticky User column can show its edge.
 */
export default function ScrollableTable({ children }: Props) {
    const ref = useRef<HTMLDivElement>(null);
    const [isScrolled, setIsScrolled] = useState(false);
    const [hasMore, setHasMore] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        function update() {
            if (!el) return;
            setIsScrolled(el.scrollLeft > 0);
            // 1px of leeway for fractional widths
            setHasMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
        }

        // ResizeObserver also fires once right away, which sets the initial state.
        const observer = new ResizeObserver(update);
        observer.observe(el);
        if (el.firstElementChild) observer.observe(el.firstElementChild);
        el.addEventListener("scroll", update, { passive: true });

        return () => {
            observer.disconnect();
            el.removeEventListener("scroll", update);
        };
    }, []);

    return (
        <div
            data-scrolled={isScrolled}
            className="group/scroll relative overflow-hidden rounded-xl border border-divider"
        >
            <div ref={ref} className={`overflow-x-auto ${SCROLLBAR_CLASSES}`}>
                {children}
            </div>
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-black/15 to-transparent transition-opacity dark:from-black/40 ${
                    hasMore ? "opacity-100" : "opacity-0"
                }`}
            />
        </div>
    );
}
