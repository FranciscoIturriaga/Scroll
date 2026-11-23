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
    redirect: vi.fn((url: string) => {
        throw new Error(`NEXT_REDIRECT:${url}`);
    }),
}));

vi.mock("@/app/lib/auth", () => ({
    getCurrentUser: vi.fn(),
}));

vi.mock("@/app/lib/prisma", () => ({
    prisma: {
        module: { findUnique: vi.fn() },
        note: {
            count: vi.fn(),
            findMany: vi.fn(),
        },
    },
}));

vi.mock("@/app/lib/date", () => ({
    formatRelativeTime: () => "2h ago",
}));

vi.mock("@/app/components/favoriteButton", async () => {
    const React = await import("react");
    return { default: () => React.createElement("button", { "data-testid": "favorite" }, "♥") };
});

vi.mock("@/app/components/visibilityDropdown", async () => {
    const React = await import("react");
    return { default: () => React.createElement("select", { "data-testid": "visibility" }) };
});

vi.mock("@/app/components/shareButton", async () => {
    const React = await import("react");
    return { default: () => React.createElement("button", { "data-testid": "share" }, "Share") };
});

vi.mock("@/app/components/deleteNoteButton", async () => {
    const React = await import("react");
    return { default: () => React.createElement("button", { "data-testid": "delete" }, "Delete") };
});

import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import ModulePage from "./page";

const mockGetUser = vi.mocked(getCurrentUser);
const mockFindModule = vi.mocked(prisma.module.findUnique);
const mockCount = vi.mocked(prisma.note.count);
const mockFindNotes = vi.mocked(prisma.note.findMany);

const alice = { id: "user1", username: "alice", email: "alice@_test._test", role: "USER" as const };

beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(alice);
    mockFindModule.mockResolvedValue({
        id: "mod1",
        name: "Week 1 — Intro",
        classId: "class1",
        parentClass: { id: "class1", classId: "CEN3031", name: "Software Engineering" },
    } as never);
    mockCount.mockResolvedValue(0);
    mockFindNotes.mockResolvedValue([]);
});

function note({ id = "note1", title = "Lecture 1", userId = "user1" } = {}) {
    return {
        id,
        title,
        body: "…",
        userId,
        visibility: "PRIVATE",
        classId: "class1",
        moduleId: "mod1",
        updatedAt: new Date(),
        user: { username: userId === "user1" ? "alice" : "bob" },
        favorites: [],
    } as never;
}

async function render(id = "mod1") {
    const element = await ModulePage({
        params: Promise.resolve({ id }),
        searchParams: Promise.resolve({}),
    });
    return renderToStaticMarkup(element as React.ReactElement);
}

describe("ModulePage", () => {
    it("Redirects to /login/ when nobody is logged in", async () => {
        mockGetUser.mockResolvedValue(null);
        await expect(
            ModulePage({
                params: Promise.resolve({ id: "mod1" }),
                searchParams: Promise.resolve({}),
            })
        ).rejects.toThrow("NEXT_REDIRECT:/login");
    });

    it("Calls notFound when the module doesn't exist", async () => {
        mockFindModule.mockResolvedValue(null);
        await expect(render("missing")).rejects.toThrow("NEXT_NOT_FOUND");
    });

    it("Applies the visibility filter", async () => {
        await render();
        expect(mockFindNotes).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    moduleId: "mod1",
                    OR: [{ visibility: "PUBLIC" }, { userId: "user1" }],
                },
            })
        );
    });

    it("Shows an empty message when the module has no notes", async () => {
        expect(await render()).toContain("No notes in this module yet");
    });

    it("Renders a note's title, author and time", async () => {
        mockCount.mockResolvedValue(1);
        mockFindNotes.mockResolvedValue([note()]);
        const html = await render();
        expect(html).toContain("Lecture 1");
        expect(html).toContain("by alice");
        expect(html).toContain("2h ago");
    });

    it("Shows owner controls on your own note", async () => {
        mockCount.mockResolvedValue(1);
        mockFindNotes.mockResolvedValue([note({ userId: "user1" })]);
        const html = await render();
        expect(html).toContain('data-testid="visibility"');
        expect(html).toContain('data-testid="share"');
        expect(html).toContain('data-testid="delete"');
    });

    it("Hides owner controls on someone else's note", async () => {
        mockCount.mockResolvedValue(1);
        mockFindNotes.mockResolvedValue([note({ userId: "user2" })]);
        const html = await render();
        expect(html).toContain('data-testid="favorite"');
        expect(html).not.toContain('data-testid="delete"');
    });

    it("Links back to the parent class and to each note", async () => {
        mockCount.mockResolvedValue(1);
        mockFindNotes.mockResolvedValue([note({ id: "note42" })]);
        const html = await render();
        expect(html).toContain('href="/classes/CEN3031"');
        expect(html).toContain('href="/notes/note42"');
    });
});
