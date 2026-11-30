'use server';

import { prisma } from '@/app/lib/prisma';
import { getAuthenticatedUserId } from '@/app/lib/auth';
import { paginate } from '@/app/lib/pagination';

export type DiscoverSort = 'newest' | 'favorited';

type DiscoverInput = {
    page?: number;
    q?: string;
    classId?: string;
    sort?: DiscoverSort;
};

const CLASS_FEED_SIZE = 3;

// Class filter value meaning "classes the user is enrolled in".
const MY_CLASSES = 'mine';

// Public notes from other, non-banned users.
function discoverableWhere(userId: string) {
    return {
        visibility: 'PUBLIC' as const,
        userId: { not: userId },
        user: { banned: false },
    };
}

function discoverOrderBy(sort: DiscoverSort) {
    return sort === 'favorited'
        ? [
              { favorites: { _count: 'desc' as const } },
              { updatedAt: 'desc' as const },
              { id: 'asc' as const },
          ]
        : [{ updatedAt: 'desc' as const }, { id: 'asc' as const }];
}

function noteInclude(userId: string) {
    return {
        user: { select: { username: true } },
        class: { select: { classId: true, name: true } },
        module: { select: { id: true, name: true } },
        favorites: {
            where: { userId },
            select: { id: true },
        },
        _count: { select: { favorites: true } },
    };
}

/**
 * Retrieves a page of public notes from other users, optionally filtered by title and class.
 * classId "mine" limits results to the user's enrolled classes.
 */
export async function getDiscoverNotes({
    page = 1,
    q,
    classId,
    sort = 'newest',
}: DiscoverInput = {}) {
    const userId = await getAuthenticatedUserId();
    if (!userId) throw new Error('Unauthorized');

    const search = q?.trim();
    const where = {
        ...discoverableWhere(userId),
        ...(search ? { title: { contains: search, mode: 'insensitive' as const } } : {}),
        ...(classId === MY_CLASSES
            ? { class: { enrollments: { some: { userId } } } }
            : classId
              ? { classId }
              : {}),
    };

    const orderBy = discoverOrderBy(sort);

    const result = await paginate({
        page,
        count: () => prisma.note.count({ where }),
        find: ({ skip, take }) =>
            prisma.note.findMany({
                where,
                orderBy,
                skip,
                take,
                include: noteInclude(userId),
            }),
    });

    return {
        notes: result.items,
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
    };
}

/**
 * Retrieves a few public notes from classes the user is enrolled in, in the given sort order.
 */
export async function getClassFeedNotes(sort: DiscoverSort = 'newest') {
    const userId = await getAuthenticatedUserId();
    if (!userId) throw new Error('Unauthorized');

    return prisma.note.findMany({
        where: {
            ...discoverableWhere(userId),
            class: { enrollments: { some: { userId } } },
        },
        orderBy: discoverOrderBy(sort),
        take: CLASS_FEED_SIZE,
        include: noteInclude(userId),
    });
}

/**
 * Retrieves every class that has at least one discoverable note, for the class filter.
 */
export async function getDiscoverClasses() {
    const userId = await getAuthenticatedUserId();
    if (!userId) throw new Error('Unauthorized');

    return prisma.class.findMany({
        where: { notes: { some: discoverableWhere(userId) } },
        orderBy: { classId: 'asc' },
        select: { id: true, classId: true, name: true },
    });
}

/**
 * Returns whether the user is enrolled in at least one class.
 */
export async function hasEnrolledClasses() {
    const userId = await getAuthenticatedUserId();
    if (!userId) throw new Error('Unauthorized');

    const count = await prisma.enrollment.count({ where: { userId } });
    return count > 0;
}
