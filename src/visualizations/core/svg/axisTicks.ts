import { textWidth } from './measureText.ts';

export interface Scale {
  (value: number): number;
  ticks?: (count?: number) => number[];
  domain: () => number[];
}

export const TICK_FONT = 11;
export const LABEL_FONT = 12;
/** Smallest free space between two tick labels on a bottom axis. */
const TICK_GAP = 8;
/** Vertical room one tick label needs on a left axis. */
const ROW_HEIGHT = 15;

/** True when every pair of neighboring tick labels keeps its gap along the axis. */
function fits(
  values: readonly number[],
  scale: Scale,
  format: (value: number) => string,
  orientation: 'bottom' | 'left',
): boolean {
  for (let i = 1; i < values.length; i += 1) {
    const a = values[i - 1] ?? 0;
    const b = values[i] ?? 0;
    const distance = Math.abs(scale(b) - scale(a));
    const needed =
      orientation === 'bottom'
        ? (textWidth(format(a), TICK_FONT) + textWidth(format(b), TICK_FONT)) / 2 + TICK_GAP
        : ROW_HEIGHT;
    if (distance < needed) return false;
  }
  return true;
}

/**
 * Tick values that fit the length of the axis. Generated ticks ask the scale
 * for fewer values until the labels stop touching; explicit values keep
 * every k-th one, always including the first.
 */
export function fittedTicks(
  scale: Scale,
  orientation: 'bottom' | 'left',
  format: (value: number) => string,
  requested: number,
  tickValues?: readonly number[],
): number[] {
  if (tickValues) {
    for (let step = 1; step <= tickValues.length; step += 1) {
      const kept = tickValues.filter((_, index) => index % step === 0);
      if (kept.length <= 2 || fits(kept, scale, format, orientation)) return kept;
    }
    return tickValues.slice(0, 1);
  }
  if (!scale.ticks) return scale.domain();
  let values = scale.ticks(requested);
  for (
    let count = requested - 1;
    count >= 2 && !fits(values, scale, format, orientation);
    count -= 1
  ) {
    values = scale.ticks(count);
  }
  return values;
}
