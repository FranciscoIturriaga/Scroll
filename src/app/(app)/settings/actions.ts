'use server';

// Server actions for the account settings page.

import { revalidatePath } from 'next/cache';
import { prisma } from '@/app/lib/prisma';
import { getCurrentUser } from '@/app/lib/auth';
import { hashPassword, verifyPassword } from '@/app/lib/password';
import { createSession } from '@/app/lib/session';
import { MIN_PASSWORD_LENGTH, USERNAME_ERROR, USERNAME_REGEX } from '@/app/lib/validation';

// Result shape returned to the client: a message to show, or null before the form is submitted.
type ActionState = { error?: string; success?: string } | null;

const NOT_LOGGED_IN = 'You must be logged in';
const GENERIC_ERROR = 'Something went wrong. Please try again.';

/*
Changes the logged-in user's username.
Postgres enforces uniqueness, so a taken username shows up as an error.
*/
export async function changeUsername(
    _prevState: ActionState,
    formData: FormData
): Promise<ActionState> {
    const user = await getCurrentUser();

    if (!user) {
        return { error: NOT_LOGGED_IN };
    }

    const username = String(formData.get('username') ?? '').trim();

    if (!USERNAME_REGEX.test(username)) {
        return { error: USERNAME_ERROR };
    }

    if (username === user.username) {
        return { error: 'That is already your username' };
    }

    try {
        await prisma.user.update({
            where: { id: user.id },
            data: { username },
        });
    } catch (e: unknown) {
        const err = e as { code?: string };
        if (err.code === 'P2002') {
            return { error: 'Username is already taken' };
        }
        return { error: GENERIC_ERROR };
    }

    // The header and profile show the username, so refresh every page that uses it.
    revalidatePath('/', 'layout');

    return { success: 'Username updated' };
}

/*
Changes the logged-in user's password.
Requires the current password, so a stolen session alone can't take over the account.
*/
export async function changePassword(
    _prevState: ActionState,
    formData: FormData
): Promise<ActionState> {
    const user = await getCurrentUser();

    if (!user) {
        return { error: NOT_LOGGED_IN };
    }

    const currentPassword = String(formData.get('currentPassword') ?? '');
    const newPassword = String(formData.get('newPassword') ?? '');
    const confirmPassword = String(formData.get('confirmPassword') ?? '');

    if (!currentPassword) {
        return { error: 'Please enter your current password' };
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
        return { error: `New password must be at least ${MIN_PASSWORD_LENGTH} characters` };
    }

    if (newPassword !== confirmPassword) {
        return { error: 'New passwords do not match' };
    }

    if (newPassword === currentPassword) {
        return { error: 'New password must be different from your current password' };
    }

    const record = await prisma.user.findUnique({
        where: { id: user.id },
        select: { hashedPassword: true },
    });

    if (!record || !(await verifyPassword(currentPassword, record.hashedPassword))) {
        return { error: 'Current password is incorrect' };
    }

    const newHashedPassword = await hashPassword(newPassword);

    try {
        await prisma.user.update({
            where: { id: user.id },
            data: { hashedPassword: newHashedPassword },
        });
    } catch {
        return { error: GENERIC_ERROR };
    }

    // The new hash ends every other session. Issue a fresh one so this device stays logged in.
    await createSession(user.id, newHashedPassword);

    return { success: 'Password updated' };
}
