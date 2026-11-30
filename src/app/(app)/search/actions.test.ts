import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/app/lib/prisma', () => ({
    prisma: {
        class: { findMany: vi.fn() },
        module: { findMany: vi.fn() },
        note: { findMany: vi.fn() },
    },
}));

vi.mock('@/app/lib/auth', () => ({
    getAuthenticatedUserId: vi.fn(),
}));

import { prisma } from '@/app/lib/prisma';
import { getAuthenticatedUserId } from '@/app/lib/auth';
import { searchAll } from './actions';

const findClasses = vi.mocked(prisma.class.findMany);
const findModules = vi.mocked(prisma.module.findMany);
const findNotes = vi.mocked(prisma.note.findMany);
const getUserId = vi.mocked(getAuthenticatedUserId);

function makeClasses(count: number) {
    return Array.from({ length: count }, (_, i) => ({
        id: `class-${i}`,
        classId: `CEN303${i}`,
        name: `Class ${i}`,
        enrollments: i === 0 ? [{ id: 'enr-1' }] : [],
    }));
}

function makeModules(count: number) {
    return Array.from({ length: count }, (_, i) => ({
        id: `module-${i}`,
        name: `Module ${i}`,
        parentClass: { classId: 'CEN3031' },
    }));
}

function makeNotes(count: number) {
    return Array.from({ length: count }, (_, i) => ({
        id: `note-${i}`,
        title: `Note ${i}`,
        userId: i === 0 ? 'user-1' : 'user-2',
        user: { username: i === 0 ? 'me' : 'other' },
        class: { classId: 'CEN3031' },
        module: null,
    }));
}

describe('searchAll', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getUserId.mockResolvedValue('user-1');
        findClasses.mockResolvedValue([] as never);
        findModules.mockResolvedValue([] as never);
        findNotes.mockResolvedValue([] as never);
    });

    it('Throws an error if unauthenticated', async () => {
        getUserId.mockResolvedValue(null);
        await expect(searchAll('cen')).rejects.toThrow('Unauthorized');
    });

    it('Returns empty results without querying for under 2 characters', async () => {
        const result = await searchAll('  c ');
        expect(result).toEqual({ classes: [], modules: [], notes: [], hasMore: false });
        expect(findClasses).not.toHaveBeenCalled();
        expect(findModules).not.toHaveBeenCalled();
        expect(findNotes).not.toHaveBeenCalled();
    });

    it('Matches class code or name case-insensitively with the trimmed query', async () => {
        await searchAll('  cen3031 ');
        expect(findClasses).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    OR: [
                        { classId: { contains: 'cen3031', mode: 'insensitive' } },
                        { name: { contains: 'cen3031', mode: 'insensitive' } },
                    ],
                },
                orderBy: { classId: 'asc' },
            })
        );
    });

    it('Matches module name case-insensitively', async () => {
        await searchAll('arrays');
        expect(findModules).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { name: { contains: 'arrays', mode: 'insensitive' } },
                orderBy: { name: 'asc' },
            })
        );
    });

    it('Matches note title case-insensitively, newest first', async () => {
        await searchAll('Midterm');
        const call = findNotes.mock.calls[0][0];
        expect(call?.where).toMatchObject({
            title: { contains: 'Midterm', mode: 'insensitive' },
        });
        expect(call?.orderBy).toEqual([{ updatedAt: 'desc' }, { id: 'asc' }]);
    });

    it('Only shows own notes or public notes from non-banned authors', async () => {
        await searchAll('notes');
        const call = findNotes.mock.calls[0][0];
        expect(call?.where).toMatchObject({
            OR: [
                { userId: 'user-1' },
                { visibility: 'PUBLIC', user: { banned: false } },
            ],
        });
    });

    it('Maps enrolled and own-note flags', async () => {
        findClasses.mockResolvedValue(makeClasses(2) as never);
        findNotes.mockResolvedValue(makeNotes(2) as never);
        const result = await searchAll('cen');
        expect(result.classes.map((c) => c.enrolled)).toEqual([true, false]);
        expect(result.notes.map((n) => n.isOwn)).toEqual([true, false]);
        expect(result.notes[1]).toMatchObject({ username: 'other', classId: 'CEN3031', moduleName: null });
    });

    it('Caps classes and modules at 3 and fills the rest with notes', async () => {
        findClasses.mockResolvedValue(makeClasses(4) as never);
        findModules.mockResolvedValue(makeModules(4) as never);
        findNotes.mockResolvedValue(makeNotes(11) as never);
        const result = await searchAll('cen');
        expect(result.classes).toHaveLength(3);
        expect(result.modules).toHaveLength(3);
        expect(result.notes).toHaveLength(4);
    });

    it('Lets notes fill all 10 slots when there are no classes or modules', async () => {
        findNotes.mockResolvedValue(makeNotes(10) as never);
        const result = await searchAll('note');
        expect(result.notes).toHaveLength(10);
        expect(result.hasMore).toBe(false);
    });

    it('Fetches one extra per type to detect more results', async () => {
        await searchAll('cen');
        expect(findClasses).toHaveBeenCalledWith(expect.objectContaining({ take: 4 }));
        expect(findModules).toHaveBeenCalledWith(expect.objectContaining({ take: 4 }));
        expect(findNotes).toHaveBeenCalledWith(expect.objectContaining({ take: 11 }));
    });

    it('Sets hasMore when any type has more matches than shown', async () => {
        findClasses.mockResolvedValue(makeClasses(4) as never);
        expect((await searchAll('cen')).hasMore).toBe(true);

        findClasses.mockResolvedValue(makeClasses(1) as never);
        findModules.mockResolvedValue(makeModules(4) as never);
        expect((await searchAll('cen')).hasMore).toBe(true);

        findModules.mockResolvedValue(makeModules(2) as never);
        findNotes.mockResolvedValue(makeNotes(8) as never);
        expect((await searchAll('cen')).hasMore).toBe(true);

        findNotes.mockResolvedValue(makeNotes(7) as never);
        expect((await searchAll('cen')).hasMore).toBe(false);
    });
});
