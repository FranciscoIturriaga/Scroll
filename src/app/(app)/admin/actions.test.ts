import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
    revalidatePath: vi.fn(),
}));

vi.mock("@/app/lib/auth", () => ({
    requireAdmin: vi.fn(),
}));

vi.mock("@/app/lib/prisma", () => ({
    prisma: {
        user: {
            findMany: vi.fn(),
            updateMany: vi.fn(),
        },
    },
}));

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { getUsers, setBanned, setRole } from "./actions";

const mockRequireAdmin = vi.mocked(requireAdmin);
const mockUpdateMany = vi.mocked(prisma.user.updateMany);
const mockFindMany = vi.mocked(prisma.user.findMany);

const ADMIN = { id: "admin-1", email: "admin@example.test", username: "admin", role: "ADMIN" as const };

beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue(ADMIN);
    mockUpdateMany.mockResolvedValue({ count: 1 });
    mockFindMany.mockResolvedValue([]);
});

describe("admin actions reject non-admins", () => {
    // requireAdmin() redirects non-admins
    beforeEach(() => {
        mockRequireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT:/home"));
    });

    it("getUsers", async () => {
        await expect(getUsers()).rejects.toThrow("NEXT_REDIRECT:/home");
        expect(mockFindMany).not.toHaveBeenCalled();
    });

    it("setBanned", async () => {
        await expect(setBanned("user-1", true)).rejects.toThrow("NEXT_REDIRECT:/home");
        expect(mockUpdateMany).not.toHaveBeenCalled();
    });

    it("setRole", async () => {
        await expect(setRole("user-1", "ADMIN")).rejects.toThrow("NEXT_REDIRECT:/home");
        expect(mockUpdateMany).not.toHaveBeenCalled();
    });
});

describe("getUsers", () => {
    it("never selects the password hash", async () => {
        await getUsers();

        const query = mockFindMany.mock.calls[0][0] as { select: Record<string, unknown> };
        expect(query.select).not.toHaveProperty("hashedPassword");
    });
});

describe("setBanned", () => {
    it("does not let an admin ban themselves", async () => {
        await expect(setBanned("admin-1", true)).rejects.toThrow("You cannot ban yourself");
        expect(mockUpdateMany).not.toHaveBeenCalled();
    });

    it("rejects invalid input", async () => {
        await expect(setBanned("user-1", "yes" as never)).rejects.toThrow("Invalid input");
        expect(mockUpdateMany).not.toHaveBeenCalled();
    });

    it("fails when the user does not exist", async () => {
        mockUpdateMany.mockResolvedValue({ count: 0 });

        await expect(setBanned("missing", true)).rejects.toThrow("User not found");
    });

    it("bans the user and refreshes the admin page", async () => {
        await setBanned("user-1", true);

        expect(mockUpdateMany).toHaveBeenCalledWith({ where: { id: "user-1" }, data: { banned: true } });
        expect(revalidatePath).toHaveBeenCalledWith("/admin");
    });
});

describe("setRole", () => {
    it("does not let an admin change their own role", async () => {
        await expect(setRole("admin-1", "USER")).rejects.toThrow("You cannot change your own role");
        expect(mockUpdateMany).not.toHaveBeenCalled();
    });

    it("rejects a role that does not exist", async () => {
        await expect(setRole("user-1", "SUPERUSER" as never)).rejects.toThrow("Invalid input");
        expect(mockUpdateMany).not.toHaveBeenCalled();
    });

    it("promotes the user and refreshes the admin page", async () => {
        await setRole("user-1", "ADMIN");

        expect(mockUpdateMany).toHaveBeenCalledWith({ where: { id: "user-1" }, data: { role: "ADMIN" } });
        expect(revalidatePath).toHaveBeenCalledWith("/admin");
    });
});
