'use client';

/* Formatting toolbar for RichTextEditor */

import type { ReactNode } from 'react';
import { useEditorState, type Editor } from '@tiptap/react';

// Text and highlight colors are css variables so the note stays readable in both light and dark mode
const TEXT_COLORS = [
    { name: 'Default', value: '' },
    { name: 'Red', value: 'var(--note-red)' },
    { name: 'Orange', value: 'var(--note-orange)' },
    { name: 'Yellow', value: 'var(--note-yellow)' },
    { name: 'Green', value: 'var(--note-green)' },
    { name: 'Blue', value: 'var(--note-blue)' },
    { name: 'Purple', value: 'var(--note-purple)' },
];

const HIGHLIGHT_COLORS = [
    { name: 'None', value: '' },
    { name: 'Yellow', value: 'var(--note-hl-yellow)' },
    { name: 'Green', value: 'var(--note-hl-green)' },
    { name: 'Blue', value: 'var(--note-hl-blue)' },
    { name: 'Pink', value: 'var(--note-hl-pink)' },
];

const FONT_SIZES = [
    { name: '12', value: '12px' },
    { name: '14', value: '14px' },
    { name: '16', value: '' },
    { name: '18', value: '18px' },
    { name: '20', value: '20px' },
    { name: '26', value: '26px' },
];

type ToolbarProps = {
    editor: Editor;
    onInsertMath: (type: 'inline' | 'block') => void;
};

export default function EditorToolbar({ editor, onInsertMath }: ToolbarProps) {
    /* Rerender the toolbar only when one of these values changes */
    const s = useEditorState({
        editor,
        selector: ({ editor }) => ({
            bold: editor.isActive('bold'),
            italic: editor.isActive('italic'),
            underline: editor.isActive('underline'),
            strike: editor.isActive('strike'),
            code: editor.isActive('code'),
            h1: editor.isActive('heading', { level: 1 }),
            h2: editor.isActive('heading', { level: 2 }),
            h3: editor.isActive('heading', { level: 3 }),
            bulletList: editor.isActive('bulletList'),
            orderedList: editor.isActive('orderedList'),
            blockquote: editor.isActive('blockquote'),
            codeBlock: editor.isActive('codeBlock'),
            alignLeft: editor.isActive({ textAlign: 'left' }),
            alignCenter: editor.isActive({ textAlign: 'center' }),
            alignRight: editor.isActive({ textAlign: 'right' }),
            color: (editor.getAttributes('textStyle').color as string | undefined) ?? '',
            fontSize: (editor.getAttributes('textStyle').fontSize as string | undefined) ?? '',
            highlight: (editor.getAttributes('highlight').color as string | undefined) ?? '',
            canUndo: editor.can().undo(),
            canRedo: editor.can().redo(),
        }),
    });

    const run = () => editor.chain().focus();

    return (
        <div className="toolbar" role="toolbar" aria-label="Formatting">
            <Group>
                <Btn label="Undo (Ctrl+Z)" disabled={!s.canUndo} onClick={() => run().undo().run()}>↶</Btn>
                <Btn label="Redo (Ctrl+Shift+Z)" disabled={!s.canRedo} onClick={() => run().redo().run()}>↷</Btn>
            </Group>

            <Group>
                <select
                    aria-label="Text style"
                    className="toolbar-select"
                    value={s.h1 ? '1' : s.h2 ? '2' : s.h3 ? '3' : 'p'}
                    onChange={(e) => {
                        const v = e.target.value;
                        if (v === 'p') run().setParagraph().run();
                        else run().setHeading({ level: Number(v) as 1 | 2 | 3 }).run();
                    }}
                >
                    <option value="p">Paragraph</option>
                    <option value="1">Heading 1</option>
                    <option value="2">Heading 2</option>
                    <option value="3">Heading 3</option>
                </select>

                <select
                    aria-label="Font size"
                    className="toolbar-select"
                    value={s.fontSize}
                    onChange={(e) =>
                        e.target.value
                            ? run().setFontSize(e.target.value).run()
                            : run().unsetFontSize().run()
                    }
                >
                    {FONT_SIZES.map((f) => (
                        <option key={f.name} value={f.value}>{f.name}</option>
                    ))}
                </select>
            </Group>

            <Group>
                <Btn label="Bold (Ctrl+B)" active={s.bold} onClick={() => run().toggleBold().run()}>
                    <b>B</b>
                </Btn>
                <Btn label="Italic (Ctrl+I)" active={s.italic} onClick={() => run().toggleItalic().run()}>
                    <i>I</i>
                </Btn>
                <Btn label="Underline (Ctrl+U)" active={s.underline} onClick={() => run().toggleUnderline().run()}>
                    <u>U</u>
                </Btn>
                <Btn label="Strikethrough" active={s.strike} onClick={() => run().toggleStrike().run()}>
                    <s>S</s>
                </Btn>
                <Btn label="Inline code" active={s.code} onClick={() => run().toggleCode().run()}>
                    {'</>'}
                </Btn>
            </Group>

            <Group>
                <ColorSelect
                    label="Text color"
                    icon="A"
                    options={TEXT_COLORS}
                    value={s.color}
                    onChange={(v) => (v ? run().setColor(v).run() : run().unsetColor().run())}
                />
                <ColorSelect
                    label="Highlight"
                    icon="▮"
                    options={HIGHLIGHT_COLORS}
                    value={s.highlight}
                    onChange={(v) =>
                        v ? run().setHighlight({ color: v }).run() : run().unsetHighlight().run()
                    }
                />
            </Group>

            <Group>
                <Btn label="Align left" active={s.alignLeft} onClick={() => run().setTextAlign('left').run()}>⇤</Btn>
                <Btn label="Align center" active={s.alignCenter} onClick={() => run().setTextAlign('center').run()}>↔</Btn>
                <Btn label="Align right" active={s.alignRight} onClick={() => run().setTextAlign('right').run()}>⇥</Btn>
            </Group>

            <Group>
                <Btn label="Bulleted list" active={s.bulletList} onClick={() => run().toggleBulletList().run()}>•≡</Btn>
                <Btn label="Numbered list" active={s.orderedList} onClick={() => run().toggleOrderedList().run()}>1≡</Btn>
                <Btn label="Quote" active={s.blockquote} onClick={() => run().toggleBlockquote().run()}>❝</Btn>
                <Btn label="Code block" active={s.codeBlock} onClick={() => run().toggleCodeBlock().run()}>{'{ }'}</Btn>
            </Group>

            <Group>
                <Btn label="Insert inline equation" onClick={() => onInsertMath('inline')}>∑</Btn>
                <Btn label="Insert equation block" onClick={() => onInsertMath('block')}>∑ Block</Btn>
            </Group>

            <Group>
                <Btn
                    label="Clear formatting"
                    onClick={() => run().unsetAllMarks().clearNodes().run()}
                >
                    T̸
                </Btn>
            </Group>
        </div>
    );
}

function Group({ children }: { children: ReactNode }) {
    return <div className="toolbar-group">{children}</div>;
}

function Btn({
    label,
    active = false,
    disabled = false,
    onClick,
    children,
}: {
    label: string;
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            disabled={disabled}
            // Keep the editor's selection when clicking a toolbar button.
            onMouseDown={(e) => e.preventDefault()}
            onClick={onClick}
            className={`toolbar-btn${active ? ' is-active' : ''}`}
        >
            {children}
        </button>
    );
}

function ColorSelect({
    label,
    icon,
    options,
    value,
    onChange,
}: {
    label: string;
    icon: string;
    options: { name: string; value: string }[];
    value: string;
    onChange: (value: string) => void;
}) {
    const current = options.find((o) => o.value === value) ?? options[0];
    return (
        <label className="toolbar-color" title={label}>
            <span
                aria-hidden
                className="toolbar-swatch"
                style={{ color: icon === 'A' ? current.value || undefined : undefined, background: icon === 'A' ? undefined : current.value || undefined }}
            >
                {icon === 'A' ? 'A' : ''}
            </span>
            <select
                aria-label={label}
                className="toolbar-select"
                value={current.value}
                onChange={(e) => onChange(e.target.value)}
            >
                {options.map((o) => (
                    <option key={o.name} value={o.value}>{o.name}</option>
                ))}
            </select>
        </label>
    );
}
