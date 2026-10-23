/**
 * Refactored the "Time since last..." date calculation to a library function for reuse
 */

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