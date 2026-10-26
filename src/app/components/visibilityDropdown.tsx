
"use client";

import { useTransition } from "react";
import { setVisibility } from "@/app/(app)/notes/actions";

type Props = {
    noteId: string;
    visibility: "PRIVATE" | "PUBLIC";
};

export default function VisibilityDropdown({ noteId, visibility }: Props) {
    const [pending, startTransition] = useTransition();

    function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
        const next = e.target.value as "PRIVATE" | "PUBLIC";
        startTransition(async () => {
            await setVisibility(noteId, next);
        });
    }

    return (
        <div className="relative inline-flex shrink-0 items-center">
            <select
                value={visibility}
                onChange={handleChange}
                disabled={pending}
                aria-label="Note visibility"
                className="appearance-none rounded-lg border border-divider bg-panel py-1 pl-3 pr-9 text-xs text-panel-text disabled:opacity-50"
            >
                <option value="PRIVATE">Private</option>
                <option value="PUBLIC">Public</option>
            </select>

            <svg
                className="pointer-events-none absolute right-3 h-3 w-3 text-panel-text"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="m6 9 6 6 6-6" />
            </svg>
        </div>
    );
}
