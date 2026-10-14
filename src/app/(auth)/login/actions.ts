'use server';

/** Server actions for logging in and out. */

import { redirect } from 'next/navigation';
import { prisma } from '@/app/lib/prisma';
import { verifyPassword } from '@/app/lib/password';
import { createSession, deleteSession } from '@/app/lib/session';

/** Result shape returned to the client: either an error message or null. */
type ActionState = { error: string } | null;

/** Same message for "no such email" and "wrong password" so attackers can't tell which emails are registered. */
const INVALID_CREDENTIALS = 'Invalid email or password';

/**
 * A well-formed hash that no password matches.
 *
 * Verified against when the email isn't found so a missing account takes as long to reject as a wrong
 * password does (otherwise response time reveals which emails are registered).
 */
const DUMMY_HASH = `${'0'.repeat(32)}:${'0'.repeat(128)}`;

/** Where users land after logging in. */
const LOGIN_REDIRECT = '/classes';

export async function login(
    _prevState: ActionState,
    formData: FormData
): Promise<ActionState> {
    const email = String(formData.get('email') ?? '').trim().toLowerCase();
    const password = String(formData.get('password') ?? '');

    if (!email || !password) {
        return { error: 'Please enter your email and password' };
    }

    const user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, hashedPassword: true, banned: true },
    });

    const passwordMatches = await verifyPassword(
        password,
        user?.hashedPassword ?? DUMMY_HASH
    );

    if (!user || !passwordMatches) {
        return { error: INVALID_CREDENTIALS };
    }

    /** Only said after the password is right, so it doesn't leak which emails exist. */
    if (user.banned) {
        return { error: 'This account has been disabled' };
    }

    await createSession(user.id);

    redirect(LOGIN_REDIRECT);
}

/** Ends the current session and sends the user back to the login page. */
export async function logout(): Promise<void> {
    await deleteSession();
    redirect('/login');
}
