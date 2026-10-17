"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {logout} from "@/app/lib/logout";

type Props = {
    username: string;
    roleLabel: string;
};

export default function UserMenu({ username, roleLabel }: Props) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    // Close the dropdown when clicking outside of it.
    useEffect(() => {
        function onClick(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", onClick);
        return () => document.removeEventListener("mousedown", onClick);
    }, []);

    return (
        <div className="relative" ref={ref}>
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-left transition-colors hover:bg-outline-hover"
            >
                <div>
                    <p className="text-sm font-medium text-page-text">{username}</p>
                    <p className="text-xs text-subtle-text">{roleLabel}</p>
                </div>
                <span className="text-subtle-text">▾</span>
            </button>

            {open && (
                <div className="absolute right-0 mt-2 w-48 rounded-lg border border-divider bg-panel py-1 shadow-lg">
                    <Link
                        href="/settings"
                        className="block px-4 py-2 text-sm text-panel-text hover:bg-outline-hover"
                        onClick={() => setOpen(false)}
                    >
                        Settings
                    </Link>
                    <Link
                        href="/profile"
                        className="block px-4 py-2 text-sm text-panel-text hover:bg-outline-hover"
                        onClick={() => setOpen(false)}
                    >
                        Profile
                    </Link>
                    <div className="my-1 border-t border-divider" />
                    <form action={logout}>
                        <button
                            type="submit"
                            className="block w-full px-4 py-2 text-left text-sm text-error-text hover:bg-outline-hover"
                        >
                            Log out
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
}