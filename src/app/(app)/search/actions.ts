'use server';

import { prisma } from '@/app/lib/prisma';
import { getAuthenticatedUserId } from '@/app/lib/auth';

const MAX_RESULTS = 10;
const MAX_CLASSES = 3;
const MAX_MODULES = 3;
const MIN_QUERY_LENGTH = 2;

export type SearchResults = {
    classes: { id: string; classId: string; name: string; enrolled: boolean }[];
    modules: { id: string; name: string; classId: string }[];
    notes: {
        id: string;
        title: string;
        userId: string;
        username: string;
        classId: string | null;
        moduleName: string | null;
        isOwn: boolean;
    }[];
    hasMore: boolean;
};

/**
 * Searches classes (UF code or name), modules (name) and visible notes (title) for the header search box.
 * Returns up to 10 results: at most 3 classes and 3 modules, with notes filling the rest.
 */
export async function searchAll(query: string): Promise<SearchResults> {
    const userId = await getAuthenticatedUserId();
    if (!userId) throw new Error('Unauthorized');

    const q = query.trim();
    if (q.length < MIN_QUERY_LENGTH) {
        return { classes: [], modules: [], notes: [], hasMore: false };
    }

    const contains = { contains: q, mode: 'insensitive' as const };

    // Notes can fill up to all 10 slots, so fetch enough for that case (plus one) and trim once the
    // class and module counts are known. This lets the three queries run in parallel.
    const [classRows, moduleRows, noteRows] = await Promise.all([
        prisma.class.findMany({
            where: { OR: [{ classId: contains }, { name: contains }] },
            orderBy: { classId: 'asc' },
            take: MAX_CLASSES + 1,
            select: {
                id: true,
                classId: true,
                name: true,
                enrollments: { where: { userId }, select: { id: true } },
            },
        }),
        prisma.module.findMany({
            where: { name: contains },
            orderBy: { name: 'asc' },
            take: MAX_MODULES + 1,
            select: {
                id: true,
                name: true,
                parentClass: { select: { classId: true } },
            },
        }),
        prisma.note.findMany({
            where: {
                title: contains,
                OR: [
                    { userId },
                    { visibility: 'PUBLIC', user: { banned: false } },
                ],
            },
            orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
            take: MAX_RESULTS + 1,
            select: {
                id: true,
                title: true,
                userId: true,
                user: { select: { username: true } },
                class: { select: { classId: true } },
                module: { select: { name: true } },
            },
        }),
    ]);

    const classes = classRows.slice(0, MAX_CLASSES);
    const modules = moduleRows.slice(0, MAX_MODULES);
    const noteLimit = MAX_RESULTS - classes.length - modules.length;
    const notes = noteRows.slice(0, noteLimit);

    const hasMore =
        classRows.length > MAX_CLASSES ||
        moduleRows.length > MAX_MODULES ||
        noteRows.length > noteLimit;

    return {
        classes: classes.map((c) => ({
            id: c.id,
            classId: c.classId,
            name: c.name,
            enrolled: c.enrollments.length > 0,
        })),
        modules: modules.map((m) => ({
            id: m.id,
            name: m.name,
            classId: m.parentClass.classId,
        })),
        notes: notes.map((n) => ({
            id: n.id,
            title: n.title,
            userId: n.userId,
            username: n.user.username,
            classId: n.class?.classId ?? null,
            moduleName: n.module?.name ?? null,
            isOwn: n.userId === userId,
        })),
        hasMore,
    };
}
