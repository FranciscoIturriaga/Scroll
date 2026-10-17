'use server';

import { redirect } from 'next/navigation';
import { deleteSession } from '@/app/lib/session';

/**
 * Logs the current user out by deleting their session cookie.
 *
 * Called from the userMenu dropdown.
 */
export async function logout() {
    await deleteSession();
    redirect('/');
}