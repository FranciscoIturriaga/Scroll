"use client";

import { useActionState } from "react";
import { changePassword } from "@/app/(app)/settings/actions";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, PASSWORD_HINT } from "@/app/lib/validation";

export default function PasswordForm() {
    const [state, formAction, pending] = useActionState(changePassword, null);

    return (
        <form action={formAction} className="space-y-4">
            <div>
                <label htmlFor="currentPassword" className="input-label">
                    Current password
                </label>
                <input
                    id="currentPassword"
                    name="currentPassword"
                    type="password"
                    required
                    autoComplete="current-password"
                    className="input-field"
                />
            </div>

            <div>
                <label htmlFor="newPassword" className="input-label">
                    New password
                </label>
                <input
                    id="newPassword"
                    name="newPassword"
                    type="password"
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    maxLength={MAX_PASSWORD_LENGTH}
                    autoComplete="new-password"
                    aria-describedby="newPasswordHint"
                    className="input-field"
                />
                <p id="newPasswordHint" className="mt-1 text-xs text-subtle-text">
                    {PASSWORD_HINT}
                </p>
            </div>

            <div>
                <label htmlFor="confirmPassword" className="input-label">
                    Confirm new password
                </label>
                <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    maxLength={MAX_PASSWORD_LENGTH}
                    autoComplete="new-password"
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
                {pending ? "Saving…" : "Change password"}
            </button>
        </form>
    );
}
