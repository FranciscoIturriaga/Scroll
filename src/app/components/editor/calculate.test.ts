import { describe, expect, it } from 'vitest';
import { calculate } from './calculate';

describe('calculate', () => {
    describe('exact answers', () => {
        it.each([
            ['1+1', '2'],
            ['\\frac{1}{2}+\\frac{1}{3}', '\\frac{5}{6}'],
            ['\\frac{2}{4}', '\\frac{1}{2}'],
            ['10 \\div 4', '\\frac{5}{2}'],
            ['3 \\times 4', '12'],
            ['5\\cdot 6', '30'],
            ['2(3+4)', '14'],
            ['\\sqrt{8}', '2\\sqrt{2}'],
            ['3!', '6'],
            ['\\sin(\\frac{\\pi}{2})', '1'],
            ['\\cos(\\pi)', '-1'],
            ['\\log(100)', '2'],
            ['-\\frac{1}{2}-\\frac{1}{3}', '-\\frac{5}{6}'],
        ])('%s = %s', (input, expected) => {
            expect(calculate(input)).toEqual({ latex: expected, approximate: false });
        });

        it('keeps the thousands spacing for big whole numbers', () => {
            expect(calculate('2^{10}')).toEqual({ latex: '1\\,024', approximate: false });
        });
    });

    describe('decimal answers when there is no simpler exact form', () => {
        it.each([
            ['\\pi+1', '4.141593'],
            ['\\sqrt{2}', '1.414214'],
            ['\\frac{5}{6}', '0.833333'],
            ['e^2', '7.389056'],
            // trig uses radians
            ['\\sin(30)', '-0.988032'],
        ])('%s ≈ %s', (input, expected) => {
            expect(calculate(input)).toEqual({ latex: expected, approximate: true });
        });

        it('shows decimals typed by the student as plain decimals', () => {
            expect(calculate('1.5\\cdot 2')).toEqual({ latex: '3', approximate: false });
            expect(calculate('0.1+0.2')).toEqual({ latex: '0.3', approximate: false });
        });

        it('uses scientific notation for huge numbers', () => {
            expect(calculate('2^{1000}')).toEqual({ latex: '1.0715 \\times 10^{301}', approximate: true });
        });

        it('uses scientific notation for tiny decimals', () => {
            expect(calculate('0.000000002\\cdot 3')?.latex).toBe('6 \\times 10^{-9}');
        });

        it('keeps small fractions exact', () => {
            expect(calculate('\\frac{1}{10^{9}}')?.latex).toBe('\\frac{1}{1\\,000\\,000\\,000}');
        });
    });

    describe('the trailing equals sign', () => {
        it('ignores a trailing "="', () => {
            expect(calculate('1+1=')).toEqual({ latex: '2', approximate: false });
            expect(calculate('  \\frac{1}{2}+\\frac{1}{2} =  ')).toEqual({ latex: '1', approximate: false });
        });

        it('repeats a plain whole number', () => {
            expect(calculate('5=')).toEqual({ latex: '5', approximate: false });
        });
    });

    describe('no answer', () => {
        it.each([
            ['an empty equation', ''],
            ['just an equals sign', '='],
            ['a variable', 'x+2='],
            ['a variable that could be simplified', '2x+3x='],
            ['an equation instead of a calculation', 'y=2x'],
            ['an answer that was already inserted', '\\pi+1 \\approx 4.141593'],
            ['a comparison', '1 < 2'],
            ['division by zero', '\\frac{1}{0}='],
            ['zero divided by zero', '\\frac{0}{0}='],
            ['a complex number', '\\sqrt{-4}='],
            ['unfinished LaTeX', '\\frac{1}{'],
            ['a lone backslash', '\\'],
        ])('%s', (_, input) => {
            expect(calculate(input)).toBeNull();
        });
    });
});
