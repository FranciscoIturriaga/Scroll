import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", async () => {
    const React = await import("react");
    return {
        default: ({ href, children }: { href: string; children: React.ReactNode }) =>
            React.createElement("a", { href }, children),
    };
});

vi.mock("next/navigation", () => ({
    notFound: vi.fn(() => {
        throw new Error("NEXT_NOT_FOUND");
    }),
}));

vi.mock("@/app/lib/auth", () => ({
    getCurrentUser: vi.fn(),
}));

vi.mock("@/app/lib/prisma", () => ({
    prisma: {
        class: { findUnique: vi.fn() },
        module: { findMany: vi.fn() },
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
import ClassDetailPage from "./page";

const mockGetUser = vi.mocked(getCurrentUser);
const mockFindClass = vi.mocked(prisma.class.findUnique);
const mockFindModules = vi.mocked(prisma.module.findMany);

const alice = { id: "user1", username: "alice", email: "alice@test.test", role: "USER" as const };

beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(alice);
    mockFindClass.mockResolvedValue(classData());
    mockFindModules.mockResolvedValue([]);
});

function classData({ enrolled = false, notes = 0 } = {}) {
    return {
        id: "class1",
        classId: "CEN3031",
        name: "Software Engineering",
        enrollments: enrolled ? [{ id: "enroll1" }] : [],
        _count: { notes },
    } as never;
}

function module(id: string, name: string, notes: number) {
    return { id, name, _count: { notes } } as never;
}

async function render(classId = "CEN3031") {
    const element = await ClassDetailPage({
        params: Promise.resolve({ classId }),
        searchParams: Promise.resolve({}),
    });
    return renderToStaticMarkup(element as React.ReactElement);
}

describe("ClassDetailPage", () => {
    it("Returns null when nobody is logged in", async () => {
        mockGetUser.mockResolvedValue(null);
        expect(
            await ClassDetailPage({
                params: Promise.resolve({ classId: "CEN3031" }),
                searchParams: Promise.resolve({}),
            })
        ).toBeNull();
    });

    it("Calls notFound when a class code doesn't exist", async () => {
        mockFindClass.mockResolvedValue(null);
        await expect(render("MISSING")).rejects.toThrow("NEXT_NOT_FOUND");
    });

    it("Shows Enroll with the DB id when the user isn't enrolled", async () => {
        mockFindClass.mockResolvedValue(classData({ enrolled: false }));
        const html = await render();
        expect(html).toContain('data-testid="enroll-class1"');
        expect(html).not.toContain('data-testid="leave-class1"');
    });

    it("Button shows Leave when the user is enrolled", async () => {
        mockFindClass.mockResolvedValue(classData({ enrolled: true }));
        const html = await render();
        expect(html).toContain('data-testid="leave-class1"');
        expect(html).not.toContain('data-testid="enroll-class1"');
    });

    it("Shows an empty message when the class has no modules", async () => {
        mockFindModules.mockResolvedValue([]);
        const html = await render();
        expect(html).toContain("This class has no modules yet");
    });

    it("Links each module with its public note count", async () => {
        mockFindModules.mockResolvedValue([
            module("mod1", "Module 1 — Intro", 2),
            module("mod2", "Module 2 — Design", 0),
        ]);
        const html = await render();

        expect(html).toContain("Module 1 — Intro");
        expect(html).toContain("2 public notes");
        expect(html).toContain('href="/modules/mod1"');
        expect(html).toContain('href="/modules/mod2"');
    });

    it("Orders modules by number, not by input order", async () => {
        mockFindModules.mockResolvedValue([
            module("mod8", "Module 8", 0),
            module("mod5", "Module 5", 0),
            module("mod2", "Module 2", 0),
        ]);
        const html = await render();

        const idx2 = html.indexOf("Module 2");
        const idx5 = html.indexOf("Module 5");
        const idx8 = html.indexOf("Module 8");

        expect(idx2).toBeGreaterThanOrEqual(0);
        expect(idx5).toBeGreaterThanOrEqual(0);
        expect(idx8).toBeGreaterThanOrEqual(0);
        expect(idx2).toBeLessThan(idx5);
        expect(idx5).toBeLessThan(idx8);
    });

    it("Pluralizes the visible note count correctly", async () => {
        mockFindClass.mockResolvedValue(classData({ notes: 1 }));
        expect(await render()).toContain("1 note<");
    });

    it("Links to the class notes page and back to /classes/", async () => {
        mockFindClass.mockResolvedValue(classData());
        const html = await render();
        expect(html).toContain('href="/classes/CEN3031/notes"');
        expect(html).toContain('href="/classes"');
    });
});
