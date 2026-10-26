
"use client";

import { useState } from "react";

export default function MobileSearch() {
    const [open, setOpen] = useState(false);

    return (
        <div className="relative md:hidden">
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
                    <input
                        type="search"
                        autoFocus
                        placeholder="Search"
                        aria-label="Search"
                        className="w-full rounded-lg border border-divider bg-panel px-3 py-2 text-sm text-panel-text outline-none"
                    />
                </div>
            )}
        </div>
    );
}
