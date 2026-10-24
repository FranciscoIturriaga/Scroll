"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { deleteNote } from "@/app/(app)/notes/actions";

export default function DeleteNoteButton({ noteId }: { noteId: string }) {
    const [confirming, setConfirming] = useState(false);

    if (confirming) {
        return (
            <div className="flex items-center gap-2">
        <span className="whitespace-nowrap text-xs text-subtle-text">
          Are you sure?
        </span>
                <form action={deleteNote.bind(null, noteId)}>
                    <SubmitDeleteButton />
                </form>
                <button
                    type="button"
                    onClick={() => setConfirming(false)}
                    className="text-xs text-subtle-text transition-colors hover:text-page-text"
                >
                    Cancel
                </button>
            </div>
        );
    }

    return (
        <button
            type="button"
            onClick={() => setConfirming(true)}
            className="flex items-center gap-1.5 rounded-full border border-red-500/50 px-3 py-1.5 text-xs font-medium text-red-500 transition-colors hover:bg-red-500/10"
        >
            <MinusCircleIcon />
            Delete
        </button>
    );
}

/**
 * Renders a submit button that disables itself while the action runs
 */
function SubmitDeleteButton() {
    const { pending } = useFormStatus();
    return (
        <button
            type="submit"
            disabled={pending}
            className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-500 disabled:opacity-50"
        >
            {pending ? "Deleting…" : "Delete"}
        </button>
    );
}

function MinusCircleIcon() {
    return (
        <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="10" />
            <path d="M8 12h8" />
        </svg>
    );
}