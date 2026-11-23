import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const store = vi.hoisted(() => ({
    classes: [] as Array<{ id: string; classId: string; name: string }>,
    modules: [] as Array<{ id: string; name: string; classId: string }>,
    enrollments: [] as Array<{ userId: string; classId: string }>,
    notes: [] as Array<{
        id: string;
        title: string;
        userId: string;
        classId: string;
        moduleId: string | null;
        visibility: "PRIVATE" | "PUBLIC";
    }>,
}));

vi.mock("next/link", async () => {
    const React = await import("react");
    return {
        default: ({ href, children }: { href: string; children: React.ReactNode }) =>
            React.createElement("a", { href }, children),
    };
});

vi.mock("next/cache", () => ({
    revalidatePath: vi.fn(),
}));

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
    getAuthenticatedUserId: vi.fn(),
}));

vi.mock("@/app/lib/date", () => ({
    formatRelativeTime: () => "2h ago",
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

vi.mock("@/app/lib/prisma", () => ({
    prisma: {
        class: {
            findUnique: vi.fn(async ({ where, select, include }: {
                where: { classId: string };
                select?: unknown;
                include?: {
                    enrollments?: { where?: { userId?: string } };
                    _count?: { select?: { notes?: { where?: { OR?: Array<{ userId?: string }> } } } };
                };
            }) => {
                const cls = store.classes.find((c) => c.classId === where.classId);
                if (!cls) return null;
                if (select) return cls;

                const viewerId = include?.enrollments?.where?.userId;
                const countViewerId = include?._count?.select?.notes?.where?.OR?.find((o) => o.userId)?.userId;

                return {
                    ...cls,
                    enrollments: viewerId
                        ? store.enrollments
                            .filter((e) => e.classId === cls.id && e.userId === viewerId)
                            .map((e, i) => ({ id: `enroll${i}` }))
                        : [],
                    _count: {
                        notes: store.notes.filter(
                            (n) =>
                                n.classId === cls.id &&
                                (n.visibility === "PUBLIC" || n.userId === countViewerId)
                        ).length,
                    },
                };
            }),
            findMany: vi.fn(async ({ include }: {
                include?: { enrollments?: { where?: { userId?: string } } };
            } = {}) => {
                const viewerId = include?.enrollments?.where?.userId;
                return store.classes.map((c) => ({
                    ...c,
                    _count: {
                        modules: store.modules.filter((m) => m.classId === c.id).length,
                        notes: store.notes.filter(
                            (n) => n.classId === c.id && n.visibility === "PUBLIC"
                        ).length,
                    },
                    enrollments: viewerId
                        ? store.enrollments
                            .filter((e) => e.classId === c.id && e.userId === viewerId)
                            .map((e, i) => ({ id: `enroll${i}` }))
                        : [],
                }));
            }),
        },
        module: {
            findMany: vi.fn(async ({ where, skip, take }: {
                where: { classId: string };
                skip?: number;
                take?: number;
            }) => {
                const filtered = store.modules
                    .filter((m) => m.classId === where.classId)
                    .map((m) => ({
                        id: m.id,
                        name: m.name,
                        _count: {
                            notes: store.notes.filter(
                                (n) => n.moduleId === m.id && n.visibility === "PUBLIC"
                            ).length,
                        },
                    }));
                const start = skip ?? 0;
                return filtered.slice(start, start + (take ?? filtered.length));
            }),
            findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
                const mod = store.modules.find((m) => m.id === where.id);
                if (!mod) return null;
                return {
                    ...mod,
                    parentClass: store.classes.find((c) => c.id === mod.classId),
                };
            }),
        },
        enrollment: {
            count: vi.fn(async ({ where }: { where: { userId: string } }) =>
                store.enrollments.filter((e) => e.userId === where.userId).length
            ),
            findMany: vi.fn(async ({ where, skip, take }: {
                where: { userId: string };
                skip?: number;
                take?: number;
            }) => {
                const filtered = store.enrollments
                    .filter((e) => e.userId === where.userId)
                    .map((e) => {
                        const cls = store.classes.find((c) => c.id === e.classId);
                        return {
                            class: {
                                ...cls,
                                _count: {
                                    modules: store.modules.filter((m) => m.classId === cls?.id).length,
                                    notes: store.notes.filter(
                                        (n) => n.classId === cls?.id && n.visibility === "PUBLIC"
                                    ).length,
                                },
                            },
                        };
                    });
                const start = skip ?? 0;
                return filtered.slice(start, start + (take ?? filtered.length));
            }),
            create: vi.fn(async ({ data }: { data: { userId: string; classId: string } }) => {
                if (store.enrollments.some((e) => e.userId === data.userId && e.classId === data.classId)) {
                    throw { code: "P2002" };
                }
                store.enrollments.push(data);
                return data;
            }),
            deleteMany: vi.fn(async ({ where }: { where: { userId: string; classId: string } }) => {
                const before = store.enrollments.length;
                store.enrollments = store.enrollments.filter(
                    (e) => !(e.userId === where.userId && e.classId === where.classId)
                );
                return { count: before - store.enrollments.length };
            }),
        },
        note: {
            count: vi.fn(async ({ where }: {
                where: {
                    userId?: string;
                    moduleId?: string;
                    classId?: string;
                    OR?: Array<{ visibility?: string; userId?: string }>;
                };
            }) => {
                const viewerId = where.OR?.find((o) => o.userId)?.userId;
                return store.notes.filter((n) => {
                    if (where.userId && n.userId !== where.userId) return false;
                    if (where.moduleId && n.moduleId !== where.moduleId) return false;
                    if (where.classId && n.classId !== where.classId) return false;
                    if (where.OR) return n.visibility === "PUBLIC" || n.userId === viewerId;
                    return true;
                }).length;
            }),
            findMany: vi.fn(async ({ where, skip, take }: {
                where: {
                    userId?: string;
                    moduleId?: string;
                    classId?: string;
                    OR?: Array<{ visibility?: string; userId?: string }>;
                };
                skip?: number;
                take?: number;
            }) => {
                const viewerId = where.OR?.find((o) => o.userId)?.userId;
                const filtered = store.notes
                    .filter((n) => {
                        if (where.userId && n.userId !== where.userId) return false;
                        if (where.moduleId && n.moduleId !== where.moduleId) return false;
                        if (where.classId && n.classId !== where.classId) return false;
                        if (where.OR) return n.visibility === "PUBLIC" || n.userId === viewerId;
                        return true;
                    })
                    .map((n) => {
                        const mod = store.modules.find((m) => m.id === n.moduleId);
                        return {
                            ...n,
                            body: "",
                            updatedAt: new Date(),
                            user: { username: n.userId === "user1" ? "alice" : "bob" },
                            module: mod ?? null,
                            favorites: [],
                        };
                    });
                const start = skip ?? 0;
                return filtered.slice(start, start + (take ?? filtered.length));
            }),
        },
    },
}));

import { getCurrentUser, getAuthenticatedUserId } from "@/app/lib/auth";
import { enrollInClass, leaveClass } from "../actions";
import ClassesPage from "../page";
import ClassDetailPage from "../[classId]/page";
import ModulePage from "../../modules/[id]/page";
import ClassNotesPage from "../[classId]/notes/page";

const alice = { id: "user1", username: "alice", email: "alice@test.test", role: "USER" as const };
const bob = { id: "user2", username: "bob", email: "bob@test.test", role: "USER" as const };

function actAs(user: typeof alice | typeof bob) {
    vi.mocked(getCurrentUser).mockResolvedValue(user);
    vi.mocked(getAuthenticatedUserId).mockResolvedValue(user.id);
}

function seed() {
    store.classes = [
        { id: "class1", classId: "CEN3031", name: "Software Engineering" },
        { id: "class2", classId: "COP3503", name: "Programming Fundamentals" },
    ];
    store.modules = [
        { id: "mod1", name: "Module 1 — Intro", classId: "class1" },
        { id: "mod2", name: "Module 2 — Design", classId: "class1" },
    ];
    store.enrollments = [];
    store.notes = [];
}

beforeEach(() => {
    vi.clearAllMocks();
    seed();
    actAs(alice);
});

async function classesHtml() {
    const el = await ClassesPage({ searchParams: Promise.resolve({}) });
    return el ? renderToStaticMarkup(el as React.ReactElement) : "";
}

async function classDetailHtml(classId: string) {
    const el = await ClassDetailPage({
        params: Promise.resolve({ classId }),
        searchParams: Promise.resolve({}),
    });
    return el ? renderToStaticMarkup(el as React.ReactElement) : "";
}

async function moduleHtml(id: string) {
    const el = await ModulePage({
        params: Promise.resolve({ id }),
        searchParams: Promise.resolve({}),
    });
    return el ? renderToStaticMarkup(el as React.ReactElement) : "";
}

async function classNotesHtml(classId: string) {
    const el = await ClassNotesPage({
        params: Promise.resolve({ classId }),
        searchParams: Promise.resolve({}),
    });
    return el ? renderToStaticMarkup(el as React.ReactElement) : "";
}

function decode(html: string): string {
    return html
        .replace(/&#x27;/g, "'")
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");
}

describe("Enroll to classes listing", () => {
    it("enrolling makes the class appear on /classes", async () => {
        expect(await classesHtml()).toContain("enrolled in any classes");

        await enrollInClass("class1");

        const html = await classesHtml();
        expect(html).toContain("Software Engineering");
        expect(html).toContain('href="/classes/CEN3031"');
    });

    it("Each user's enrollment is independent from one another", async () => {
        await enrollInClass("class1");

        actAs(bob);
        expect(await classesHtml()).toContain("enrolled in any classes");
    });

    it("Leaving removes the class", async () => {
        await enrollInClass("class1");
        await leaveClass("class1");
        expect(await classesHtml()).toContain("enrolled in any classes");
    });
});

describe("Enroll to classes detail", () => {
    it("The button flips from Enroll to Leave after enrolling", async () => {
        expect(await classDetailHtml("CEN3031")).toContain('data-testid="enroll-class1"');

        await enrollInClass("class1");

        expect(await classDetailHtml("CEN3031")).toContain('data-testid="leave-class1"');
    });

    it("Enrolling twice doesn't create a duplicate enrollment listing", async () => {
        await enrollInClass("class1");
        await enrollInClass("class1");
        expect(store.enrollments).toHaveLength(1);
    });

    it("One user's enrollment does not make another user appear enrolled", async () => {
        await enrollInClass("class1");

        actAs(bob);
        expect(await classDetailHtml("CEN3031")).toContain('data-testid="enroll-class1"');
        expect(await classDetailHtml("CEN3031")).not.toContain('data-testid="leave-class1"');
    });
});

describe("Enroll page to classes page", () => {
    it("Enrolling a class via the action makes it appear on /classes/", async () => {
        await enrollInClass("class1");

        const classes = await classesHtml();
        expect(classes).toContain("Software Engineering");
        expect(classes).not.toContain("Programming Fundamentals");
    });
});

describe("Class detail to module", () => {
    it("A module link opens a page showing that module's notes", async () => {
        store.notes.push({
            id: "note1",
            title: "Lecture notes",
            userId: "user1",
            classId: "class1",
            moduleId: "mod1",
            visibility: "PRIVATE",
        });

        expect(await classDetailHtml("CEN3031")).toContain('href="/modules/mod1"');
        expect(await moduleHtml("mod1")).toContain("Lecture notes");
    });
});

describe("Visibility rules across pages", () => {
    beforeEach(() => {
        store.notes.push(
            {
                id: "note1",
                title: "Bob's private draft",
                userId: "user2",
                classId: "class1",
                moduleId: "mod1",
                visibility: "PRIVATE",
            },
            {
                id: "note2",
                title: "Bob's shared summary",
                userId: "user2",
                classId: "class1",
                moduleId: "mod1",
                visibility: "PUBLIC",
            }
        );
    });

    it("Alice sees only bob's public note in the module", async () => {
        const html = await moduleHtml("mod1");
        expect(decode(html)).toContain("Bob's shared summary");
        expect(decode(html)).not.toContain("Bob's private draft");
    });

    it("Alice sees only bob's public note in the class notes listing", async () => {
        const html = await classNotesHtml("CEN3031");
        expect(decode(html)).toContain("Bob's shared summary");
        expect(decode(html)).not.toContain("Bob's private draft");
    });

    it("Bob sees both his notes", async () => {
        actAs(bob);
        const html = await moduleHtml("mod1");
        expect(decode(html)).toContain("Bob's private draft");
        expect(decode(html)).toContain("Bob's shared summary");
    });

    it("Alice's class detail note count excludes bob's private note", async () => {
        const html = await classDetailHtml("CEN3031");
        expect(html).toContain("1 note");
        expect(html).not.toContain("2 notes");
    });
});
