/**
 * Session cookie handling.
 *
 * The session is a signed JWT (HS256) stored in an httpOnly cookie. It only holds the user's id;
 * everything else (role, banned, etc.) is looked up from the db in auth.ts so it can't go stale.
 *
 * Requires SESSION_SECRET in .env (at least 32 characters).
 */

import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const SESSION_COOKIE = 'session';
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

/** Reads the signing key from .env. Throws instead of falling back to a default, so we never sign with a guessable key. */
function getSecretKey(): Uint8Array {
    const secret = process.env.SESSION_SECRET;

    if (!secret || secret.length < 32) {
        throw new Error('SESSION_SECRET must be set in .env (at least 32 characters)');
    }

    return new TextEncoder().encode(secret);
}

/** Creates a signed session for the user and stores it in the cookie. Call after verifying their password. */
export async function createSession(userId: string): Promise<void> {
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

    const token = await new SignJWT({ userId })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime(expiresAt)
        .sign(getSecretKey());

    const cookieStore = await cookies();

    cookieStore.set(SESSION_COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        expires: expiresAt,
        path: '/',
    });
}

/**
 * Reads the session cookie and checks its signature and expiration.
 *
 * @returns the user id in the session, or null if there is no valid session.
 */
export async function getSessionUserId(): Promise<string | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;

    if (!token) return null;

    try {
        const { payload } = await jwtVerify(token, getSecretKey(), {
            algorithms: ['HS256'],
        });

        return typeof payload.userId === 'string' ? payload.userId : null;
    } catch {
        // Bad signature, expired, or malformed token — treat as logged out.
        return null;
    }
}

/** Removes the session cookie (log out). */
export async function deleteSession(): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE);
}
