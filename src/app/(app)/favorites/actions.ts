'use server';

import { prisma } from '@/app/lib/prisma';
import { getAuthenticatedUserId } from '@/app/lib/auth';
import { paginate } from '@/app/lib/pagination';

/**
 * Retrieves a page of notes favorited by the user sorted by most recent.
 */
export async function getFavorites(page: number = 1) {
    const userId = await getAuthenticatedUserId();
    if (!userId) throw new Error('Unauthorized');

    const where = {
        userId,
        OR: [
            { note: { userId } },
            { note: { visibility: 'PUBLIC' as const } },
        ],
    };

    const result = await paginate({
        page,
        count: () => prisma.favorite.count({ where }),
        find: ({ skip, take }) =>
            prisma.favorite.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip,
                take,
                include: {
                    note: {
                        include: {
                            user: { select: { username: true } },
                        },
                    },
                },
            }),
    });

    return {
        favorites: result.items,
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
    };
}
