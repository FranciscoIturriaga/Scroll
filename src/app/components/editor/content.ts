/*
 * Helpers for saving editor content in the Note.body column
 * The editor works with Tiptap JSON because it can keep colors, highlights, alignment, font sizes, equations */

import type { JSONContent } from '@tiptap/react';

export const EMPTY_DOC: JSONContent = { type: 'doc', content: [{ type: 'paragraph' }] };

// Editor content -> string for Note.body
export function serializeContent(content: JSONContent): string {
    return JSON.stringify(content);
}

/*
 * Note.body -> editor content
 * Falls back to treating the body as plain text, so that way older notes will still open.
 */
export function parseContent(body: string | null | undefined): JSONContent {
    if (!body) return EMPTY_DOC;
    try {
        const parsed = JSON.parse(body);
        if (parsed && parsed.type === 'doc') return parsed as JSONContent;
    } catch {
        // if not JSON, fall to text
    }
    return {
        type: 'doc',
        content: body.split('\n').map((line) =>
            line ? { type: 'paragraph', content: [{ type: 'text', text: line }] } : { type: 'paragraph' }
        ),
    };
}
