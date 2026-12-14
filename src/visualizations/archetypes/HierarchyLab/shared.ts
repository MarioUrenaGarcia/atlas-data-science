import {
  completePooling,
  hierarchicalMeans,
  muGivenTau,
  partialPooling,
  tauPosteriorGrid,
  type Group,
} from '../../../lib/bayes/hierarchical.ts';
import { grid } from '../../../lib/bayes/priors.ts';
import type { HierarchyLabConfig } from './schema.ts';

export const TAU_POINTS = 241;

export interface HierarchyFit {
  groups: Group[];
  taus: number[];
  tauDensity: number[];
  posteriorMeans: number[];
  pooled: { mean: number; se: number };
  /** Posterior mean of tau. */
  tauMean: number;
}

/** Full Bayes fit with flat priors on mu and tau, on a grid of tau. */
export function fitHierarchy(
  config: HierarchyLabConfig,
  count = config.grupos.length,
): HierarchyFit {
  const groups = config.grupos.slice(0, count).map((g) => ({ y: g.y, s: g.s }));
  const taus = grid(0, config.tauMax, TAU_POINTS);
  const tauDensity = tauPosteriorGrid(groups, taus);
  const h = (taus[1] ?? 0) - (taus[0] ?? 0);
  const tauMean = taus.reduce((acc, t, i) => acc + t * (tauDensity[i] ?? 0) * h, 0);
  return {
    groups,
    taus,
    tauDensity,
    posteriorMeans: hierarchicalMeans(groups, taus),
    pooled: completePooling(groups),
    tauMean,
  };
}

/** Partial pooling estimates at a fixed tau, with mu at its conditional posterior mean. */
export function estimatesAt(
  groups: readonly Group[],
  tau: number,
): { mu: number; thetas: number[]; shrinkage: number[] } {
  const { mean: mu } = muGivenTau(groups, tau);
  const pooled = partialPooling(groups, mu, tau);
  return { mu, thetas: pooled.map((p) => p.mean), shrinkage: pooled.map((p) => p.shrinkage) };
}

/** Range of the measurement axis that holds every estimate with two standard errors. */
export function valueRange(config: HierarchyLabConfig): [number, number] {
  const lo = Math.min(...config.grupos.map((g) => g.y - 2 * g.s));
  const hi = Math.max(...config.grupos.map((g) => g.y + 2 * g.s));
  const pad = (hi - lo) * 0.05;
  return [lo - pad, hi + pad];
}

/**
 * Posterior mean and standard deviation of each theta_j integrating mu and
 * tau: given tau, mu ~ N(m, v) and theta_j has mean (1 - B) y_j + B m and
 * variance V_j + B^2 v, with B = s_j^2 / (s_j^2 + tau^2) and
 * V_j = 1 / (1 / s_j^2 + 1 / tau^2); the result is mixed over the tau grid.
 */
export function thetaSummaries(
  groups: readonly Group[],
  taus: readonly number[],
  density: readonly number[],
): { mean: number; sd: number }[] {
  const total = density.reduce((a, b) => a + b, 0);
  return groups.map((g) => {
    let m1 = 0;
    let m2 = 0;
    taus.forEach((tau, i) => {
      const w = (density[i] ?? 0) / total;
      if (w === 0) return;
      const { mean: m, variance: v } = muGivenTau(groups, tau);
      const b = tau === 0 ? 1 : g.s ** 2 / (g.s ** 2 + tau ** 2);
      const within = tau === 0 ? 0 : 1 / (1 / g.s ** 2 + 1 / tau ** 2);
      const mean = (1 - b) * g.y + b * m;
      const variance = within + b * b * v;
      m1 += w * mean;
      m2 += w * (variance + mean * mean);
    });
    return { mean: m1, sd: Math.sqrt(Math.max(0, m2 - m1 * m1)) };
  });
}

/** Log marginal likelihood of the group estimates at tau, with mu profiled out. */
export function profileLogLik(groups: readonly Group[], tau: number): number {
  const { mean } = muGivenTau(groups, tau);
  return groups.reduce((acc, g) => {
    const v = g.s ** 2 + tau ** 2;
    return acc - 0.5 * Math.log(v) - (g.y - mean) ** 2 / (2 * v);
  }, 0);
}
