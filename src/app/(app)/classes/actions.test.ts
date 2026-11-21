import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
    revalidatePath: vi.fn(),
}));

vi.mock("@/app/lib/auth", () => ({
    getAuthenticatedUserId: vi.fn(),
}));

vi.mock("@/app/lib/prisma", () => ({
    prisma: {
        enrollment: {
            create: vi.fn(),
            deleteMany: vi.fn(),
        },
    },
}));

import { revalidatePath } from "next/cache";
import { getAuthenticatedUserId } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { enrollInClass, leaveClass } from "./actions";

const mockGetUserId = vi.mocked(getAuthenticatedUserId);
const mockCreate = vi.mocked(prisma.enrollment.create);
const mockDeleteMany = vi.mocked(prisma.enrollment.deleteMany);

beforeEach(() => {
    vi.clearAllMocks();
    mockGetUserId.mockResolvedValue("user1");
    mockCreate.mockResolvedValue({ id: "enroll1" } as never);
    mockDeleteMany.mockResolvedValue({ count: 1 });
});

describe("enrollInClass", () => {
    it("Rejects an unauthenticated caller", async () => {
        mockGetUserId.mockResolvedValue(null);
        await expect(enrollInClass("class1")).rejects.toThrow("Unauthorized");
        expect(mockCreate).not.toHaveBeenCalled();
    });

    it("Creates the enrollment for the current user", async () => {
        await enrollInClass("class1");
        expect(mockCreate).toHaveBeenCalledWith({
            data: { userId: "user1", classId: "class1" },
        });
    });

    it("Revalidates enrollment pages", async () => {
        await enrollInClass("class1");
        expect(revalidatePath).toHaveBeenCalledWith("/classes");
        expect(revalidatePath).toHaveBeenCalledWith("/classes/enroll");
        expect(revalidatePath).toHaveBeenCalledWith("/home");
    });

    it("Suppresses a P2002 so a double click doesn't throw", async () => {
        mockCreate.mockRejectedValue({ code: "P2002" });
        await expect(enrollInClass("class1")).resolves.toBeUndefined();
    });

    it("Rethrows other errors", async () => {
        mockCreate.mockRejectedValue(new Error("connection lost"));
        await expect(enrollInClass("class1")).rejects.toThrow("connection lost");
    });
});

describe("leaveClass", () => {
    it("Rejects an unauthenticated caller", async () => {
        mockGetUserId.mockResolvedValue(null);
        await expect(leaveClass("class1")).rejects.toThrow("Unauthorized");
        expect(mockDeleteMany).not.toHaveBeenCalled();
    });

    it("Deletes by userId + classId", async () => {
        await leaveClass("class1");
        expect(mockDeleteMany).toHaveBeenCalledWith({
            where: { userId: "user1", classId: "class1" },
        });
    });

    it("Returns without an error when there's nothing to delete", async () => {
        mockDeleteMany.mockResolvedValue({ count: 0 });
        await expect(leaveClass("class1")).resolves.toBeUndefined();
    });
});
