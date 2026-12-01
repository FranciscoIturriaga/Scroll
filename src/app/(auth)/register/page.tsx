'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { register } from './actions';
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, PASSWORD_HINT } from '@/app/lib/validation';

export default function RegisterPage() {
    const [state, formAction, pending] = useActionState(register, null);

    return (
        <>
            <h1 className="page-heading mb-6">Create account</h1>

            <form action={formAction} className="space-y-4">
                <div>
                    <label htmlFor="email" className="input-label">
                        Email
                    </label>
                    <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        className="input-field"
                    />
                </div>

                <div>
                    <label htmlFor="username" className="input-label">
                        Username
                    </label>
                    <input
                        id="username"
                        name="username"
                        required
                        minLength={3}
                        maxLength={20}
                        autoComplete="username"
                        className="input-field"
                    />
                </div>

                <div>
                    <label htmlFor="password" className="input-label">
                        Password
                    </label>
                    <input
                        id="password"
                        name="password"
                        type="password"
                        required
                        minLength={MIN_PASSWORD_LENGTH}
                        maxLength={MAX_PASSWORD_LENGTH}
                        autoComplete="new-password"
                        aria-describedby="passwordHint"
                        className="input-field"
                    />
                    <p id="passwordHint" className="mt-1 text-xs text-subtle-text">
                        {PASSWORD_HINT}
                    </p>
                </div>

                {state?.error && (
                    <p role="alert" className="alert-error">
                        {state.error}
                    </p>
                )}

                <button type="submit" disabled={pending} className="btn-primary">
                    {pending ? 'Creating account…' : 'Create account'}
                </button>
            </form>

            <p className="mt-6 text-center text-sm text-subtle-text">
                Already have an account?{' '}
                <Link href="/login" className="font-medium text-page-text underline">
                    Log in
                </Link>
            </p>
        </>
    );
}