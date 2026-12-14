import { beta as betaDistribution, binomial } from '../distributions/index.ts';

export type LossKind = 'cuadratica' | 'absoluta' | 'cero-uno';

/** Tolerance of the 0-1 loss for a continuous parameter: an error larger than this costs 1. */
export const ZERO_ONE_TOLERANCE = 0.05;

export function loss(kind: LossKind, theta: number, d: number): number {
  const e = d - theta;
  switch (kind) {
    case 'cuadratica':
      return e * e;
    case 'absoluta':
      return Math.abs(e);
    case 'cero-uno':
      return Math.abs(e) > ZERO_ONE_TOLERANCE ? 1 : 0;
  }
}

/** An estimator of a binomial proportion, given by its value for each count x = 0..n. */
export type Rule = (x: number, n: number) => number;

export const mle: Rule = (x, n) => x / n;
/** Bayes estimator under squared loss with a Beta(a, b) prior: the posterior mean. */
export function betaBayes(a: number, b: number): Rule {
  return (x, n) => (x + a) / (n + a + b);
}
/** The minimax estimator of a binomial proportion under squared loss: Beta(sqrt(n)/2, sqrt(n)/2). */
export const minimaxRule: Rule = (x, n) => (x + Math.sqrt(n) / 2) / (n + Math.sqrt(n));
export function constantRule(c: number): Rule {
  return () => c;
}

/** Frequentist risk R(theta, delta) = E_theta[L(theta, delta(X))] with X ~ Bin(n, theta). */
export function risk(rule: Rule, n: number, theta: number, kind: LossKind = 'cuadratica'): number {
  const law = binomial(n, theta);
  let total = 0;
  for (let x = 0; x <= n; x += 1) total += law.pmf(x) * loss(kind, theta, rule(x, n));
  return total;
}

/** Closed-form squared-error risk of the Beta(a, b) posterior mean. */
export function betaBayesRisk(a: number, b: number, n: number, theta: number): number {
  return (n * theta * (1 - theta) + (a - (a + b) * theta) ** 2) / (n + a + b) ** 2;
}

/** Maximum of a risk function over a grid of theta in [0, 1]. */
export function maxRisk(
  rule: Rule,
  n: number,
  kind: LossKind = 'cuadratica',
  points = 201,
): number {
  let best = 0;
  for (let i = 0; i < points; i += 1) best = Math.max(best, risk(rule, n, i / (points - 1), kind));
  return best;
}

/** Bayes risk r(pi, delta) = integral of R(theta, delta) pi(theta) d theta for a Beta(a, b) prior. */
export function bayesRisk(
  rule: Rule,
  n: number,
  a: number,
  b: number,
  kind: LossKind = 'cuadratica',
  points = 400,
): number {
  const prior = betaDistribution(a, b);
  let total = 0;
  for (let i = 0; i < points; i += 1) {
    const theta = (i + 0.5) / points;
    total += risk(rule, n, theta, kind) * prior.pdf(theta);
  }
  return total / points;
}

/** Expected posterior loss of action d when theta has density `density` on [0, 1]. */
export function expectedLoss(
  density: (theta: number) => number,
  kind: LossKind,
  d: number,
  points = 800,
): number {
  let total = 0;
  let mass = 0;
  for (let i = 0; i < points; i += 1) {
    const theta = (i + 0.5) / points;
    const w = density(theta);
    total += w * loss(kind, theta, d);
    mass += w;
  }
  return mass > 0 ? total / mass : NaN;
}

export interface RiskPoint {
  /** Risk under the first state of nature. */
  r0: number;
  /** Risk under the second state of nature. */
  r1: number;
  label: string;
}

/**
 * Risk points of the threshold rules "declare the lot bad when X >= c",
 * c = 0..n+1, for X ~ Bin(n, p0) (good lot) or Bin(n, p1) (bad lot) under 0-1
 * loss: r0 is the probability of rejecting a good lot and r1 of accepting a bad one.
 */
export function thresholdRiskPoints(n: number, p0: number, p1: number): RiskPoint[] {
  const good = binomial(n, p0);
  const bad = binomial(n, p1);
  return Array.from({ length: n + 2 }, (_, c) => ({
    r0: c === 0 ? 1 : 1 - good.cdf(c - 1),
    r1: c === 0 ? 0 : bad.cdf(c - 1),
    label: `X ≥ ${c}`,
  }));
}

/** Lower-left convex hull of risk points (the admissible boundary of the risk set). */
export function lowerHull(points: readonly RiskPoint[]): RiskPoint[] {
  const sorted = [...points].sort((u, v) => u.r0 - v.r0 || u.r1 - v.r1);
  const hull: RiskPoint[] = [];
  for (const p of sorted) {
    while (hull.length >= 2) {
      const a = hull[hull.length - 2] as RiskPoint;
      const b = hull[hull.length - 1] as RiskPoint;
      const cross = (b.r0 - a.r0) * (p.r1 - a.r1) - (b.r1 - a.r1) * (p.r0 - a.r0);
      if (cross <= 0) hull.pop();
      else break;
    }
    hull.push(p);
  }
  // Keep only the decreasing part: points to the right of the minimum r1 are dominated.
  const minIndex = hull.reduce((m, p, i) => (p.r1 < (hull[m] as RiskPoint).r1 ? i : m), 0);
  return hull.slice(0, minIndex + 1);
}

export interface MinimaxResult {
  /** Common risk at the minimax point. */
  value: number;
  /** Segment of the hull containing it and the weight of its first endpoint. */
  from: RiskPoint;
  to: RiskPoint;
  weight: number;
}

/** Minimax rule on the lower hull: the point where r0 = r1, mixing two neighbouring rules. */
export function minimaxOnHull(hull: readonly RiskPoint[]): MinimaxResult {
  for (let i = 0; i + 1 < hull.length; i += 1) {
    const a = hull[i] as RiskPoint;
    const b = hull[i + 1] as RiskPoint;
    const da = a.r0 - a.r1;
    const db = b.r0 - b.r1;
    if ((da <= 0 && db >= 0) || (da >= 0 && db <= 0)) {
      const weight = da === db ? 1 : db / (db - da);
      const r0 = weight * a.r0 + (1 - weight) * b.r0;
      return { value: r0, from: a, to: b, weight };
    }
  }
  const last = hull[hull.length - 1] as RiskPoint;
  return { value: Math.max(last.r0, last.r1), from: last, to: last, weight: 1 };
}

/** Bayes rule among the points for prior probability `pi0` of the first state. */
export function bayesPoint(
  points: readonly RiskPoint[],
  pi0: number,
): { point: RiskPoint; value: number } {
  let best = points[0] as RiskPoint;
  let value = Infinity;
  for (const p of points) {
    const v = pi0 * p.r0 + (1 - pi0) * p.r1;
    if (v < value - 1e-12) {
      value = v;
      best = p;
    }
  }
  return { point: best, value };
}
