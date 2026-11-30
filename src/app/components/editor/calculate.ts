// Inline calculations using cortex-js. Main function is calculate(0)

import { ComputeEngine, isNumber } from '@cortex-js/compute-engine';

export type CalcResult = {
    latex: string;
    approximate: boolean;
};

const DECIMAL_PLACES = 6;
const MAX_EXACT_LENGTH = 30;

let engine: ComputeEngine | null = null;

function getEngine() {
    engine ??= new ComputeEngine();
    return engine;
}

export function calculate(input: string): CalcResult | null {
    const expression = input.trim().replace(/=\s*$/, '').trim();

    if (expression === '' || expression.includes('=')) return null;

    try {
        const parsed = getEngine().parse(expression);
        if (!parsed.isValid) return null;

        if (parsed.unknowns.length > 0) return null;

        const exact = parsed.evaluate();
        const numeric = exact.N();

        if (typeof numeric.re !== 'number' || !Number.isFinite(numeric.re)) return null;
        if (typeof numeric.im === 'number' && numeric.im !== 0) return null;

        if (isNumber(exact) && exact.isExact && exact.latex.length <= MAX_EXACT_LENGTH) {
            const isWholeNumber = Number.isInteger(numeric.re);
            const asTyped = getEngine().parse(expression, { form: 'raw' });
            const unchanged = exact.latex === asTyped.latex;

            if (unchanged && !isWholeNumber) {
                return { latex: formatDecimal(numeric.re), approximate: true };
            }
            return { latex: exact.latex, approximate: false };
        }

        const decimal = formatDecimal(numeric.re);
        const isExactDecimal = isNumber(exact) && Number.parseFloat(decimal) === numeric.re;
        return { latex: decimal, approximate: !isExactDecimal };
    } catch {
        return null;
    }
}

function formatDecimal(value: number): string {
    const size = Math.abs(value);

    if (size !== 0 && (size >= 1e12 || size < 1e-6)) {
        const [mantissa, exponent] = value.toExponential(4).split('e');
        return `${trimZeros(mantissa)} \\times 10^{${Number.parseInt(exponent, 10)}}`;
    }

    const rounded = trimZeros(value.toFixed(DECIMAL_PLACES));
    return rounded === '-0' ? '0' : rounded;
}

function trimZeros(text: string): string {
    return text.includes('.') ? text.replace(/\.?0+$/, '') : text;
}
