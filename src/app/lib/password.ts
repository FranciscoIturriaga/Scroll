/**
 * Password hashing and verification.
 *
 * Stored format: a string <salt>:<derivedKey> in hex
 */

import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

export async function hashPassword(password: string): Promise<string> {
    const salt = randomBytes(SALT_LENGTH).toString('hex');
    const derivedKey = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
    return `${salt}:${derivedKey.toString('hex')}`;
}

/**
 * A login auth function.
 *
 * Check whether a plaintext password matches a stored hash.
 *
 * @returns true/false based on if the password matches the hash in the db.
 */
export async function verifyPassword(
    password: string,
    stored: string
): Promise<boolean> {
    const [salt, key] = stored.split(':');

    // Malformed stored value — refuse rather than throw.
    if (!salt || !key) return false;

    const derivedKey = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
    const keyBuffer = Buffer.from(key, 'hex');

    // Lengths must match before timingSafeEqual, which throws on mismatch.
    if (keyBuffer.length !== derivedKey.length) return false;

    return timingSafeEqual(keyBuffer, derivedKey);
}