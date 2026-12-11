/**
 * Colors of the illustrated elements. They come from the same colorblind-safe
 * data palette as the charts, so a person drawn in the scene and the bar or
 * point that represents it in the chart share one color.
 */
export type Tone = number | 'highlight' | 'neutral' | 'muted';

export function toneColor(tone: Tone = 'neutral'): string {
  if (tone === 'highlight') return 'var(--data-5)';
  if (tone === 'neutral') return 'var(--data-neutral)';
  if (tone === 'muted') return 'var(--color-border-strong)';
  return `var(--data-${(Math.abs(Math.trunc(tone)) % 8) + 1})`;
}

/** Lighter version of a tone for faces, windows and inner parts. */
export function toneLight(tone: Tone = 'neutral'): string {
  return `color-mix(in srgb, ${toneColor(tone)} 45%, var(--color-surface))`;
}

/** Outline color shared by every illustration, like the strokes of the README figures. */
export const INK = 'var(--color-text)';
export const LINE = 'var(--color-border-strong)';
export const PAPER = 'var(--color-surface)';
