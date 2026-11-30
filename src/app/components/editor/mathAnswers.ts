// Shows the answer after equations ending in "="

import katex, { type KatexOptions } from 'katex';
import { BlockMath, InlineMath } from '@tiptap/extension-mathematics';
import type { CalcResult } from './calculate';

type Calculator = typeof import('./calculate');

let calculator: Calculator | null = null;
let loading: Promise<Calculator> | null = null;

export function loadCalculator(): Promise<Calculator> {
    loading ??= import('./calculate').then((loaded) => (calculator = loaded));
    return loading;
}

export function answerLatex(result: CalcResult): string {
    return `${result.approximate ? '\\approx' : '='} ${result.latex}`;
}

export function endsWithEquals(latex: string): boolean {
    const trimmed = latex.trim();
    return trimmed.endsWith('=') && trimmed !== '=';
}

function drawAnswer(target: HTMLElement, latex: string, katexOptions?: KatexOptions) {
    const result = calculator?.calculate(latex);
    if (!result) return;

    katex.render(latex.trim().replace(/=$/, ''), target, katexOptions);

    const answer = document.createElement('span');
    answer.className = 'math-answer';
    katex.render(answerLatex(result), answer, katexOptions);
    target.appendChild(answer);
}

function addAnswer(target: HTMLElement, latex: string, katexOptions?: KatexOptions) {
    if (!endsWithEquals(latex)) return;

    if (calculator) {
        drawAnswer(target, latex, katexOptions);
    } else {
        loadCalculator()
            .then(() => drawAnswer(target, latex, katexOptions))
            .catch(() => {});
    }
}

export const InlineMathWithAnswer = InlineMath.extend({
    addNodeView() {
        const drawMath = this.parent?.();
        const { katexOptions } = this.options;
        if (!drawMath) return null;

        return (props) => {
            const view = drawMath(props);
            addAnswer(view.dom as HTMLElement, props.node.attrs.latex, katexOptions);
            return view;
        };
    },
});

export const BlockMathWithAnswer = BlockMath.extend({
    addNodeView() {
        const drawMath = this.parent?.();
        const { katexOptions } = this.options;
        if (!drawMath) return null;

        return (props) => {
            const view = drawMath(props);
            const dom = view.dom as HTMLElement;
            const target = dom.querySelector<HTMLElement>('.block-math-inner') ?? dom;
            addAnswer(target, props.node.attrs.latex, katexOptions);
            return view;
        };
    },
});
