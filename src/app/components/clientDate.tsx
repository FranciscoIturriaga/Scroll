"use client";

import { useEffect, useState } from "react";

/**
 * Acquires the date based on the user's time zone via browser information
 */
export default function ClientDate() {
    const [text, setText] = useState("");

    useEffect(() => {
        const now = new Date();
        setText(
            now.toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
            })
        );
    }, []);

    /**
     * Placeholder while loading
     */
    if (!text) return <span className="invisible">Loading date…</span>;

    return <span>{text}</span>;
}