import { fisherF } from '../distributions/continuous.ts';
import { invertMonotone, logGamma, standardNormalCdf } from '../distributions/special.ts';

/** Indices that sort the p-values in increasing order, ties kept in input order. */
function ascendingOrder(p: readonly number[]): number[] {
  return p.map((_, i) => i).sort((a, b) => (p[a] as number) - (p[b] as number) || a - b);
}

const clamp1 = (v: number) => Math.min(1, v);

/** Bonferroni-adjusted p-values: m p, capped at 1. */
export function bonferroni(p: readonly number[]): number[] {
  return p.map((v) => clamp1(p.length * v));
}

/** Sidak-adjusted p-values: 1 - (1 - p)^m, exact for independent tests. */
export function sidak(p: readonly number[]): number[] {
  return p.map((v) => 1 - (1 - v) ** p.length);
}

/**
 * Holm step-down adjusted p-values. The i-th smallest p is multiplied by
 * m - i + 1 and a running maximum keeps the adjusted values monotone.
 */
export function holm(p: readonly number[]): number[] {
  const m = p.length;
  const order = ascendingOrder(p);
  const adjusted = new Array<number>(m);
  let running = 0;
  order.forEach((index, rank) => {
    running = Math.max(running, clamp1((m - rank) * (p[index] as number)));
    adjusted[index] = running;
  });
  return adjusted;
}

/** Step-up adjustment shared by Hochberg and Benjamini-Hochberg: a running minimum from the largest p. */
function stepUp(p: readonly number[], factor: (rank: number, m: number) => number): number[] {
  const m = p.length;
  const order = ascendingOrder(p);
  const adjusted = new Array<number>(m);
  let running = 1;
  for (let rank = m - 1; rank >= 0; rank -= 1) {
    const index = order[rank] as number;
    running = Math.min(running, clamp1(factor(rank + 1, m) * (p[index] as number)));
    adjusted[index] = running;
  }
  return adjusted;
}

/** Hochberg step-up adjusted p-values, valid under independence or positive dependence. */
export function hochberg(p: readonly number[]): number[] {
  return stepUp(p, (rank, m) => m - rank + 1);
}

/** Benjamini-Hochberg adjusted p-values, which control the false discovery rate. */
export function benjaminiHochberg(p: readonly number[]): number[] {
  return stepUp(p, (rank, m) => m / rank);
}

/** Harmonic sum 1 + 1/2 + ... + 1/m, the Benjamini-Yekutieli penalty. */
export function harmonic(m: number): number {
  let total = 0;
  for (let k = 1; k <= m; k += 1) total += 1 / k;
  return total;
}

/** Benjamini-Yekutieli adjusted p-values, which control the FDR under any dependence. */
export function benjaminiYekutieli(p: readonly number[]): number[] {
  const c = harmonic(p.length);
  return stepUp(p, (rank, m) => (m * c) / rank);
}

/** Storey's estimate of the proportion of true null hypotheses, from the p-values above lambda. */
export function storeyPi0(p: readonly number[], lambda = 0.5): number {
  const above = p.filter((v) => v > lambda).length;
  return Math.min(1, above / (p.length * (1 - lambda)));
}

/** Storey q-values: the Benjamini-Hochberg adjustment scaled by the estimated proportion of nulls. */
export function qValues(p: readonly number[], lambda = 0.5): number[] {
  const pi0 = storeyPi0(p, lambda);
  return benjaminiHochberg(p).map((v) => pi0 * v);
}

/** Indices declared significant: adjusted p-value at most alpha. */
export function rejected(adjusted: readonly number[], alpha: number): boolean[] {
  return adjusted.map((v) => v <= alpha);
}

/** Probability of at least one false positive among m independent tests at level alpha. */
export function familywiseErrorIndependent(m: number, alpha: number): number {
  return 1 - (1 - alpha) ** m;
}

// Gauss-Legendre nodes and weights on [-1, 1], 16 points, for the numerical integrals below.
const GL_X = [
  -0.9894009349916499, -0.9445750230732326, -0.8656312023878318, -0.755404408355003,
  -0.6178762444026438, -0.4580167776572274, -0.2816035507792589, -0.0950125098376374,
  0.0950125098376374, 0.2816035507792589, 0.4580167776572274, 0.6178762444026438, 0.755404408355003,
  0.8656312023878318, 0.9445750230732326, 0.9894009349916499,
];
const GL_W = [
  0.0271524594117541, 0.0622535239386479, 0.0951585116824928, 0.1246289712555339,
  0.1495959888165767, 0.1691565193950025, 0.1826034150449236, 0.1894506104550685,
  0.1894506104550685, 0.1826034150449236, 0.1691565193950025, 0.1495959888165767,
  0.1246289712555339, 0.0951585116824928, 0.0622535239386479, 0.0271524594117541,
];

/** Integral of f on [a, b] with Gauss-Legendre on `panels` equal subintervals. */
function integrate(f: (x: number) => number, a: number, b: number, panels: number): number {
  const width = (b - a) / panels;
  let total = 0;
  for (let k = 0; k < panels; k += 1) {
    const mid = a + (k + 0.5) * width;
    for (let i = 0; i < GL_X.length; i += 1) {
      total += (GL_W[i] as number) * f(mid + ((GL_X[i] as number) * width) / 2);
    }
  }
  return (total * width) / 2;
}

const phi = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);

/**
 * Expectation over the scale factor S = s / sigma, with nu S^2 ~ chi-square(nu),
 * of g(S). For nu = Infinity, S = 1. The density of S is integrated on a
 * window of about eight standard deviations around 1.
 */
function overScale(g: (s: number) => number, nu: number): number {
  if (!Number.isFinite(nu)) return g(1);
  const logConst = Math.log(2) + (nu / 2) * Math.log(nu / 2) - logGamma(nu / 2);
  const density = (s: number) =>
    s <= 0 ? 0 : Math.exp(logConst + (nu - 1) * Math.log(s) - (nu * s * s) / 2);
  const spread = 8 / Math.sqrt(2 * nu);
  const lo = Math.max(1e-9, 1 - spread * 1.5);
  const hi = 1 + spread * 2.5;
  return integrate((s) => density(s) * g(s), lo, hi, 8);
}

/** P(range of k independent standard normals <= w). */
function normalRangeCdf(w: number, k: number): number {
  if (w <= 0) return 0;
  const inner = (z: number) =>
    phi(z) * (standardNormalCdf(z) - standardNormalCdf(z - w)) ** (k - 1);
  return Math.min(1, k * integrate(inner, -8, 8 + w, 10));
}

/** CDF of the studentized range with k means and nu degrees of freedom (Tukey's HSD). */
export function studentizedRangeCdf(q: number, k: number, nu: number): number {
  if (q <= 0) return 0;
  return Math.min(
    1,
    overScale((s) => normalRangeCdf(q * s, k), nu),
  );
}

/** Upper alpha quantile of the studentized range, the critical value of Tukey's HSD. */
export function studentizedRangeQuantile(alpha: number, k: number, nu: number): number {
  return invertMonotone((q) => studentizedRangeCdf(q, k, nu), 1 - alpha, 0.5, 12, 1e-5);
}

/**
 * P(max_i |T_i| <= c) for Dunnett's two-sided comparisons of m treatments with
 * one control, all groups of equal size, so the statistics share correlation 1/2.
 */
export function dunnettCdf(c: number, m: number, nu: number): number {
  if (c <= 0) return 0;
  const given = (s: number) =>
    integrate(
      (z) => {
        const half = c * s * Math.SQRT2;
        return phi(z) * (standardNormalCdf(z + half) - standardNormalCdf(z - half)) ** m;
      },
      -8,
      8,
      10,
    );
  return Math.min(1, overScale(given, nu));
}

/** Two-sided critical value of Dunnett's test for m treatments against a control. */
export function dunnettCritical(alpha: number, m: number, nu: number): number {
  return invertMonotone((c) => dunnettCdf(c, m, nu), 1 - alpha, 0.5, 12, 1e-5);
}

/** Scheffé's critical value sqrt((k - 1) F) for any contrast among k means. */
export function scheffeCritical(alpha: number, k: number, nu: number): number {
  return Math.sqrt((k - 1) * fisherF(k - 1, nu).quantile(1 - alpha));
}
