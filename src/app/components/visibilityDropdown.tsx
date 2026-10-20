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
        <select
            value={visibility}
            onChange={handleChange}
            disabled={pending}
            aria-label="Note visibility"
            className="rounded-lg border border-divider bg-panel px-2 py-1 text-xs text-panel-text disabled:opacity-50"
        >
            <option value="PRIVATE">Private</option>
            <option value="PUBLIC">Public</option>
        </select>
    );
}