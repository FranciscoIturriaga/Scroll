
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function MobileSidebar({
    isAdmin = false,
}: {
    isAdmin?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const pathname = usePathname();

    const links = [
        { href: "/home", label: "Home" },
        { href: "/notes", label: "My Notes" },
        { href: "/classes", label: "Classes" },
        { href: "/discover", label: "Discover" },
        { href: "/favorites", label: "Favorites" },
        { href: "/shared", label: "Shared With Me" },
        { href: "/settings", label: "Settings" },
        ...(isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
    ];

    return (
        <div className="lg:hidden">
            <button
                type="button"
                aria-label="Open navigation menu"
                aria-expanded={open}
                aria-controls="mobile-navigation"
                onClick={() => setOpen(true)}
                className="fixed left-4 top-4 z-40 rounded-lg border border-divider bg-panel p-3 text-page-text"
            >
                ☰
            </button>

            {open && (
                <>
                    <button
                        type="button"
                        aria-label="Close navigation menu"
                        onClick={() => setOpen(false)}
                        className="fixed inset-0 z-40 bg-black/60"
                    />

                    <aside
                        id="mobile-navigation"
                        className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-divider bg-panel"
                    >
                        <div className="flex items-center justify-between px-6 py-5">
                            <Link
                                href="/home"
                                onClick={() => setOpen(false)}
                                className="text-2xl font-bold text-page-text"
                            >
                                Scroll
                            </Link>
                            <button
                                type="button"
                                aria-label="Close navigation menu"
                                onClick={() => setOpen(false)}
                                className="text-xl text-page-text"
                            >
                                ✕
                            </button>
                        </div>

                        <Link
                            href="/notes/new"
                            onClick={() => setOpen(false)}
                            className="mx-4 mb-4 rounded-lg bg-action px-4 py-3 text-center text-sm font-medium text-action-text"
                        >
                            + New Note
                        </Link>

                        <nav className="flex flex-col gap-1 px-2">
                            {links.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    onClick={() => setOpen(false)}
                                    aria-current={pathname === link.href ? "page" : undefined}
                                    className="rounded-lg px-4 py-3 text-sm text-panel-text hover:bg-outline-hover"
                                >
                                    {link.label}
                                </Link>
                            ))}
                        </nav>
                    </aside>
                </>
            )}
        </div>
    );
}
