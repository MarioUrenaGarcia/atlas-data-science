import type { RefObject } from 'react';
import { useResponsiveSize } from '../../core/useResponsiveSize.ts';

/** Approximate width of one character of the 11 px chart labels. */
const CHAR_WIDTH = 6.2;
const LABEL_HEIGHT = 11;
/** Preferred angle for tilted labels; steeper angles are used only when bars are too narrow for it. */
export const TILT_DEGREES = 60;

/** With more categories than this, labels may not fit side by side on narrow screens, so room is reserved for tilting. */
export const MAY_TILT_ABOVE = 4;

function textWidth(text: string): number {
  return text.length * CHAR_WIDTH;
}

/** True when the longest label is wider than the space each bar gets. */
export function needsTilt(texts: readonly string[], step: number): boolean {
  return Math.max(0, ...texts.map(textWidth)) + 6 > step;
}

/**
 * Angle that keeps the horizontal footprint of tilted labels inside the
 * space of one bar: 60 degrees when it fits, vertical otherwise.
 */
export function tiltAngle(texts: readonly string[], step: number): number {
  const longest = Math.max(0, ...texts.map(textWidth));
  const rad = (TILT_DEGREES * Math.PI) / 180;
  const footprint = longest * Math.cos(rad) + LABEL_HEIGHT * Math.sin(rad);
  return footprint + 4 <= step ? TILT_DEGREES : 90;
}

/** Bottom margin that leaves room for labels tilted at the given angle, plus the axis gap. */
export function tiltedMargin(texts: readonly string[], angle: number): number {
  const longest = Math.max(0, ...texts.map(textWidth));
  return Math.ceil(longest * Math.sin((angle * Math.PI) / 180)) + 24;
}

export interface CategoryLayout {
  tilt: boolean;
  angle: number;
  /** Bottom margin that fits the labels as they will be drawn. */
  bottom: number;
}

/**
 * Returns a ref for a wrapper around the chart and decides, from its measured width, whether category labels fit upright or
 * must be tilted, and how much bottom margin that needs. `upright` are the
 * texts drawn horizontally and `tilted` the texts drawn when tilted.
 */
export function useCategoryLayout(
  upright: readonly string[],
  tilted: readonly string[],
  horizontalMargins: number,
  uprightBottom: number,
): [RefObject<HTMLDivElement>, CategoryLayout] {
  const [ref, size] = useResponsiveSize<HTMLDivElement>();
  const step = Math.max(1, (size.width - horizontalMargins) / Math.max(1, upright.length));
  const tilt = upright.length > MAY_TILT_ABOVE && needsTilt(upright, step);
  const angle = tilt ? tiltAngle(tilted, step) : 0;
  const bottom = tilt ? Math.max(uprightBottom, tiltedMargin(tilted, angle)) : uprightBottom;
  return [ref, { tilt, angle, bottom }];
}
