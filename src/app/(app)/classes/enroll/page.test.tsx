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
        class: { findMany: vi.fn() },
    },
}));

vi.mock("@/app/components/enrollButton", async () => {
    const React = await import("react");
    return {
        EnrollButton: ({ classId }: { classId: string }) =>
            React.createElement("button", { "data-testid": `enroll-${classId}` }, "Enroll"),
        LeaveClassButton: ({ classId }: { classId: string }) =>
            React.createElement("button", { "data-testid": `leave-${classId}` }, "Leave"),
    };
});

import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import EnrollPage from "./page";

const mockGetUser = vi.mocked(getCurrentUser);
const mockFindMany = vi.mocked(prisma.class.findMany);

const alice = { id: "user1", username: "alice", email: "alice@_test._test", role: "USER" as const };

beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(alice);
    mockFindMany.mockResolvedValue([]);
});

function klass(classCode: string, name: string, modules: number, notes: number, enrolled = false) {
    return {
        id: `${classCode}-id`,
        classId: classCode,
        name,
        _count: { modules, notes },
        enrollments: enrolled ? [{ id: "enroll1" }] : [],
    } as never;
}

async function render() {
    const element = await EnrollPage();
    return renderToStaticMarkup(element as React.ReactElement);
}

describe("EnrollPage", () => {
    it("Returns null when nobody is logged in", async () => {
        mockGetUser.mockResolvedValue(null);
        expect(await EnrollPage()).toBeNull();
        expect(mockFindMany).not.toHaveBeenCalled();
    });

    it("Lists all classes with no filter", async () => {
        await render();
        const call = mockFindMany.mock.calls[0][0] as { where?: unknown };
        expect(call.where).toBeUndefined();
        expect(mockFindMany).toHaveBeenCalledWith(
            expect.objectContaining({ orderBy: { classId: "asc" } })
        );
    });

    it("Shows an empty message when there are no classes", async () => {
        expect(await render()).toContain("No classes are available yet");
    });

    it("Shows Enroll for classes the user has not yet joined", async () => {
        mockFindMany.mockResolvedValue([klass("CEN3031", "Software Engineering", 10, 3, false)]);
        const html = await render();
        expect(html).toContain('data-testid="enroll-CEN3031-id"');
        expect(html).not.toContain('data-testid="leave-CEN3031-id"');
    });

    it("Shows Leave for classes the user has already joined", async () => {
        mockFindMany.mockResolvedValue([klass("CEN3031", "Software Engineering", 10, 3, true)]);
        const html = await render();
        expect(html).toContain('data-testid="leave-CEN3031-id"');
        expect(html).not.toContain('data-testid="enroll-CEN3031-id"');
    });

    it("Links each class and back to /classes/", async () => {
        mockFindMany.mockResolvedValue([klass("CEN3031", "Software Engineering", 10, 3)]);
        const html = await render();
        expect(html).toContain('href="/classes/CEN3031"');
        expect(html).toContain('href="/classes"');
    });
});
