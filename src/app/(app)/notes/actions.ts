'use server';

import { prisma } from '@/app/lib/prisma';
import { getAuthenticatedUserId } from '@/app/lib/auth';
import { revalidatePath } from "next/cache";

/**
 * Creates a note belonging to the authenticated user.
 */

type CreateNoteInput = {
    title: string;
    body: string;
    moduleId?: string;
    classId?: string;
    visibility?: 'PRIVATE' | 'PUBLIC'
};

export async function createNote(
    input: CreateNoteInput
) {

    const userId = await getAuthenticatedUserId();

    if (!userId) {
        throw new Error('Unauthorized');
    }

    const title = input.title.trim();

    if (!title) {
        throw new Error('Note title is required');
    }

    if (input.classId) {
        const enrolled = await prisma.enrollment.findUnique({
            where: { userId_classId: { userId, classId: input.classId } },
        });
        if (!enrolled) throw new Error('You are not enrolled in that class');
    }

    return prisma.note.create({
        data: {
            title,
            body: input.body,
            userId,
            visibility: input.visibility ?? 'PRIVATE',
            ...(input.classId
                ? { classId: input.classId }
                : {}),
            ...(input.moduleId
                ? { moduleId: input.moduleId }
                : {}),
        },
    });
}


/**
 * Retrieves all notes belonging to the authenticated user.
 */
export async function getNotes() {
    const userId = await getAuthenticatedUserId();

    if (!userId) {
        throw new Error('Unauthorized');
    }

    return prisma.note.findMany({
        where: {
            userId,
        },
        orderBy: {
            updatedAt: 'desc',
        },
    });
}


/**
 * Updates a note belonging to the authenticated user.
 */
export async function updateNote(
    noteId: string,
    input: { title: string; body: string }
) {
    const userId = await getAuthenticatedUserId();

    if (!userId) {
        throw new Error('Unauthorized');
    }

    const title = input.title.trim();

    if (!title) {
        throw new Error('Note title is required');
    }

    return prisma.note.update({
        where: {
            id: noteId,
            userId,
        },
        data: {
            title,
            body: input.body,
        },
    });
}


/**
 * Deletes a note belonging to the authenticated user.
 */
export async function deleteNote(noteId: string): Promise<void> {
    const userId = await getAuthenticatedUserId();

    if (!userId) {
        throw new Error('Unauthorized');
    }

    try {
        await prisma.note.delete({
            where: {
                id: noteId,
                userId,
            },
        });
    } catch (error) {
        const code = (error as { code?: string }).code;
        //P2025 is a Prisma error code signifying that the row to be deleted does not exist
        if (code != 'P2025') throw error;
    }

    revalidatePath('/notes');
    revalidatePath('/home');
}

/**
 * Note visibility toggle
 */

export async function setVisibility(noteId: string, visibility: 'PRIVATE' | 'PUBLIC') {
    const userId = await getAuthenticatedUserId();

    if (!userId) {
        throw new Error('Unauthorized');
    }

    await prisma.note.updateMany({
        where: { id: noteId, userId },
        data: { visibility },
    });

    revalidatePath('/notes');
    revalidatePath('/home');
}


