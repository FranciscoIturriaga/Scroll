'use server';

// Server action for the profile page.

import { prisma } from '@/app/lib/prisma';
import { getCurrentUser } from '@/app/lib/auth';

/*
Retrieves the logged-in user's profile details.
Never select the password hash.
*/
export async function getProfile() {
    const user = await getCurrentUser();

    if (!user) {
        throw new Error('Unauthorized');
    }

    return prisma.user.findUniqueOrThrow({
        where: { id: user.id },
        select: {
            username: true,
            email: true,
            role: true,
            createdAt: true,
            _count: { select: { notes: true, enrollments: true } },
        },
    });
}
