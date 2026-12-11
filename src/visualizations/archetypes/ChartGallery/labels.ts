import { defaultTickFormat } from '../../core/svg/tickFormat.ts';

/** Approximate width of one character of an 11 or 12 px chart label. */
export const CHAR_WIDTH = 6.6;
const LABEL_GAP = 8;
const SUPERSCRIPTS = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

/** Powers of ten written as 10 with a superscript exponent from 10 000 on, so they fit narrow axes. */
export function powerTick(value: number): string {
  const exponent = Math.round(Math.log10(value));
  if (value < 1e4 || Math.abs(value - 10 ** exponent) > 1e-9 * value)
    return defaultTickFormat(value);
  const digits = [...String(exponent)].map((d) => SUPERSCRIPTS[Number(d)] ?? d).join('');
  return `10${digits}`;
}

/**
 * Unit for a linear axis with large values: the ticks are divided by it and the
 * axis title names it, so tick labels stay short.
 */
export function axisMagnitude(max: number): { divisor: number; suffix: string } {
  const abs = Math.abs(max);
  if (abs >= 1e7) return { divisor: 1e6, suffix: ' (millones)' };
  if (abs >= 1e4) return { divisor: 1e3, suffix: ' (miles)' };
  return { divisor: 1, suffix: '' };
}

/** Every how many categories a label is written so that neighbouring labels do not touch. */
export function labelStride(labels: readonly string[], width: number): number {
  if (labels.length === 0) return 1;
  const longest = Math.max(...labels.map((label) => label.length));
  const slot = width / labels.length;
  return Math.max(1, Math.ceil((longest * CHAR_WIDTH + LABEL_GAP) / Math.max(1, slot)));
}

/** Splits a label into lines of at most `width` pixels, breaking only between words. */
export function wrapLabel(label: string, width: number): string[] {
  const maxChars = Math.max(4, Math.floor(width / CHAR_WIDTH));
  const lines: string[] = [];
  let current = '';
  for (const word of label.split(' ')) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars || !current) current = candidate;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}
