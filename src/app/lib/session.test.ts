import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SignJWT } from "jose";

// In-memory stand-in for the Next.js cookie store
const cookieJar = vi.hoisted(() => new Map<string, string>());

vi.mock("next/headers", () => ({
    cookies: async () => ({
        get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name) } : undefined),
        set: (name: string, value: string) => {
            cookieJar.set(name, value);
        },
        delete: (name: string) => {
            cookieJar.delete(name);
        },
    }),
}));

import { createSession, deleteSession, getSession, passwordFingerprint } from "./session";

const SECRET = "test-secret-that-is-at-least-32-characters-long";
const HASH_A = "aaaa1111:bbbb2222";
const HASH_B = "cccc3333:dddd4444";

// Signs a token the same way the app does, with whatever claims a test needs
async function signToken(claims: Record<string, unknown>, secret = SECRET): Promise<string> {
    return new SignJWT(claims)
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("7d")
        .sign(new TextEncoder().encode(secret));
}

beforeEach(() => {
    cookieJar.clear();
    vi.stubEnv("SESSION_SECRET", SECRET);
});

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("passwordFingerprint", () => {
    it("is the same every time for the same hash", () => {
        expect(passwordFingerprint(HASH_A)).toBe(passwordFingerprint(HASH_A));
    });

    it("is different for a different hash", () => {
        expect(passwordFingerprint(HASH_A)).not.toBe(passwordFingerprint(HASH_B));
    });

    it("does not reveal the hash itself", () => {
        const fingerprint = passwordFingerprint(HASH_A);
        expect(fingerprint).toMatch(/^[0-9a-f]{32}$/);
        expect(fingerprint).not.toContain("aaaa1111");
    });
});

describe("sessions", () => {
    it("reads back the user id and password fingerprint it created", async () => {
        await createSession("user-1", HASH_A);

        await expect(getSession()).resolves.toEqual({
            userId: "user-1",
            passwordFingerprint: passwordFingerprint(HASH_A),
        });
    });

    it("rejects a token without a password fingerprint", async () => {
        cookieJar.set("session", await signToken({ userId: "user-1" }));

        await expect(getSession()).resolves.toBeNull();
    });

    it("rejects a token signed with a different secret", async () => {
        const forged = await signToken(
            { userId: "user-1", pv: passwordFingerprint(HASH_A) },
            "some-other-secret-that-is-at-least-32-characters"
        );
        cookieJar.set("session", forged);

        await expect(getSession()).resolves.toBeNull();
    });

    it("returns null when there is no session cookie", async () => {
        await expect(getSession()).resolves.toBeNull();
    });

    it("logs out by deleting the cookie", async () => {
        await createSession("user-1", HASH_A);
        await deleteSession();

        await expect(getSession()).resolves.toBeNull();
    });

    it("refuses to create a session without a long enough SESSION_SECRET", async () => {
        vi.stubEnv("SESSION_SECRET", "too-short");

        await expect(createSession("user-1", HASH_A)).rejects.toThrow("SESSION_SECRET");
    });
});
