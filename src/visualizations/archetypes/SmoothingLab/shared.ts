import { normal } from '../../../lib/distributions/index.ts';
import type { Random } from '../../../lib/random/index.ts';
import type { Kernel } from '../../../lib/stats/index.ts';
import type { DENSITY_SHAPES } from './schema.ts';

export type DensityShape = (typeof DENSITY_SHAPES)[number];

export const KERNEL_OPTIONS: { value: Kernel; label: string }[] = [
  { value: 'gaussian', label: 'Gaussiano' },
  { value: 'epanechnikov', label: 'Epanechnikov' },
  { value: 'uniform', label: 'Uniforme (rectangular)' },
  { value: 'triangular', label: 'Triangular' },
];

export const KERNEL_NAMES: Record<Kernel, string> = {
  gaussian: 'gaussiano',
  epanechnikov: 'Epanechnikov',
  uniform: 'uniforme',
  triangular: 'triangular',
};

export const SHAPE_OPTIONS: { value: DensityShape; label: string }[] = [
  { value: 'bimodal', label: 'Bimodal: llamadas cortas y largas' },
  { value: 'normal', label: 'Normal' },
  { value: 'sesgada', label: 'Sesgada a la derecha (gamma)' },
];

const SHORT = normal(4, 1);
const LONG = normal(9, 1.5);
const BELL = normal(6, 2);
const LONG_SHARE = 0.3;
const GAMMA_SHAPE = 2;
const GAMMA_RATE = 0.5;

/** Duration of calls to a help desk, in minutes, under three population shapes. */
export function trueDensity(shape: DensityShape): (x: number) => number {
  switch (shape) {
    case 'bimodal':
      return (x) => (1 - LONG_SHARE) * SHORT.pdf(x) + LONG_SHARE * LONG.pdf(x);
    case 'normal':
      return (x) => BELL.pdf(x);
    case 'sesgada':
      // Gamma(2, rate 1/2): x e^{-x/2} / 4 for x > 0.
      return (x) => (x > 0 ? x * Math.exp(-GAMMA_RATE * x) * GAMMA_RATE ** GAMMA_SHAPE : 0);
  }
}

export function drawDuration(g: Random, shape: DensityShape): number {
  switch (shape) {
    case 'bimodal':
      return g.uniform() < LONG_SHARE ? g.normal(9, 1.5) : g.normal(4, 1);
    case 'normal':
      return g.normal(6, 2);
    case 'sesgada':
      return g.gamma(GAMMA_SHAPE, GAMMA_RATE);
  }
}

export const DURATION_RANGE: [number, number] = [-1, 16];

/** Temperature (degrees C) and daily electricity use (kWh) of a home: U-shaped mean. */
export function consumptionMean(t: number): number {
  return 12 + 0.035 * (t - 18) ** 2;
}

export const TEMPERATURE_RANGE: [number, number] = [0, 36];
export const NOISE_KWH = 1.6;

export function drawConsumption(g: Random, n: number): { x: number[]; y: number[] } {
  const x = Array.from(
    { length: n },
    () => Math.round(g.uniform(...TEMPERATURE_RANGE) * 10) / 10,
  ).sort((a, b) => a - b);
  const y = x.map((t) => Math.round((consumptionMean(t) + g.normal(0, NOISE_KWH)) * 10) / 10);
  return { x, y };
}
