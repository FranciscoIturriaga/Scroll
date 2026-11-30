
"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import SearchBox from "./searchBox";

export default function MobileSearch() {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const pathname = usePathname();
    const [prevPathname, setPrevPathname] = useState(pathname);

    // Close the popup after navigating to another page.
    if (pathname !== prevPathname) {
        setPrevPathname(pathname);
        setOpen(false);
    }

    // While open, close on a tap outside the popup and toggle button, or on Escape.
    useEffect(() => {
        if (!open) return;

        function handlePointerDown(e: PointerEvent) {
            if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
        }
        function handleKeyDown(e: KeyboardEvent) {
            // The search box uses the first Escape to close its results dropdown.
            if (e.key === "Escape" && !e.defaultPrevented) setOpen(false);
        }

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    return (
        <div ref={containerRef} className="relative md:hidden">
            <button
                type="button"
                aria-label={open ? "Close search" : "Open search"}
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="rounded-lg p-2 text-page-text hover:bg-outline-hover"
            >
                {open ? (
                    <span className="text-xl">✕</span>
                ) : (
                    <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                    >
                        <circle cx="11" cy="11" r="8" />
                        <path d="m21 21-4.3-4.3" />
                    </svg>
                )}
            </button>

            {open && (
                <div className="fixed left-4 right-4 top-20 z-50 rounded-lg border border-divider bg-panel p-3 shadow-lg md:hidden">
                    <SearchBox autoFocus onNavigate={() => setOpen(false)} />
                </div>
            )}
        </div>
    );
}
