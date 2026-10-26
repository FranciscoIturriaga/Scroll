"use client";

import { useState } from "react";

export default function ShareButton({ noteId }: { noteId: string }) {
    const [copied, setCopied] = useState(false);

    async function handleClick() {                  //TODO: May need to change URL later, currently points to notes/[id]/view
        const url = `${window.location.origin}/notes/${noteId}`;
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            /**
             * In case clipboard fails
             */
        }
    }

    return (
        <button
            type="button"
            onClick={handleClick}
            aria-label={copied ? "Link copied" : "Share note"}
            title={copied ? "Link copied" : "Share note"}
            className="rounded-lg border border-divider p-1.5 text-subtle-text transition-colors hover:bg-outline-hover"
        >
            {copied ? <CheckIcon /> : <LinkIcon />}
        </button>
    );
}

function LinkIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
    );
}

function CheckIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 6 9 17l-5-5" />
        </svg>
    );
}