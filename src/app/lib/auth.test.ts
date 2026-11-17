import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Next.js redirect() throws to stop the request, so the mock throws too
vi.mock("next/navigation", () => ({
    redirect: vi.fn((url: string) => {
        throw new Error(`NEXT_REDIRECT:${url}`);
    }),
}));

vi.mock("next/headers", () => ({
    cookies: vi.fn(),
}));

vi.mock("@/app/lib/prisma", () => ({
    prisma: {
        user: {
            findUnique: vi.fn(),
        },
    },
}));

// Keep the real passwordFingerprint, but control which session is in the cookie
vi.mock("@/app/lib/session", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/app/lib/session")>()),
    getSession: vi.fn(),
}));

import { prisma } from "@/app/lib/prisma";
import { getSession, passwordFingerprint } from "@/app/lib/session";
import { getCurrentUser, requireAdmin } from "./auth";

const mockFindUser = vi.mocked(prisma.user.findUnique);
const mockGetSession = vi.mocked(getSession);

const CURRENT_HASH = "salt1:currenthash";
const OLD_HASH = "salt0:oldhash";

// A user row as Prisma returns it to getCurrentUser()
function dbUser(overrides: Record<string, unknown> = {}) {
    return {
        id: "user-1",
        email: "student@example.test",
        username: "student",
        role: "USER",
        banned: false,
        hashedPassword: CURRENT_HASH,
        ...overrides,
    } as never;
}

// A session that matches whichever password hash is passed in
function sessionFor(hash: string) {
    return { userId: "user-1", passwordFingerprint: passwordFingerprint(hash) };
}

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("SESSION_SECRET", "test-secret-that-is-at-least-32-characters-long");
});

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("getCurrentUser", () => {
    it("returns null when there is no session", async () => {
        mockGetSession.mockResolvedValue(null);

        await expect(getCurrentUser()).resolves.toBeNull();
        expect(mockFindUser).not.toHaveBeenCalled();
    });

    it("returns null for a deleted user", async () => {
        mockGetSession.mockResolvedValue(sessionFor(CURRENT_HASH));
        mockFindUser.mockResolvedValue(null);

        await expect(getCurrentUser()).resolves.toBeNull();
    });

    it("returns null for a banned user", async () => {
        mockGetSession.mockResolvedValue(sessionFor(CURRENT_HASH));
        mockFindUser.mockResolvedValue(dbUser({ banned: true }));

        await expect(getCurrentUser()).resolves.toBeNull();
    });

    it("returns null for a session from before the last password change", async () => {
        mockGetSession.mockResolvedValue(sessionFor(OLD_HASH));
        mockFindUser.mockResolvedValue(dbUser());

        await expect(getCurrentUser()).resolves.toBeNull();
    });

    it("returns the user without the password hash when the session is valid", async () => {
        mockGetSession.mockResolvedValue(sessionFor(CURRENT_HASH));
        mockFindUser.mockResolvedValue(dbUser());

        const user = await getCurrentUser();

        expect(user).toEqual({ id: "user-1", email: "student@example.test", username: "student", role: "USER" });
        expect(user).not.toHaveProperty("hashedPassword");
    });
});

describe("requireAdmin", () => {
    it("sends logged-out visitors to /login", async () => {
        mockGetSession.mockResolvedValue(null);

        await expect(requireAdmin()).rejects.toThrow("NEXT_REDIRECT:/login");
    });

    it("sends students to /home", async () => {
        mockGetSession.mockResolvedValue(sessionFor(CURRENT_HASH));
        mockFindUser.mockResolvedValue(dbUser());

        await expect(requireAdmin()).rejects.toThrow("NEXT_REDIRECT:/home");
    });

    it("returns the admin", async () => {
        mockGetSession.mockResolvedValue(sessionFor(CURRENT_HASH));
        mockFindUser.mockResolvedValue(dbUser({ role: "ADMIN" }));

        await expect(requireAdmin()).resolves.toMatchObject({ id: "user-1", role: "ADMIN" });
    });
});
