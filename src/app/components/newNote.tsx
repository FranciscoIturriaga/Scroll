"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createNoteAction } from "@/app/(app)/notes/new/actions";
import { truncate } from "@/app/lib/truncate";

type ClassOption = {
    id: string;
    classId: string;
    name: string;
    modules: { id: string; name: string }[];
};

type Props = {
    classes: ClassOption[];
};

const MAX_DROPDOWN_LENGTH = 85;

export default function NewNote({ classes }: Props) {
    const [state, noteAction, pending] = useActionState(
        createNoteAction,
        null
    );

    /**
     * The following chooses the first option in the Class dropdown initially (when none are selected
     * or when a new selection is made)
     * This is to prevent undefined or NULL fields for classId and moduleId
     */
    const [classId, setClassId] = useState<string | null>(null);
    const [moduleId, setModuleId] = useState<string | null>(null);

    const cls = classes.find((c) => c.id === classId) ?? classes[0];

    const effectiveModuleId =
        moduleId && cls?.modules.some((m) => m.id === moduleId)
            ? moduleId
            : cls?.modules[0]?.id ?? "";

    return (
        <form action={noteAction} className="space-y-6">
            <div>
                <label htmlFor="title" className="input-label">
                    Note title
                </label>
                <input
                    id="title"
                    name="title"
                    type="text"
                    required
                    autoComplete="off"
                    className="input-field"
                />
            </div>

            <div>
                <label htmlFor="classId" className="input-label">
                    Class
                </label>
                <select
                    id="classId"
                    name="classId"
                    value={cls?.id ?? ""}
                    onChange={(e) => {
                        setClassId(e.target.value);
                        setModuleId(null);
                    }}
                    className="input-field truncate"
                >
                    {classes.length === 0 && (
                        <option value="">You&apos;re not enrolled in any classes yet</option>
                    )}
                    {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                            {truncate(`${c.classId} — ${c.name}`, MAX_DROPDOWN_LENGTH)}
                        </option>
                    ))}
                </select>
            </div>

            <div>
                <label htmlFor="moduleId" className="input-label">
                    Module
                </label>
                <select
                    id="moduleId"
                    name="moduleId"
                    value={effectiveModuleId}
                    onChange={(e) => setModuleId(e.target.value)}
                    className="input-field truncate"
                >
                    {cls?.modules.map((m) => (
                        <option key={m.id} value={m.id}>
                            {truncate(m.name, MAX_DROPDOWN_LENGTH)}
                        </option>
                    ))}
                    <option value="">Other</option>
                </select>
            </div>

            <fieldset>
                <legend className="input-label mb-2">Who can see this note?</legend>
                <div className="grid grid-cols-2 gap-3">
                    <VisibilityOption
                        value="PRIVATE"
                        title="Private"
                        description="Only you and people you link can see this"
                        icon={<LockIcon />}
                    />
                    <VisibilityOption
                        value="PUBLIC"
                        title="Public"
                        description="Everyone can see this"
                        icon={<GlobeIcon />}
                        defaultChecked
                    />
                </div>
            </fieldset>

            {state?.error && (
                <p role="alert" className="alert-error">
                    {state.error}
                </p>
            )}

            <div className="flex items-center justify-between pt-2">
                <Link
                    href="/notes"
                    className="rounded-full border border-divider px-5 py-2 text-sm font-medium text-outline-text transition-colors hover:bg-outline-hover"
                >
                    Cancel
                </Link>
                <button
                    type="submit"
                    disabled={pending}
                    className="flex items-center gap-2 rounded-full bg-action px-5 py-2.5 text-sm font-medium text-action-text transition-colors hover:bg-action-hover disabled:opacity-60"
                >
                    {pending ? "Creating…" : "Continue to Editor"}
                    <ArrowRightIcon />
                </button>
            </div>
        </form>
    );
}

function VisibilityOption({
                              value,
                              title,
                              description,
                              icon,
                              defaultChecked,
                          }: {
    value: string;
    title: string;
    description: string;
    icon: React.ReactNode;
    defaultChecked?: boolean;
}) {
    return (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-divider bg-panel p-4 transition-colors has-[:checked]:border-action has-[:checked]:bg-outline-hover">
            <input
                type="radio"
                name="visibility"
                value={value}
                defaultChecked={defaultChecked}
                required
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-action"
            />
            <div className="flex-1">
                <div className="mb-2 flex items-center gap-2 text-panel-text">
                    {icon}
                    <span className="font-medium">{title}</span>
                </div>
                <p className="text-xs text-subtle-text">{description}</p>
            </div>
        </label>
    );
}

function LockIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
    );
}

function GlobeIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
            <path d="M2 12h20" />
        </svg>
    );
}

function ArrowRightIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
    );
}