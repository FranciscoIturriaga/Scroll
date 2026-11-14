/*
Who is logged in right now?

This is what the rest of the app (notes, classes, admin) should import to get the current user.
It checks the db on every call, so deleted or banned users are locked out immediately instead of
keeping access until their cookie expires. Sessions from before a password change are locked out too.
*/

import { cache } from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/app/lib/prisma';
import { getSession, passwordFingerprint } from '@/app/lib/session';

// The user info that is safe to hand to the rest of the app (no password hash).
export type CurrentUser = {
    id: string;
    email: string;
    username: string;
    role: 'USER' | 'ADMIN';
};

/*
Returns the logged-in user, or null if nobody is logged in (or the account is banned/deleted, or the
session was created before the last password change).
Cached per request, so calling it multiple times in one request only hits the db once.
*/
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
    const session = await getSession();

    if (!session) return null;

    const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { id: true, email: true, username: true, role: true, banned: true, hashedPassword: true },
    });

    if (!user || user.banned) return null;

    // A password change gives the user a new hash, so the fingerprint in older sessions no longer matches.
    if (session.passwordFingerprint !== passwordFingerprint(user.hashedPassword)) return null;

    return { id: user.id, email: user.email, username: user.username, role: user.role };
});

/*
Returns the logged-in user's id, or null if nobody is logged in.
Used by the notes server actions.
*/
export async function getAuthenticatedUserId(): Promise<string | null> {
    const user = await getCurrentUser();
    return user?.id ?? null;
}

// Returns true if the logged-in user is an admin.
export async function isAdmin(): Promise<boolean> {
    const user = await getCurrentUser();
    return user?.role === 'ADMIN';
}

/*
Gatekeeper for admin pages and admin server actions.

Returns the logged-in admin. Logged-out visitors are sent to /login and logged-in non-admins are sent to /home.

Call this at the top of every admin page and every admin server action. A layout check alone isn't
enough, since server actions can be called without ever loading the page.
*/
export async function requireAdmin(): Promise<CurrentUser> {
    const user = await getCurrentUser();

    if (!user) redirect('/login');
    if (user.role !== 'ADMIN') redirect('/home');

    return user;
}
