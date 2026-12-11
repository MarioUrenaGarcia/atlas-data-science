import { formatNumber } from '../../../lib/format/number.ts';
import type { Model, ModelId } from '../../../lib/inference/likelihood.ts';
import { mean, sum } from '../../../lib/stats/index.ts';

export const MODEL_NAMES: Record<ModelId, string> = {
  bernoulli: 'Bernoulli con proporción p',
  poisson: 'Poisson con tasa λ',
  'normal-media': 'normal con σ = 1 y media μ',
  exponencial: 'exponencial con tasa λ',
};

export const DEFAULT_THETA: Record<ModelId, number> = {
  bernoulli: 0.3,
  poisson: 2.5,
  'normal-media': 1.5,
  exponencial: 1.2,
};

/** Slider range for the true parameter, kept inside the plotted domain. */
export const THETA_RANGE: Record<ModelId, { min: number; max: number; step: number }> = {
  bernoulli: { min: 0.05, max: 0.95, step: 0.05 },
  poisson: { min: 0.5, max: 6, step: 0.1 },
  'normal-media': { min: -2, max: 4, step: 0.1 },
  exponencial: { min: 0.2, max: 4, step: 0.1 },
};

/** Symbol of the parameter for the slider. */
export const THETA_SYMBOL: Record<ModelId, string> = {
  bernoulli: 'p',
  poisson: 'λ',
  'normal-media': 'μ',
  exponencial: 'λ',
};

/** Grid of parameter values over the model's plotting domain. */
export function parameterGrid(model: Model, points: number): number[] {
  const [lo, hi] = model.domain;
  return Array.from({ length: points + 1 }, (_, i) => lo + ((hi - lo) * i) / points);
}

/** Maximum likelihood estimate kept inside the plotted domain. */
export function clampedMle(model: Model, data: readonly number[]): number {
  const [lo, hi] = model.domain;
  return Math.min(hi, Math.max(lo, model.mle(data)));
}

/** Log-likelihood of the current sample written with its numbers, up to an additive constant. */
export function logLikelihoodTex(model: Model, data: readonly number[]): string {
  const n = data.length;
  const s = sum(data);
  switch (model.id) {
    case 'bernoulli':
      return `\\ell(p) = ${s}\\log p + ${n - s}\\log(1 - p)`;
    case 'poisson':
      return `\\ell(\\lambda) = ${s}\\log\\lambda - ${n}\\lambda + c`;
    case 'normal-media':
      return `\\ell(\\mu) = -\\tfrac{${n}}{2}(\\mu - ${formatNumber(mean(data), 3)})^2 + c`;
    case 'exponencial':
      return `\\ell(\\lambda) = ${n}\\log\\lambda - ${formatNumber(s, 4)}\\lambda`;
  }
}

/** Closed form of the estimate with the sample's numbers. */
export function mleTex(model: Model, data: readonly number[]): string {
  const n = data.length;
  const s = sum(data);
  const value = formatNumber(model.mle(data), 3);
  if (model.id === 'exponencial')
    return `\\hat{\\lambda} = \\frac{n}{\\sum x_i} = \\frac{${n}}{${formatNumber(s, 4)}} = ${value}`;
  return `\\hat{${model.parameter}} = \\bar{x} = \\frac{${formatNumber(s, 4)}}{${n}} = ${value}`;
}

/** Sample sizes on a roughly geometric grid from 1 to nMax. */
export function growingSizes(nMax: number, steps: number): number[] {
  const out = new Set<number>();
  for (let k = 0; k < steps; k += 1) out.add(Math.max(1, Math.round(nMax ** (k / (steps - 1)))));
  return [...out].sort((a, b) => a - b);
}

/** Polyline points of a sampled curve, skipping non finite values. */
export function polyline(
  xs: readonly number[],
  ys: readonly number[],
  x: (v: number) => number,
  y: (v: number) => number,
): string {
  return xs
    .map((v, i) => [v, ys[i] ?? Number.NaN] as const)
    .filter(([, w]) => Number.isFinite(w))
    .map(([v, w]) => `${x(v)},${y(w)}`)
    .join(' ');
}

/**
 * Part of the model's domain where the relative log-likelihood stays above
 * floor, widened by pad on each side, so plots focus on plausible values.
 */
export function relevantDomain(
  model: Model,
  data: readonly number[],
  floor: number,
  pad: number,
): [number, number] {
  const [lo, hi] = model.domain;
  const grid = parameterGrid(model, 400);
  const top = model.logLikelihood(data, clampedMle(model, data));
  const kept = grid.filter((t) => model.logLikelihood(data, t) - top > floor);
  const a = kept[0] ?? lo;
  const b = kept[kept.length - 1] ?? hi;
  const margin = (b - a) * pad;
  return [Math.max(lo, a - margin), Math.min(hi, b + margin)];
}
