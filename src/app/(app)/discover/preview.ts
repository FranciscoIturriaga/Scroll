import type { JSONContent } from '@tiptap/react';
import { parseContent } from '@/app/components/editor/content';
import { truncate } from '@/app/lib/truncate';

const PREVIEW_LENGTH = 140;

function collectText(node: JSONContent, out: string[]) {
    if (node.text) out.push(node.text);
    node.content?.forEach((child) => collectText(child, out));
}

// Note.body -> short plain-text preview for cards
export function notePreview(body: string | null | undefined): string {
    const parts: string[] = [];
    collectText(parseContent(body), parts);
    const text = parts.join(' ').replace(/\s+/g, ' ').trim();
    return truncate(text, PREVIEW_LENGTH);
}
