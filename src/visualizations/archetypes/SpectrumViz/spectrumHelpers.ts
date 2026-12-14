import { dft } from '../../../lib/timeseries/index.ts';

/** Magnitudes |X_k| of the DFT, k = 0..n-1. */
export function magnitudes(x: readonly number[]): number[] {
  const s = dft(x);
  return s.re.map((re, k) => Math.hypot(re, s.im[k] ?? 0));
}

/** Power in decibels relative to the maximum, floored at -80 dB. */
export function decibels(values: readonly number[]): number[] {
  const max = Math.max(1e-300, ...values);
  return values.map((v) => Math.max(-80, 10 * Math.log10(Math.max(1e-300, v) / max)));
}

/** Sum of sinusoids a_j cos(2 pi f_j t / n) with frequencies in cycles per record. */
export function sumOfWaves(
  n: number,
  waves: readonly { cycles: number; amplitude: number }[],
): number[] {
  return Array.from({ length: n }, (_, t) =>
    waves.reduce((acc, w) => acc + w.amplitude * Math.cos((2 * Math.PI * w.cycles * t) / n), 0),
  );
}
