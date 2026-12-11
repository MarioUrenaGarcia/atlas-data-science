import { describe, expect, it } from 'vitest';
import { formatNumber, texExponents } from '../../../src/lib/format/number.ts';

describe('texExponents', () => {
  it('raises the whole exponent of a number in scientific notation', () => {
    expect(texExponents(`p = ${formatNumber(1e-12, 3)}`)).toBe('p = 1.00 \\times 10^{-12}');
  });

  it('handles positive exponents and several numbers in one formula', () => {
    expect(texExponents('a = 2.5 × 10^9,\\ b = 3.1 × 10^-7')).toBe(
      'a = 2.5 \\times 10^{9},\\ b = 3.1 \\times 10^{-7}',
    );
  });

  it('leaves plain numbers untouched', () => {
    expect(texExponents('z = 1.96,\\ p = 0.0500')).toBe('z = 1.96,\\ p = 0.0500');
  });
});
