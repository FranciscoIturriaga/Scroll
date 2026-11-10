/*
Date formatting helpers shared by the pages.
formatDate gives a short calendar date, and formatRelativeTime gives a "Time since last..." text.
*/

// Formats a date as a short calendar date. Example: Oct 20, 2026
export function formatDate(date: Date): string {
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

// Formats a date relative to now. Example: 5 minutes ago, yesterday
export function formatRelativeTime(date: Date): string {
    const diffMs = Date.now() - date.getTime();
    const seconds = Math.round(diffMs / 1000);
    if (seconds < 60) return "just now";

    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;

    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;

    const days = Math.round(hours / 24);
    if (days === 1) return "yesterday";
    if (days < 7) return `${days} days ago`;

    return date.toLocaleDateString();
}