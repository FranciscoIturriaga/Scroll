'use server';

import { updateNote } from '@/app/(app)/notes/actions';

export type SaveResult = 'saved' | 'deleted' | 'error';

// saves a note from the editor and wraps updateNote so the editor can tell the note was deleted apart from other errors.

export async function saveNote(
    noteId: string,
    input: { title: string; body: string }
): Promise<SaveResult> {
    try {
        await updateNote(noteId, input);
        return 'saved';
    } catch (error) {
        // P2025
        if ((error as { code?: string }).code === 'P2025') return 'deleted';
        return 'error';
    }
}
