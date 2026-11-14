"use client";

import Link from "next/link";
import { useEffect } from "react";


// Shown instead of the note editor if it crashes while loading or editing, so the rest of the app keeps working

export default function EditNoteError({
    error,
    retry,
}: {
    error: Error & { digest?: string };
    retry: () => void;
}) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <div className="mx-auto max-w-md py-16 text-center">
            <h2 className="text-xl font-semibold text-page-text">Something went wrong with the editor</h2>
            <p className="mt-2 text-sm text-subtle-text">
                Changes that already saved are safe. Try loading the editor again, or go back to your notes.
            </p>
            <div className="mt-6 flex justify-center gap-3">
                <button type="button" onClick={() => retry()} className="btn-primary sm:w-auto">
                    Try again
                </button>
                <Link href="/notes" className="btn-outline">
                    My Notes
                </Link>
            </div>
        </div>
    );
}
