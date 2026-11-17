import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// Next.js redirect() throws to stop the request, so the mock throws too.
vi.mock("next/navigation", () => ({
    redirect: vi.fn((url: string) => {
        throw new Error(`NEXT_REDIRECT:${url}`);
    }),
}));

vi.mock("@/app/lib/prisma", () => ({
    prisma: {
        user: {
            findUnique: vi.fn(),
        },
    },
}));

vi.mock("@/app/lib/session", () => ({
    createSession: vi.fn(),
}));

// Real hashing, but watch verifyPassword so we can see it ran
vi.mock("@/app/lib/password", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/app/lib/password")>();
    return { ...actual, verifyPassword: vi.fn(actual.verifyPassword) };
});

import { prisma } from "@/app/lib/prisma";
import { createSession } from "@/app/lib/session";
import { hashPassword, verifyPassword } from "@/app/lib/password";
import { login } from "./actions";

const mockFindUser = vi.mocked(prisma.user.findUnique);
const mockCreateSession = vi.mocked(createSession);
const mockVerifyPassword = vi.mocked(verifyPassword);

const PASSWORD = "correct-password";
let hashedPassword: string;

function form(email: string, password: string): FormData {
    const data = new FormData();
    data.set("email", email);
    data.set("password", password);
    return data;
}

function dbUser(overrides: Record<string, unknown> = {}) {
    return { id: "user-1", hashedPassword, banned: false, ...overrides } as never;
}

beforeAll(async () => {
    hashedPassword = await hashPassword(PASSWORD);
});

beforeEach(() => {
    vi.clearAllMocks();
});

describe("login", () => {
    it("rejects a wrong password with the generic error", async () => {
        mockFindUser.mockResolvedValue(dbUser());

        await expect(login(null, form("student@example.test", "wrong-password"))).resolves.toEqual({
            error: "Invalid email or password",
        });
        expect(mockCreateSession).not.toHaveBeenCalled();
    });

    it("rejects an unknown email with the same error, and still checks a password", async () => {
        mockFindUser.mockResolvedValue(null);

        await expect(login(null, form("nobody@example.test", PASSWORD))).resolves.toEqual({
            error: "Invalid email or password",
        });
        // Checking a dummy hash keeps the response time the same as for a real account.
        expect(mockVerifyPassword).toHaveBeenCalledTimes(1);
        expect(mockCreateSession).not.toHaveBeenCalled();
    });

    it("blocks a banned user once the password is correct", async () => {
        mockFindUser.mockResolvedValue(dbUser({ banned: true }));

        await expect(login(null, form("student@example.test", PASSWORD))).resolves.toEqual({
            error: "This account has been disabled",
        });
        expect(mockCreateSession).not.toHaveBeenCalled();
    });

    it("does not reveal a ban to someone with the wrong password", async () => {
        mockFindUser.mockResolvedValue(dbUser({ banned: true }));

        await expect(login(null, form("student@example.test", "wrong-password"))).resolves.toEqual({
            error: "Invalid email or password",
        });
    });

    it("rejects empty fields without looking up the user", async () => {
        await expect(login(null, form("", ""))).resolves.toEqual({
            error: "Please enter your email and password",
        });
        expect(mockFindUser).not.toHaveBeenCalled();
    });

    it("creates a session and redirects to /home on success", async () => {
        mockFindUser.mockResolvedValue(dbUser());

        await expect(login(null, form("  Student@Example.TEST ", PASSWORD))).rejects.toThrow("NEXT_REDIRECT:/home");

        expect(mockFindUser).toHaveBeenCalledWith(
            expect.objectContaining({ where: { email: "student@example.test" } })
        );
        expect(mockCreateSession).toHaveBeenCalledWith("user-1", hashedPassword);
    });
});
