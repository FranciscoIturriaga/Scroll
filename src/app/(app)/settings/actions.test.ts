import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
    revalidatePath: vi.fn(),
}));

vi.mock("@/app/lib/auth", () => ({
    getCurrentUser: vi.fn(),
}));

vi.mock("@/app/lib/session", () => ({
    createSession: vi.fn(),
}));

vi.mock("@/app/lib/prisma", () => ({
    prisma: {
        user: {
            findUnique: vi.fn(),
            update: vi.fn(),
        },
    },
}));

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/app/lib/auth";
import { createSession } from "@/app/lib/session";
import { prisma } from "@/app/lib/prisma";
import { hashPassword, verifyPassword } from "@/app/lib/password";
import { changePassword, changeUsername } from "./actions";

const mockGetCurrentUser = vi.mocked(getCurrentUser);
const mockCreateSession = vi.mocked(createSession);
const mockFindUser = vi.mocked(prisma.user.findUnique);
const mockUpdateUser = vi.mocked(prisma.user.update);

const USER = { id: "user-1", email: "student@example.test", username: "student", role: "USER" as const };
const CURRENT_PASSWORD = "current-password-1";
const NEW_PASSWORD = "brand-new-password-2";
let currentHash: string;

function passwordForm(current: string, next: string, confirm = next): FormData {
    const data = new FormData();
    data.set("currentPassword", current);
    data.set("newPassword", next);
    data.set("confirmPassword", confirm);
    return data;
}

function usernameForm(username: string): FormData {
    const data = new FormData();
    data.set("username", username);
    return data;
}

beforeAll(async () => {
    currentHash = await hashPassword(CURRENT_PASSWORD);
});

beforeEach(() => {
    vi.clearAllMocks();
    mockGetCurrentUser.mockResolvedValue(USER);
    mockFindUser.mockResolvedValue({ hashedPassword: currentHash } as never);
    mockUpdateUser.mockResolvedValue({} as never);
});

describe("changePassword", () => {
    it("requires a logged-in user", async () => {
        mockGetCurrentUser.mockResolvedValue(null);

        await expect(changePassword(null, passwordForm(CURRENT_PASSWORD, NEW_PASSWORD))).resolves.toEqual({
            error: "You must be logged in",
        });
    });

    it("rejects a wrong current password", async () => {
        await expect(changePassword(null, passwordForm("not-my-password", NEW_PASSWORD))).resolves.toEqual({
            error: "Current password is incorrect",
        });
        expect(mockUpdateUser).not.toHaveBeenCalled();
    });

    it("rejects a new password that is too short", async () => {
        await expect(changePassword(null, passwordForm(CURRENT_PASSWORD, "short"))).resolves.toEqual({
            error: "Password must be at least 8 characters",
        });
        expect(mockUpdateUser).not.toHaveBeenCalled();
    });

    it("rejects a new password without a number or symbol", async () => {
        await expect(changePassword(null, passwordForm(CURRENT_PASSWORD, "onlyletters"))).resolves.toEqual({
            error: "Password must include a number",
        });
        expect(mockUpdateUser).not.toHaveBeenCalled();
    });

    it("rejects a confirmation that does not match", async () => {
        await expect(
            changePassword(null, passwordForm(CURRENT_PASSWORD, NEW_PASSWORD, "something-else"))
        ).resolves.toEqual({ error: "New passwords do not match" });
        expect(mockUpdateUser).not.toHaveBeenCalled();
    });

    it("rejects reusing the current password", async () => {
        await expect(changePassword(null, passwordForm(CURRENT_PASSWORD, CURRENT_PASSWORD))).resolves.toEqual({
            error: "New password must be different from your current password",
        });
        expect(mockUpdateUser).not.toHaveBeenCalled();
    });

    it("saves a hash of the new password and keeps this device logged in", async () => {
        await expect(changePassword(null, passwordForm(CURRENT_PASSWORD, NEW_PASSWORD))).resolves.toEqual({
            success: "Password updated",
        });

        const saved = (mockUpdateUser.mock.calls[0][0] as { data: { hashedPassword: string } }).data.hashedPassword;
        expect(saved).not.toContain(NEW_PASSWORD);
        await expect(verifyPassword(NEW_PASSWORD, saved)).resolves.toBe(true);
        await expect(verifyPassword(CURRENT_PASSWORD, saved)).resolves.toBe(false);

        // A fresh session with the new hash is what ends every other session.
        expect(mockCreateSession).toHaveBeenCalledWith("user-1", saved);
    });
});

describe("changeUsername", () => {
    it("requires a logged-in user", async () => {
        mockGetCurrentUser.mockResolvedValue(null);

        await expect(changeUsername(null, usernameForm("new_name"))).resolves.toEqual({
            error: "You must be logged in",
        });
    });

    it("rejects an invalid username", async () => {
        await expect(changeUsername(null, usernameForm("bad name!"))).resolves.toEqual({
            error: "Username must be 3–24 characters: letters, numbers, or underscores",
        });
        expect(mockUpdateUser).not.toHaveBeenCalled();
    });

    it("rejects the username the user already has", async () => {
        await expect(changeUsername(null, usernameForm("student"))).resolves.toEqual({
            error: "That is already your username",
        });
        expect(mockUpdateUser).not.toHaveBeenCalled();
    });

    it("reports a taken username", async () => {
        // Prisma error P2002 is a unique constraint violation
        mockUpdateUser.mockRejectedValue({ code: "P2002" });

        await expect(changeUsername(null, usernameForm("someone_else"))).resolves.toEqual({
            error: "Username is already taken",
        });
    });

    it("saves the new username and refreshes the pages that show it", async () => {
        await expect(changeUsername(null, usernameForm("new_name"))).resolves.toEqual({
            success: "Username updated",
        });

        expect(mockUpdateUser).toHaveBeenCalledWith({ where: { id: "user-1" }, data: { username: "new_name" } });
        expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    });
});
