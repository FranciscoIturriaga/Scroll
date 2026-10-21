'use server';

// Server actions for the admin page. Every action re-checks that the caller is an admin.

import { revalidatePath } from 'next/cache';
import { prisma } from '@/app/lib/prisma';
import { requireAdmin } from '@/app/lib/auth';
import { Role } from '@/generated/prisma/enums';

/*
Retrieves every user for the admin table, newest first.
Never selects the password hash.
*/
export async function getUsers() {
    await requireAdmin();

    return prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
            id: true,
            email: true,
            username: true,
            role: true,
            banned: true,
            createdAt: true,
            _count: { select: { notes: true } },
        },
    });
}

/*
Bans or unbans a user.
Takes effect immediately: banned users can't log in, and getCurrentUser() stops recognizing
their existing session. Admins can't ban themselves.
*/
export async function setBanned(userId: string, banned: boolean): Promise<void> {
    const admin = await requireAdmin();

    if (typeof userId !== 'string' || typeof banned !== 'boolean') {
        throw new Error('Invalid input');
    }

    if (userId === admin.id) {
        throw new Error('You cannot ban yourself');
    }

    const result = await prisma.user.updateMany({
        where: { id: userId },
        data: { banned },
    });

    if (result.count === 0) {
        throw new Error('User not found');
    }

    revalidatePath('/admin');
}

/*
Promotes a user to admin or demotes an admin back to a regular user.
Admins can't change their own role, so there is always at least one admin left.
*/
export async function setRole(userId: string, role: Role): Promise<void> {
    const admin = await requireAdmin();

    if (typeof userId !== 'string' || !Object.values(Role).includes(role)) {
        throw new Error('Invalid input');
    }

    if (userId === admin.id) {
        throw new Error('You cannot change your own role');
    }

    const result = await prisma.user.updateMany({
        where: { id: userId },
        data: { role },
    });

    if (result.count === 0) {
        throw new Error('User not found');
    }

    revalidatePath('/admin');
}
