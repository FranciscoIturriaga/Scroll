'use client';

/*
 * Text:
 * Rich text editor for Scroll notes with LaTeX math support
 * Built with Tiptap (https://tiptap.dev) with KaTeX for rendering math.
 *
 * Math:
 * Toolbar buttons insert inline (∑) or block (∑ Block) equations.
 * Typing $$x^2$$ creates inline math; $$$x^2$$$ on its own line creates a block.
 */

import { useCallback, useState } from 'react';
import { EditorContent, useEditor, type JSONContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { TextStyle, Color, FontSize } from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import { Placeholder } from '@tiptap/extensions';
import { NodeSelection, TextSelection, type Transaction } from '@tiptap/pm/state';
import { TabKeys } from './tabKeys';
import { BlockMathWithAnswer, InlineMathWithAnswer } from './mathAnswers';
import 'katex/dist/katex.min.css';

import EditorToolbar from './EditorToolbar';
import MathDialog, { type MathDialogState } from './MathDialog';
import './editor.css';

type RichTextEditorProps = {
    /* Starting content: Tiptap JSON, or an HTML string */
    content?: JSONContent | string;
    /* Called with the new content every time the note changes */
    onChange?: (content: JSONContent) => void;
    /* Set to false for a read-only view */
    editable?: boolean;
    /* Gray hint text shown while the note is empty */
    placeholder?: string;
};

export default function RichTextEditor({
    content = '',
    onChange,
    editable = true,
    placeholder = 'Start taking notes…',
}: RichTextEditorProps) {
    const [mathDialog, setMathDialog] = useState<MathDialogState | null>(null);

    const editor = useEditor({
        // Required for Next.js
        immediatelyRender: false,
        editable,
        content,
        extensions: [
            StarterKit.configure({
                heading: { levels: [1, 2, 3] },
                link: { openOnClick: false, autolink: true },
            }),
            Placeholder.configure({ placeholder }),
            TabKeys,
            TextStyle,
            Color,
            FontSize,
            Highlight.configure({ multicolor: true }),
            TextAlign.configure({ types: ['heading', 'paragraph'] }),
            InlineMathWithAnswer.configure({
                katexOptions: { throwOnError: false },
                onClick: (node, pos) => {
                    if (editable) setMathDialog({ type: 'inline', latex: node.attrs.latex, pos });
                },
            }),
            BlockMathWithAnswer.configure({
                katexOptions: { throwOnError: false },
                onClick: (node, pos) => {
                    if (editable) setMathDialog({ type: 'block', latex: node.attrs.latex, pos });
                },
            }),
        ],
        editorProps: {
            attributes: { class: 'editor-content', spellcheck: 'true' },
        },
        onUpdate: ({ editor }) => onChange?.(editor.getJSON()),
    });

    const insertMath = useCallback(
        (type: 'inline' | 'block') => {
            if (!editor) return;
            // Use the selected text as the starting LaTeX if there is any
            const { from, to } = editor.state.selection;
            const selected = editor.state.doc.textBetween(from, to, ' ');
            setMathDialog({ type, latex: selected });
        },
        [editor]
    );

    const saveMath = useCallback(
        (latex: string) => {
            if (!editor || !mathDialog) return;
            const { type, pos } = mathDialog;
            const chain = editor.chain().focus();

            if (pos === undefined) {
                // Inserting new math, replacing any selected text.
                chain.deleteSelection();
                if (type === 'inline') chain.insertInlineMath({ latex });
                else chain.insertBlockMath({ latex }).command(moveBelowBlock);
            } else if (latex.trim() === '') {
                // Remove an empty existing equation
                if (type === 'inline') chain.deleteInlineMath({ pos });
                else chain.deleteBlockMath({ pos });
            } else {
                if (type === 'inline') chain.updateInlineMath({ latex, pos });
                else chain.updateBlockMath({ latex, pos });
            }

            chain.run();
            setMathDialog(null);
        },
        [editor, mathDialog]
    );

    return (
        <div className="editor">
            {editable && editor && <EditorToolbar editor={editor} onInsertMath={insertMath} />}

            <EditorContent editor={editor} />

            {mathDialog && (
                <MathDialog
                    state={mathDialog}
                    onSave={saveMath}
                    onCancel={() => {
                        setMathDialog(null);
                        editor?.commands.focus();
                    }}
                />
            )}
        </div>
    );
}

function moveBelowBlock({ tr }: { tr: Transaction }) {
    if (!(tr.selection instanceof NodeSelection)) return true;
    const below = tr.selection.to;
    if (!tr.doc.resolve(below).nodeAfter?.isTextblock) {
        tr.insert(below, tr.doc.type.schema.nodes.paragraph.create());
    }
    tr.setSelection(TextSelection.create(tr.doc, below + 1));
    return true;
}
