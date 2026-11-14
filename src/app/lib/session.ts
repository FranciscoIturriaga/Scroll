/**
 * Session cookie handling.
 *
 * The session is a signed JWT (HS256) stored in an httpOnly cookie. It only holds the user's id and a
 * fingerprint of their current password; everything else (role, banned, etc.) is looked up from the db
 * in auth.ts so it can't go stale. Changing the password changes the fingerprint, which ends every
 * older session.
 *
 * Requires SESSION_SECRET in .env (at least 32 characters).
 */

import { createHmac } from 'node:crypto';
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

// The data a valid session cookie carries.
export type Session = {
    userId: string;
    passwordFingerprint: string;
};

/*
Fingerprint of a stored password hash, saved in the session token.
It is an HMAC keyed with the session secret, so the token never reveals anything about the hash.
Every hash is salted, so a new password always produces a different fingerprint.
*/
export function passwordFingerprint(hashedPassword: string): string {
    return createHmac('sha256', getSecretKey()).update(hashedPassword).digest('hex').slice(0, 32);
}

/*
Creates a signed session for the user and stores it in the cookie.
Call after verifying their password, and again after they change it so the current device stays logged in.
*/
export async function createSession(userId: string, hashedPassword: string): Promise<void> {
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

    const token = await new SignJWT({ userId, pv: passwordFingerprint(hashedPassword) })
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
 * @returns the session, or null if there is no valid session. Tokens without a password fingerprint
 * (from before it existed) count as no session, so those users log in once more.
 */
export async function getSession(): Promise<Session | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;

    if (!token) return null;

    try {
        const { payload } = await jwtVerify(token, getSecretKey(), {
            algorithms: ['HS256'],
        });

        if (typeof payload.userId !== 'string' || typeof payload.pv !== 'string') return null;

        return { userId: payload.userId, passwordFingerprint: payload.pv };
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
