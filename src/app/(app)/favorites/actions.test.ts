import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/app/lib/prisma', () => ({
    prisma: {
        favorite: {
            findMany: vi.fn(),
        },
    },
}));

vi.mock('@/app/lib/auth', () => ({
    getAuthenticatedUserId: vi.fn(),
}));

import { prisma } from '@/app/lib/prisma';
import { getAuthenticatedUserId } from '@/app/lib/auth';
import { getFavorites } from './actions';

const findMany = vi.mocked(prisma.favorite.findMany);
const getUserId = vi.mocked(getAuthenticatedUserId);

describe('getFavorites', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getUserId.mockResolvedValue('user-1');
        findMany.mockResolvedValue([] as never);
    });

    it('throws an error if unauthenticated', async () => {
        getUserId.mockResolvedValue(null);
        await expect(getFavorites()).rejects.toThrow('Unauthorized');
    });

    it('filters by current user', async () => {
        await getFavorites();
        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: expect.objectContaining({ userId: 'user-1' }),
            })
        );
    });

    it('filters out other users\' private notes', async () => {
        await getFavorites();
        const call = findMany.mock.calls[0][0];
        // Assert the visibility guard is present — own notes OR public notes
        expect(call?.where).toMatchObject({
            OR: expect.arrayContaining([
                { note: { userId: 'user-1' } },
                { note: { visibility: 'PUBLIC' } },
            ]),
        });
    });

    it('orders newest favorite first', async () => {
        await getFavorites();
        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                orderBy: { createdAt: 'desc' },
            })
        );
    });

    it('includes the note author\'s username', async () => {
        await getFavorites();
        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                include: {
                    note: {
                        include: {
                            user: { select: { username: true } },
                        },
                    },
                },
            })
        );
    });
});
