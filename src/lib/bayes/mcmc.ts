/**
 * Monte Carlo and Markov chain Monte Carlo on small targets given by their
 * log density (up to a constant): plain Monte Carlo integration, importance
 * sampling, random walk Metropolis-Hastings, Gibbs sampling for a bivariate
 * normal, Hamiltonian Monte Carlo with its leapfrog trajectories, the
 * No-U-Turn sampler, slice sampling, and convergence diagnostics (split
 * R-hat, autocorrelation and effective sample size).
 */
import type { Random } from '../random/index.ts';

export type Vector = number[];
export type LogDensity = (x: readonly number[]) => number;
export type Gradient = (x: readonly number[]) => number[];

const add = (a: readonly number[], b: readonly number[], s = 1) =>
  a.map((v, i) => v + s * (b[i] ?? 0));
const dot = (a: readonly number[], b: readonly number[]) =>
  a.reduce((s, v, i) => s + v * (b[i] ?? 0), 0);

/* ------------------------------------------------------------------ */
/* Monte Carlo integration and importance sampling                     */
/* ------------------------------------------------------------------ */

/** Running Monte Carlo estimates of E[f(X)] and their standard errors. */
export function monteCarloRunning(values: readonly number[]): { mean: number[]; se: number[] } {
  const mean: number[] = [];
  const se: number[] = [];
  let m = 0;
  let s = 0;
  values.forEach((v, i) => {
    // Welford's update keeps the running variance stable.
    const n = i + 1;
    const delta = v - m;
    m += delta / n;
    s += delta * (v - m);
    mean.push(m);
    se.push(n > 1 ? Math.sqrt(s / (n - 1) / n) : Number.NaN);
  });
  return { mean, se };
}

export interface ImportanceResult {
  samples: number[];
  /** Normalized weights. */
  weights: number[];
  /** Self-normalized estimate of E[f]. */
  estimate: number;
  /** Kish effective sample size (sum w)^2 / sum w^2. */
  ess: number;
}

/**
 * Self-normalized importance sampling of E_p[f] with a one-dimensional
 * proposal q: weights p(x) / q(x) computed in log scale.
 */
export function importanceSampling(
  random: Random,
  logTarget: (x: number) => number,
  proposal: { sample: (r: Random) => number; logPdf: (x: number) => number },
  f: (x: number) => number,
  n: number,
): ImportanceResult {
  const samples = Array.from({ length: n }, () => proposal.sample(random));
  const logW = samples.map((x) => logTarget(x) - proposal.logPdf(x));
  const max = Math.max(...logW);
  const raw = logW.map((l) => Math.exp(l - max));
  const total = raw.reduce((s, w) => s + w, 0);
  const weights = raw.map((w) => w / total);
  return {
    samples,
    weights,
    estimate: samples.reduce((s, x, i) => s + (weights[i] ?? 0) * f(x), 0),
    ess: 1 / weights.reduce((s, w) => s + w * w, 0),
  };
}

/* ------------------------------------------------------------------ */
/* Metropolis-Hastings and Gibbs                                       */
/* ------------------------------------------------------------------ */

export interface ChainStep {
  /** State after the step. */
  x: Vector;
  /** Proposed point. */
  proposal: Vector;
  accepted: boolean;
  /** Acceptance probability min(1, ratio). */
  acceptance: number;
}

/**
 * Random walk Metropolis: propose x' = x + N(0, step^2 I) and accept with
 * probability min(1, p(x') / p(x)); the symmetric proposal cancels in the
 * Hastings ratio.
 */
export function metropolis(
  random: Random,
  logTarget: LogDensity,
  start: Vector,
  step: number,
  n: number,
): ChainStep[] {
  const out: ChainStep[] = [];
  let x = [...start];
  let lx = logTarget(x);
  for (let t = 0; t < n; t += 1) {
    const proposal = x.map((v) => v + step * random.normal());
    const lp = logTarget(proposal);
    const acceptance = Math.min(1, Math.exp(lp - lx));
    const accepted = random.uniform() < acceptance;
    if (accepted) {
      x = proposal;
      lx = lp;
    }
    out.push({ x: [...x], proposal, accepted, acceptance });
  }
  return out;
}

/**
 * Gibbs sampler for a standard bivariate normal with correlation rho: each
 * half step draws one coordinate from its full conditional N(rho y, 1 - rho^2).
 * Returns every half step, so the path moves in axis-parallel segments.
 */
export function gibbsBivariateNormal(
  random: Random,
  rho: number,
  start: Vector,
  sweeps: number,
): Vector[] {
  const sd = Math.sqrt(1 - rho * rho);
  const out: Vector[] = [[...start]];
  let x: number;
  let y = start[1] ?? 0;
  for (let t = 0; t < sweeps; t += 1) {
    x = rho * y + sd * random.normal();
    out.push([x, y]);
    y = rho * x + sd * random.normal();
    out.push([x, y]);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Hamiltonian Monte Carlo                                             */
/* ------------------------------------------------------------------ */

/** Leapfrog integration of Hamiltonian dynamics with unit mass; returns every position. */
export function leapfrog(
  grad: Gradient,
  x0: Vector,
  p0: Vector,
  eps: number,
  steps: number,
): { path: Vector[]; x: Vector; p: Vector } {
  let x = [...x0];
  let p = add(p0, grad(x0), eps / 2);
  const path: Vector[] = [[...x]];
  for (let i = 0; i < steps; i += 1) {
    x = add(x, p, eps);
    path.push([...x]);
    const g = grad(x);
    p = add(p, g, i === steps - 1 ? eps / 2 : eps);
  }
  return { path, x, p };
}

export interface HmcStep extends ChainStep {
  /** Leapfrog positions of the trajectory. */
  path: Vector[];
  /** Hamiltonian at the start and at the end of the trajectory. */
  energy: [number, number];
}

/**
 * Hamiltonian Monte Carlo: draw a Gaussian momentum, follow the leapfrog
 * trajectory and accept the endpoint with probability exp(H0 - H1), which
 * is close to 1 because leapfrog nearly conserves the energy.
 */
export function hmc(
  random: Random,
  logTarget: LogDensity,
  grad: Gradient,
  start: Vector,
  eps: number,
  steps: number,
  n: number,
): HmcStep[] {
  const out: HmcStep[] = [];
  let x = [...start];
  for (let t = 0; t < n; t += 1) {
    const p0 = x.map(() => random.normal());
    const h0 = -logTarget(x) + dot(p0, p0) / 2;
    const { path, x: x1, p: p1 } = leapfrog(grad, x, p0, eps, steps);
    const h1 = -logTarget(x1) + dot(p1, p1) / 2;
    const acceptance = Number.isFinite(h1) ? Math.min(1, Math.exp(h0 - h1)) : 0;
    const accepted = random.uniform() < acceptance;
    if (accepted) x = x1;
    out.push({ x: [...x], proposal: x1, accepted, acceptance, path, energy: [h0, h1] });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* No-U-Turn sampler                                                   */
/* ------------------------------------------------------------------ */

const MAX_DEPTH = 8;
const DELTA_MAX = 1000;

interface Tree {
  minus: { x: Vector; p: Vector };
  plus: { x: Vector; p: Vector };
  candidate: Vector;
  n: number;
  keep: boolean;
  points: Vector[];
}

export interface NutsStep {
  x: Vector;
  /** Every position visited while doubling the trajectory. */
  points: Vector[];
  /** Number of doublings until the trajectory turned back or diverged. */
  depth: number;
}

/**
 * No-U-Turn sampler with slice variable (Hoffman and Gelman, naive version
 * with uniform choice among valid states): the trajectory doubles forward or
 * backward at random until its ends start to come closer, so the number of
 * leapfrog steps adapts to the geometry instead of being fixed.
 */
export function nuts(
  random: Random,
  logTarget: LogDensity,
  grad: Gradient,
  start: Vector,
  eps: number,
  n: number,
): NutsStep[] {
  const joint = (x: Vector, p: Vector) => logTarget(x) - dot(p, p) / 2;
  const noTurn = (minus: Vector, plus: Vector, pm: Vector, pp: Vector) => {
    const span = add(plus, minus, -1);
    return dot(span, pm) >= 0 && dot(span, pp) >= 0;
  };
  const build = (x: Vector, p: Vector, logU: number, v: number, depth: number): Tree => {
    if (depth === 0) {
      const { x: x1, p: p1 } = leapfrog(grad, x, p, v * eps, 1);
      const value = joint(x1, p1);
      const inSlice = logU <= value;
      return {
        minus: { x: x1, p: p1 },
        plus: { x: x1, p: p1 },
        candidate: x1,
        n: inSlice ? 1 : 0,
        keep: logU < value + DELTA_MAX,
        points: [x1],
      };
    }
    const first = build(x, p, logU, v, depth - 1);
    if (!first.keep) return first;
    const edge = v === -1 ? first.minus : first.plus;
    const second = build(edge.x, edge.p, logU, v, depth - 1);
    const n2 = first.n + second.n;
    const candidate =
      n2 > 0 && random.uniform() < second.n / n2 ? second.candidate : first.candidate;
    const minus = v === -1 ? second.minus : first.minus;
    const plus = v === -1 ? first.plus : second.plus;
    return {
      minus,
      plus,
      candidate,
      n: n2,
      keep: second.keep && noTurn(minus.x, plus.x, minus.p, plus.p),
      points: [...first.points, ...second.points],
    };
  };
  const out: NutsStep[] = [];
  let x = [...start];
  for (let t = 0; t < n; t += 1) {
    const p0 = x.map(() => random.normal());
    const logU = joint(x, p0) + Math.log(random.uniform());
    let minus = { x, p: p0 };
    let plus = { x, p: p0 };
    let candidate = x;
    let count = 1;
    let keep = true;
    let depth = 0;
    const points: Vector[] = [x];
    while (keep && depth < MAX_DEPTH) {
      const v = random.uniform() < 0.5 ? -1 : 1;
      const tree =
        v === -1 ? build(minus.x, minus.p, logU, v, depth) : build(plus.x, plus.p, logU, v, depth);
      if (v === -1) minus = tree.minus;
      else plus = tree.plus;
      points.push(...tree.points);
      if (tree.keep && random.uniform() < tree.n / count) candidate = tree.candidate;
      count += tree.n;
      keep = tree.keep && noTurn(minus.x, plus.x, minus.p, plus.p);
      depth += 1;
    }
    x = candidate;
    out.push({ x: [...x], points, depth });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Slice sampling                                                      */
/* ------------------------------------------------------------------ */

export interface SliceStep {
  x: number;
  /** Height of the slice: u ~ U(0, p(x)). */
  height: number;
  /** Interval found by stepping out. */
  interval: [number, number];
  /** Points rejected while shrinking the interval. */
  rejected: number[];
}

/**
 * Univariate slice sampling with stepping out and shrinkage (Neal): draw a
 * height under the density, grow an interval of width w until both ends are
 * outside the slice, then draw uniformly from it, shrinking on rejections.
 */
export function sliceSample(
  random: Random,
  logDensity: (x: number) => number,
  start: number,
  w: number,
  n: number,
): SliceStep[] {
  const out: SliceStep[] = [];
  const MAX_STEPS = 50;
  let x = start;
  for (let t = 0; t < n; t += 1) {
    const logH = logDensity(x) + Math.log(random.uniform());
    let lo = x - w * random.uniform();
    let hi = lo + w;
    for (let k = 0; k < MAX_STEPS && logDensity(lo) > logH; k += 1) lo -= w;
    for (let k = 0; k < MAX_STEPS && logDensity(hi) > logH; k += 1) hi += w;
    const interval: [number, number] = [lo, hi];
    const rejected: number[] = [];
    let next: number;
    for (;;) {
      const y = lo + (hi - lo) * random.uniform();
      if (logDensity(y) > logH) {
        next = y;
        break;
      }
      rejected.push(y);
      if (y < x) lo = y;
      else hi = y;
    }
    out.push({ x: next, height: Math.exp(logH), interval, rejected });
    x = next;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Diagnostics                                                         */
/* ------------------------------------------------------------------ */

const mean = (xs: readonly number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;
const variance = (xs: readonly number[]) => {
  const m = mean(xs);
  return xs.reduce((s, v) => s + (v - m) ** 2, 0) / (xs.length - 1);
};

/** Sample autocorrelation at lags 0 to maxLag. */
export function autocorrelation(xs: readonly number[], maxLag: number): number[] {
  const n = xs.length;
  const m = mean(xs);
  const c0 = xs.reduce((s, v) => s + (v - m) ** 2, 0) / n;
  return Array.from({ length: Math.min(maxLag, n - 1) + 1 }, (_, k) => {
    let s = 0;
    for (let i = 0; i + k < n; i += 1) s += ((xs[i] ?? 0) - m) * ((xs[i + k] ?? 0) - m);
    return c0 > 0 ? s / n / c0 : 0;
  });
}

/**
 * Effective sample size n / (1 + 2 sum rho_k), with the sum truncated by
 * Geyer's initial positive sequence: pairs of consecutive autocorrelations
 * are added while their sum stays positive.
 */
export function effectiveSampleSize(xs: readonly number[]): number {
  const n = xs.length;
  const rho = autocorrelation(xs, n - 1);
  let sum = 0;
  for (let k = 1; k + 1 < rho.length; k += 2) {
    const pair = (rho[k] ?? 0) + (rho[k + 1] ?? 0);
    if (pair <= 0) break;
    sum += pair;
  }
  return n / (1 + 2 * sum);
}

/**
 * Split R-hat: each chain is cut in half and the between-half variance is
 * compared with the within-half variance; values near 1 indicate that the
 * halves agree.
 */
export function splitRhat(chains: readonly (readonly number[])[]): number {
  const halves = chains.flatMap((c) => {
    const h = Math.floor(c.length / 2);
    return [c.slice(0, h), c.slice(c.length - h)];
  });
  const n = halves[0]?.length ?? 0;
  const means = halves.map(mean);
  const W = mean(halves.map(variance));
  const B = n * variance(means);
  const varPlus = ((n - 1) / n) * W + B / n;
  return Math.sqrt(varPlus / W);
}

/** Drops the first `burn` draws and keeps one in every `thin`. */
export function burnAndThin<T>(draws: readonly T[], burn: number, thin: number): T[] {
  return draws.slice(burn).filter((_, i) => i % thin === 0);
}
