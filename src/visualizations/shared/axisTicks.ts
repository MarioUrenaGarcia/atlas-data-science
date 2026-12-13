// About one tick label every 80 px keeps a horizontal axis readable on narrow screens.
const TICK_SPACING = 80;

/** Number of ticks for a horizontal axis: at most `max`, fewer when the axis is narrow. */
export function axisTicks(width: number, max: number): number {
  return Math.max(2, Math.min(max, Math.floor(width / TICK_SPACING)));
}

/** Keeps every k-th of a fixed list of tick values so their count suits the axis width. */
export function thinTicks(values: readonly number[], width: number): number[] {
  const step = Math.ceil(values.length / axisTicks(width, values.length));
  return values.filter((_, i) => i % step === 0);
}
