'use server';

/** Server actions for registration. */

import { redirect } from 'next/navigation';
import { prisma } from '@/app/lib/prisma';
import { hashPassword } from '@/app/lib/password';

/** Result shape returned to the client: either an error message or null. */
type ActionState = { error: string } | null;

/**
 * Simple email regex: nonspace chars, @, domain, dot, tld
 *
 * TODO: Make more robust regex for security
 *
 * */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Username regex: Alphanumeric with underscore only, 3-24 characters
 *
 * TODO: Change later if needed
 *
 * */
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,24}$/;

/** Minimum password length.
 *
 * TODO: Add more restrictions for more secure passwords
 *
 * */
const MIN_PASSWORD_LENGTH = 8;

export async function register(
    _prevState: ActionState,
    formData: FormData
): Promise<ActionState> {
    const email = String(formData.get('email') ?? '').trim().toLowerCase();
    const username = String(formData.get('username') ?? '').trim();
    const password = String(formData.get('password') ?? '');

    if (!email || !EMAIL_REGEX.test(email)) {
        return { error: 'Please enter a valid email address' };
    }

    if (!USERNAME_REGEX.test(username)) {
        return {
            error: 'Username must be 3–24 characters: letters, numbers, or underscores',
        };
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
        return { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` };
    }

    /**
     * Checks for uniqueness.
     *
     * Postgres does this as well and will throw an error, can remove in the future if unneeded.
     */
    const existing = await prisma.user.findFirst({
        where: { OR: [{ email }, { username }] },
        select: { email: true, username: true },
    });

    if (existing) {
        return {
            error:
                existing.email === email
                    ? 'Email is already registered'
                    : 'Username is already taken',
        };
    }

    /** Hashes password */
    const hashedPassword = await hashPassword(password);

    /** Inserts into db */
    try {
        await prisma.user.create({
            data: { email, username, hashedPassword },
        });
    } catch (e: unknown) {
        /**
         * Prisma error code P2002 is a unique constraint violation
         */
        const err = e as { code?: string };
        if (err.code === 'P2002') {
            return { error: 'Email or username is already taken' };
        }
        return { error: 'Something went wrong. Please try again.' };
    }

    redirect('/login');
}
