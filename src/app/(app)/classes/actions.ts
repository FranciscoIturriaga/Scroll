'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/app/lib/prisma';
import { getAuthenticatedUserId } from '@/app/lib/auth';

/**
 * Enrolls the current user in the class.
 * Also guards against double-clicking.
 */
export async function enrollInClass(classDbId: string): Promise<void> {
    const userId = await getAuthenticatedUserId();
    if (!userId) throw new Error('Unauthorized');

    try {
        await prisma.enrollment.create({
            data: { userId, classId: classDbId },
        });
    } catch (err) {
        if ((err as { code?: string }).code !== 'P2002') throw err;
    }

    revalidatePath('/classes');
    revalidatePath('/classes/enroll');
    revalidatePath('/home');
}

/**
 * Removes the currently enrolled user from the class.
 */
export async function leaveClass(classDbId: string): Promise<void> {
    const userId = await getAuthenticatedUserId();
    if (!userId) throw new Error('Unauthorized');

    await prisma.enrollment.deleteMany({
        where: { userId, classId: classDbId },
    });

    revalidatePath('/classes');
    revalidatePath('/classes/enroll');
    revalidatePath('/home');
}
