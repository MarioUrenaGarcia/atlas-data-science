import { formatNumber } from '../../../../lib/format/number.ts';

/** Value under the pointer: three significant decimals for small numbers, two otherwise. */
export function formatAxisValue(value: number): string {
  return formatNumber(value, Math.abs(value) < 10 ? 3 : 2);
}
