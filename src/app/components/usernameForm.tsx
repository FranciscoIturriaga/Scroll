"use client";

import { useActionState } from "react";
import { changeUsername } from "@/app/(app)/settings/actions";

type Props = {
    username: string;
};

export default function UsernameForm({ username }: Props) {
    const [state, formAction, pending] = useActionState(changeUsername, null);

    return (
        <form action={formAction} className="space-y-4">
            <div>
                <label htmlFor="username" className="input-label">
                    Username
                </label>
                <input
                    id="username"
                    name="username"
                    required
                    minLength={3}
                    maxLength={24}
                    defaultValue={username}
                    autoComplete="username"
                    className="input-field"
                />
            </div>

            {state?.error && (
                <p role="alert" className="alert-error">
                    {state.error}
                </p>
            )}

            {state?.success && (
                <p
                    role="status"
                    className="rounded-lg border border-divider bg-panel px-4 py-2 text-sm text-panel-text"
                >
                    {state.success}
                </p>
            )}

            <button type="submit" disabled={pending} className="btn-primary sm:w-auto">
                {pending ? "Saving…" : "Save username"}
            </button>
        </form>
    );
}
