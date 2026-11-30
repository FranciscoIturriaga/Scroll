import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/app/lib/prisma', () => ({
    prisma: {
        note: {
            findMany: vi.fn(),
            count: vi.fn(),
        },
        class: {
            findMany: vi.fn(),
        },
        enrollment: {
            count: vi.fn(),
        },
    },
}));

vi.mock('@/app/lib/auth', () => ({
    getAuthenticatedUserId: vi.fn(),
}));

import { prisma } from '@/app/lib/prisma';
import { getAuthenticatedUserId } from '@/app/lib/auth';
import {
    getDiscoverNotes,
    getClassFeedNotes,
    getDiscoverClasses,
    hasEnrolledClasses,
} from './actions';

const findMany = vi.mocked(prisma.note.findMany);
const mockCount = vi.mocked(prisma.note.count);
const classFindMany = vi.mocked(prisma.class.findMany);
const enrollmentCount = vi.mocked(prisma.enrollment.count);
const getUserId = vi.mocked(getAuthenticatedUserId);

describe('getDiscoverNotes', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getUserId.mockResolvedValue('user-1');
        findMany.mockResolvedValue([] as never);
        mockCount.mockResolvedValue(1);
    });

    it('Throws an error if unauthenticated', async () => {
        getUserId.mockResolvedValue(null);
        await expect(getDiscoverNotes()).rejects.toThrow('Unauthorized');
        expect(findMany).not.toHaveBeenCalled();
    });

    it('Only returns public notes', async () => {
        await getDiscoverNotes();
        expect(findMany.mock.calls[0][0]?.where).toMatchObject({ visibility: 'PUBLIC' });
        expect(mockCount.mock.calls[0][0]?.where).toMatchObject({ visibility: 'PUBLIC' });
    });

    it('Excludes the current user\'s notes', async () => {
        await getDiscoverNotes();
        expect(findMany.mock.calls[0][0]?.where).toMatchObject({
            userId: { not: 'user-1' },
        });
    });

    it('Excludes notes by banned users', async () => {
        await getDiscoverNotes();
        expect(findMany.mock.calls[0][0]?.where).toMatchObject({
            user: { banned: false },
        });
    });

    it('Searches titles case-insensitively', async () => {
        await getDiscoverNotes({ q: '  Recursion ' });
        expect(findMany.mock.calls[0][0]?.where).toMatchObject({
            title: { contains: 'Recursion', mode: 'insensitive' },
        });
    });

    it('Ignores an empty search', async () => {
        await getDiscoverNotes({ q: '   ' });
        expect(findMany.mock.calls[0][0]?.where).not.toHaveProperty('title');
    });

    it('Filters by class', async () => {
        await getDiscoverNotes({ classId: 'class-1' });
        expect(findMany.mock.calls[0][0]?.where).toMatchObject({ classId: 'class-1' });
    });

    it('Filters to the user\'s enrolled classes for "mine"', async () => {
        await getDiscoverNotes({ classId: 'mine' });
        const where = findMany.mock.calls[0][0]?.where;
        expect(where).toMatchObject({
            class: { enrollments: { some: { userId: 'user-1' } } },
        });
        expect(where).not.toHaveProperty('classId');
        expect(mockCount.mock.calls[0][0]?.where).toEqual(where);
    });

    it('Keeps the public, not-own, not-banned rules for "mine"', async () => {
        await getDiscoverNotes({ classId: 'mine' });
        expect(findMany.mock.calls[0][0]?.where).toMatchObject({
            visibility: 'PUBLIC',
            userId: { not: 'user-1' },
            user: { banned: false },
        });
    });

    it('Orders newest first by default', async () => {
        await getDiscoverNotes();
        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
            })
        );
    });

    it('Orders by favorites count for the "favorited" sort', async () => {
        await getDiscoverNotes({ sort: 'favorited' });
        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                orderBy: [
                    { favorites: { _count: 'desc' } },
                    { updatedAt: 'desc' },
                    { id: 'asc' },
                ],
            })
        );
    });

    it('Includes the current user\'s favorite and the favorites count', async () => {
        await getDiscoverNotes();
        expect(findMany.mock.calls[0][0]?.include).toMatchObject({
            user: { select: { username: true } },
            favorites: { where: { userId: 'user-1' }, select: { id: true } },
            _count: { select: { favorites: true } },
        });
    });
});

describe('getClassFeedNotes', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getUserId.mockResolvedValue('user-1');
        findMany.mockResolvedValue([] as never);
    });

    it('Throws an error if unauthenticated', async () => {
        getUserId.mockResolvedValue(null);
        await expect(getClassFeedNotes()).rejects.toThrow('Unauthorized');
    });

    it('Only uses classes the user is enrolled in', async () => {
        await getClassFeedNotes();
        expect(findMany.mock.calls[0][0]?.where).toMatchObject({
            class: { enrollments: { some: { userId: 'user-1' } } },
        });
    });

    it('Applies the public, not-own, not-banned rules', async () => {
        await getClassFeedNotes();
        expect(findMany.mock.calls[0][0]?.where).toMatchObject({
            visibility: 'PUBLIC',
            userId: { not: 'user-1' },
            user: { banned: false },
        });
    });

    it('Returns the 3 newest notes by default', async () => {
        await getClassFeedNotes();
        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
                take: 3,
            })
        );
    });

    it('Orders by favorites count for the "favorited" sort', async () => {
        await getClassFeedNotes('favorited');
        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                orderBy: [
                    { favorites: { _count: 'desc' } },
                    { updatedAt: 'desc' },
                    { id: 'asc' },
                ],
                take: 3,
            })
        );
    });
});

describe('getDiscoverClasses', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getUserId.mockResolvedValue('user-1');
        classFindMany.mockResolvedValue([] as never);
    });

    it('Throws an error if unauthenticated', async () => {
        getUserId.mockResolvedValue(null);
        await expect(getDiscoverClasses()).rejects.toThrow('Unauthorized');
    });

    it('Only lists classes with a discoverable note', async () => {
        await getDiscoverClasses();
        expect(classFindMany.mock.calls[0][0]?.where).toMatchObject({
            notes: {
                some: {
                    visibility: 'PUBLIC',
                    userId: { not: 'user-1' },
                    user: { banned: false },
                },
            },
        });
    });
});

describe('hasEnrolledClasses', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getUserId.mockResolvedValue('user-1');
    });

    it('Throws an error if unauthenticated', async () => {
        getUserId.mockResolvedValue(null);
        await expect(hasEnrolledClasses()).rejects.toThrow('Unauthorized');
    });

    it('Returns true when the user has an enrollment', async () => {
        enrollmentCount.mockResolvedValue(2);
        await expect(hasEnrolledClasses()).resolves.toBe(true);
        expect(enrollmentCount).toHaveBeenCalledWith({ where: { userId: 'user-1' } });
    });

    it('Returns false when the user has no enrollments', async () => {
        enrollmentCount.mockResolvedValue(0);
        await expect(hasEnrolledClasses()).resolves.toBe(false);
    });
});
