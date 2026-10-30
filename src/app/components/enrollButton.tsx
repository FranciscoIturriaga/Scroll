"use client";

import { useFormStatus } from "react-dom";
import { enrollInClass, leaveClass } from "@/app/(app)/classes/actions";

export function EnrollButton({ classId }: { classId: string }) {
    return (
        <form action={enrollInClass.bind(null, classId)}>
            <PendingButton
                idleLabel="Enroll"
                pendingLabel="Enrolling…"
                className="rounded-full bg-action px-5 py-2.5 text-sm font-medium text-action-text transition-colors hover:bg-action-hover disabled:opacity-60"
            />
        </form>
    );
}

export function LeaveClassButton({ classId }: { classId: string }) {
    return (
        <form action={leaveClass.bind(null, classId)}>
            <PendingButton
                idleLabel="Leave class"
                pendingLabel="Leaving…"
                className="rounded-full border border-red-500/50 px-5 py-2 text-sm font-medium text-red-500 transition-colors hover:bg-red-500/10 disabled:opacity-60"
            />
        </form>
    );
}

function PendingButton({
                           idleLabel,
                           pendingLabel,
                           className,
                       }: {
    idleLabel: string;
    pendingLabel: string;
    className: string;
}) {
    const { pending } = useFormStatus();
    return (
        <button type="submit" disabled={pending} className={className}>
            {pending ? pendingLabel : idleLabel}
        </button>
    );
}
