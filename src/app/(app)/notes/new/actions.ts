'use server';

import { redirect } from 'next/navigation';
import { createNote } from '@/app/(app)/notes/actions';

type CreateNoteResult = { error: string } | null;

export async function createNoteAction(
    _prevState: CreateNoteResult,
    formData: FormData
): Promise<CreateNoteResult> {
    const title = String(formData.get('title') ?? '').trim();
    const classId = String(formData.get('classId') ?? '');
    const moduleId = String(formData.get('moduleId') ?? '');
    const visibility: 'PRIVATE' | 'PUBLIC' = formData.get('visibility') === 'PUBLIC' ? 'PUBLIC' : 'PRIVATE';

    if (!title) {
        return { error: 'Please enter a note title' };
    }


    let note: { id: string };
    try {
        note = await createNote({
            title,
            body: '',
            classId: classId || undefined,
            moduleId: moduleId || undefined,
            visibility,
        });
    } catch (err) {
        const message =
            err instanceof Error ? err.message : 'Could not create note';
        return { error: message };
    }

    redirect(`/notes/${note.id}/edit`);
}