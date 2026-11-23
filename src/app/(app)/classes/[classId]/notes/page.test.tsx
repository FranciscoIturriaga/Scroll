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
import ClassNotesPage from "./page";

const mockGetUser = vi.mocked(getCurrentUser);
const mockFindClass = vi.mocked(prisma.class.findUnique);
const mockCount = vi.mocked(prisma.note.count);
const mockFindNotes = vi.mocked(prisma.note.findMany);

const alice = { id: "user1", username: "alice", email: "alice@test.test", role: "USER" as const };

beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue(alice);
    mockFindClass.mockResolvedValue({ id: "class1", classId: "CEN3031", name: "Software Engineering" } as never);
    mockCount.mockResolvedValue(0);
    mockFindNotes.mockResolvedValue([]);
});

function note({
                  id = "note1",
                  title = "Lecture 1",
                  userId = "user1",
                  module = null as null | { id: string; name: string },
              } = {}) {
    return {
        id,
        title,
        body: "…",
        userId,
        visibility: "PRIVATE",
        classId: "class1",
        moduleId: module?.id ?? null,
        updatedAt: new Date(),
        user: { username: userId === "user1" ? "alice" : "bob" },
        module,
        favorites: [],
    } as never;
}

async function render(classId = "CEN3031") {
    const element = await ClassNotesPage({
        params: Promise.resolve({ classId }),
        searchParams: Promise.resolve({}),
    });
    return renderToStaticMarkup(element as React.ReactElement);
}

describe("ClassNotesPage", () => {
    it("Returns null when nobody is logged in", async () => {
        mockGetUser.mockResolvedValue(null);
        expect(
            await ClassNotesPage({
                params: Promise.resolve({ classId: "CEN3031" }),
                searchParams: Promise.resolve({}),
            })
        ).toBeNull();
    });

    it("Calls notFound when a class code doesn't exist", async () => {
        mockFindClass.mockResolvedValue(null);
        await expect(render("MISSING")).rejects.toThrow("NEXT_NOT_FOUND");
    });

    it("Applies the visibility filter", async () => {
        await render();
        expect(mockFindNotes).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    classId: "class1",
                    OR: [{ visibility: "PUBLIC" }, { userId: "user1" }],
                },
                orderBy: expect.arrayContaining([{ updatedAt: "desc" }]),
            })
        );
    });

    it("Shows an empty message when no notes are visible", async () => {
        expect(await render()).toContain("No notes in this class yet");
    });

    it("Shows a \"-\" for notes without a module", async () => {
        mockCount.mockResolvedValue(1);
        mockFindNotes.mockResolvedValue([note({ id: "note1", title: "Unassigned", module: null })]);
        const html = await render();
        expect(html).toContain("Unassigned");
        expect(html).toContain(">—<");
    });

    it("Links the module when the note has one", async () => {
        mockCount.mockResolvedValue(1);
        mockFindNotes.mockResolvedValue([
            note({ module: { id: "mod1", name: "Week 1" } }),
        ]);
        expect(await render()).toContain('href="/modules/mod1"');
    });

    it("Shows owner controls only on your own notes", async () => {
        mockCount.mockResolvedValue(1);
        mockFindNotes.mockResolvedValue([note({ userId: "user1" })]);
        const mine = await render();
        expect(mine).toContain('data-testid="delete"');

        mockFindNotes.mockResolvedValue([note({ userId: "user2" })]);
        const theirs = await render();
        expect(theirs).toContain('data-testid="favorite"');
        expect(theirs).not.toContain('data-testid="delete"');
    });
});
