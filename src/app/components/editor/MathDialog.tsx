'use client';

/* Popup for writing or editing a LaTeX equation, with a live KaTeX preview so LaTeX isn't a pain to use */

import { useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import type { CalcResult } from './calculate';
import { answerLatex, endsWithEquals, loadCalculator } from './mathAnswers';

export type MathDialogState = {
    type: 'inline' | 'block';
    latex: string;
    /* Position of an existing equation being edited, undefined when inserting */
    pos?: number;
};

/* Quick inserts */
const QUICKINSERT = [
    { label: 'a/b', latex: '\\frac{a}{b}' },
    { label: 'x²', latex: 'x^{2}' },
    { label: 'xₙ', latex: 'x_{n}' },
    { label: '√x', latex: '\\sqrt{x}' },
    { label: '∑', latex: '\\sum_{i=1}^{n}' },
    { label: '∫', latex: '\\int_{a}^{b}' },
    { label: 'lim', latex: '\\lim_{x \\to \\infty}' },
    { label: 'π', latex: '\\pi' },
    { label: 'θ', latex: '\\theta' },
    { label: '≤', latex: '\\leq' },
    { label: '≠', latex: '\\neq' },
    { label: '→', latex: '\\rightarrow' },
];

type Props = {
    state: MathDialogState;
    onSave: (latex: string) => void;
    onCancel: () => void;
};

export default function MathDialog({ state, onSave, onCancel }: Props) {
    const [latex, setLatex] = useState(state.latex);
    const [calc, setCalc] = useState<{ latex: string; result: CalcResult | null } | null>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const isEditing = state.pos !== undefined;

    useEffect(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
    }, []);

    const preview = useMemo(() => {
        if (!latex.trim()) return null;
        try {
            return {
                html: katex.renderToString(latex, {
                    displayMode: state.type === 'block',
                    throwOnError: true,
                }),
                error: null,
            };
        } catch (e) {
            return { html: null, error: e instanceof Error ? e.message.replace(/^KaTeX parse error: /, '') : 'Invalid LaTeX' };
        }
    }, [latex, state.type]);

    useEffect(() => {
        let cancelled = false;
        loadCalculator()
            .then(({ calculate }) => {
                if (!cancelled) setCalc({ latex, result: calculate(latex) });
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [latex]);

    const answer = calc?.latex === latex ? calc.result : null;
    const answerHtml = useMemo(
        () => (answer ? katex.renderToString(answerLatex(answer), { throwOnError: false }) : null),
        [answer]
    );

    const insertResult = () => {
        if (!answer) return;
        setLatex(`${latex.trim().replace(/=$/, '').trim()} ${answerLatex(answer)}`);
        inputRef.current?.focus();
    };

    const insertQUICKINSERT = (snippet: string) => {
        const el = inputRef.current;
        if (!el) return setLatex((l) => l + snippet);
        const start = el.selectionStart;
        const end = el.selectionEnd;
        const next = latex.slice(0, start) + snippet + latex.slice(end);
        setLatex(next);
        requestAnimationFrame(() => {
            el.focus();
            el.setSelectionRange(start + snippet.length, start + snippet.length);
        });
    };

    const canSave = isEditing || latex.trim() !== '';

    return (
        <div className="math-backdrop" onMouseDown={onCancel}>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="math-title"
                className="math-dialog"
                onMouseDown={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                    if (e.key === 'Escape') onCancel();
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && canSave) onSave(latex);
                }}
            >
                <h2 id="math-title" className="math-title">
                    {isEditing ? 'Edit' : 'Insert'} {state.type === 'block' ? 'equation block' : 'inline equation'}
                </h2>

                <div className="math-quick-inserts">
                    {QUICKINSERT.map((s) => (
                        <button
                            key={s.label}
                            type="button"
                            title={s.latex}
                            className="toolbar-btn"
                            onClick={() => insertQUICKINSERT(s.latex)}
                        >
                            {s.label}
                        </button>
                    ))}
                </div>

                <label htmlFor="math-input" className="input-label">
                    LaTeX
                </label>
                <textarea
                    id="math-input"
                    ref={inputRef}
                    value={latex}
                    onChange={(e) => setLatex(e.target.value)}
                    rows={3}
                    spellCheck={false}
                    placeholder="e.g. x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}"
                    className="input-field math-input"
                />

                <div className="math-preview" aria-live="polite">
                    {!preview && <span className="text-subtle-text">Preview appears here</span>}
                    {preview?.html && <div dangerouslySetInnerHTML={{ __html: preview.html }} />}
                    {preview?.error && <span className="math-error">{preview.error}</span>}
                </div>

                {answerHtml && (
                    <div className="math-result" aria-live="polite">
                        <span className="math-answer" dangerouslySetInnerHTML={{ __html: answerHtml }} />
                        {endsWithEquals(latex) ? (
                            <span className="math-hint">The answer shows in your note automatically</span>
                        ) : (
                            <button type="button" className="btn-outline" onClick={insertResult}>
                                Insert result
                            </button>
                        )}
                    </div>
                )}

                <div className="math-actions">
                    <button type="button" className="btn-outline" onClick={onCancel}>
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="btn-outline math-save"
                        disabled={!canSave}
                        onClick={() => onSave(latex)}
                    >
                        {isEditing && !latex.trim() ? 'Remove' : isEditing ? 'Update' : 'Insert'}
                    </button>
                </div>
                <p className="math-hint">Ctrl+Enter to save / Esc to cancel</p>
            </div>
        </div>
    );
}
