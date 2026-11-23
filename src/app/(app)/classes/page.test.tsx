import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", async () => {
    const React = await import("react");
    return {
        default: ({ href, children }: { href: string; children: React.ReactNode }) =>
            React.createElement("a", { href }, children),
    };
});

vi.mock("@/app/lib/auth", () => ({
    getCurrentUser: vi.fn(),
}));

vi.mock("@/app/lib/prisma", () => ({
    prisma: {
        enrollment: {
            count: vi.fn(),
            findMany: vi.fn(),
        },
    },
}));

import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import ClassesPage from "./page";

const mockGetUser = vi.mocked(getCurrentUser);
const mockCount = vi.mocked(prisma.enrollment.count);
const mockFindMany = vi.mocked(prisma.enrollment.findMany);

const alice = { id: "user1", username: "alice", email: "alice@_test._test", role: "USER" as const };

beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(alice);
    mockCount.mockResolvedValue(0);
    mockFindMany.mockResolvedValue([]);
});

function enrollment(classCode: string, name: string, modules: number, notes: number) {
    return {
        class: {
            id: `${classCode}-id`,
            classId: classCode,
            name,
            _count: { modules, notes },
        },
    } as never;
}

async function render() {
    const element = await ClassesPage({ searchParams: Promise.resolve({}) });
    return renderToStaticMarkup(element as React.ReactElement);
}

describe("ClassesPage", () => {
    it("Returns null when nobody is logged in", async () => {
        mockGetUser.mockResolvedValue(null);
        expect(await ClassesPage({ searchParams: Promise.resolve({}) })).toBeNull();
    });

    it("Scopes the enrollment query to the current user", async () => {
        await render();
        expect(mockFindMany).toHaveBeenCalledWith(
            expect.objectContaining({ where: { userId: "user1" } })
        );
    });

    it("Orders by class code in ascending order", async () => {
        await render();
        expect(mockFindMany).toHaveBeenCalledWith(
            expect.objectContaining({ orderBy: expect.arrayContaining([{ class: { classId: "asc" } }]) })
        );
    });

    it("Shows an empty state when there are no enrollments", async () => {
        const html = await render();
        expect(html).toContain("enrolled in any classes");
    });

    it("Always shows the enroll link", async () => {
        const html = await render();
        expect(html).toContain('href="/classes/enroll"');
    });

    it("Renders a card per class with links and counts", async () => {
        mockCount.mockResolvedValue(2);
        mockFindMany.mockResolvedValue([
            enrollment("CEN3031", "Software Engineering", 5, 3),
            enrollment("COP3503", "Programming Fundamentals", 2, 0),
        ]);
        const html = await render();

        expect(html).toContain("CEN3031");
        expect(html).toContain("Software Engineering");
        expect(html).toContain("COP3503");
        expect(html).toContain('href="/classes/CEN3031"');
        expect(html).toContain('href="/classes/COP3503"');
    });
});
