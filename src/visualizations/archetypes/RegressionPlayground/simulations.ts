import { Random } from '../../../lib/random/index.ts';
import { designMatrix, ols, partialF } from '../../../lib/regression/linear.ts';

/** Range of the two predictors of the plane view. */
export const PLANE_RANGE = 10;
/** Intercept of the true plane in the plane view. */
export const PLANE_INTERCEPT = 5;
/** Largest number of noise predictors added in the adjusted R squared view. */
export const MAX_JUNK = 15;

export interface TwoPredictorRow {
  x1: number;
  x2: number;
  y: number;
}

/**
 * Observations with two predictors in [0, 10]: the second is the mix
 * rho u + (1 - rho) w of the first and an independent uniform, so it stays
 * in the same range and leans more on the first as rho grows. The response
 * lies on the true plane plus normal noise.
 */
export function twoPredictorData(seed: number, n: number, b1: number, b2: number, sigma: number, rho: number): TwoPredictorRow[] {
  const random = new Random(seed);
  return Array.from({ length: n }, () => {
    const u = random.uniform(0, PLANE_RANGE);
    const w = random.uniform(0, PLANE_RANGE);
    const x2 = rho * u + (1 - rho) * w;
    return { x1: u, x2, y: PLANE_INTERCEPT + b1 * u + b2 * x2 + random.normal(0, sigma) };
  });
}

/** Pearson correlation of two samples, 0 when either is constant. */
export function sampleCorrelation(a: readonly number[], b: readonly number[]): number {
  const n = a.length;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  a.forEach((v, i) => {
    sab += (v - ma) * ((b[i] ?? 0) - mb);
    saa += (v - ma) ** 2;
    sbb += ((b[i] ?? 0) - mb) ** 2;
  });
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}

export interface Estimates {
  ols: number;
  ends: number;
}

/** Equally spaced x values 0, 1, ..., n - 1, the fixed design of the simulation. */
export function designX(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

/**
 * Two linear unbiased estimators of the slope from the same sample: least
 * squares, sum (x_i - xbar) y_i / Sxx, and the slope through the two end
 * points, (y_n - y_1) / (x_n - x_1).
 */
export function slopeEstimates(xs: readonly number[], ys: readonly number[]): Estimates {
  const n = xs.length;
  const mx = xs.reduce((s, x) => s + x, 0) / n;
  const sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  const ols = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] ?? 0), 0) / sxx;
  const ends = ((ys[n - 1] ?? 0) - (ys[0] ?? 0)) / ((xs[n - 1] ?? 0) - (xs[0] ?? 0));
  return { ols, ends };
}

/** Standard deviations of the two estimators: sigma / sqrt(Sxx) and sigma sqrt(2) / (x_n - x_1). */
export function theoreticalSd(xs: readonly number[], sigma: number): Estimates {
  const n = xs.length;
  const mx = xs.reduce((s, x) => s + x, 0) / n;
  const sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  return { ols: sigma / Math.sqrt(sxx), ends: (sigma * Math.SQRT2) / ((xs[n - 1] ?? 1) - (xs[0] ?? 0)) };
}

export type FTestKind = 'global' | 'parcial';

export interface FDraw {
  f: number;
  df1: number;
  df2: number;
  pValue: number;
}

/**
 * One sample of the three predictor model y = 2 + b1 x1 + b2 x2 + b3 x3 + e
 * and its F statistic: the global test compares it with the intercept only
 * model; the partial test asks whether x2 and x3 add anything to x1.
 */
export function drawFTest(random: Random, n: number, effects: readonly [number, number, number], sigma: number, kind: FTestKind): FDraw {
  const columns = [0, 1, 2].map(() => Array.from({ length: n }, () => random.normal(0, 1)));
  const y = Array.from({ length: n }, (_, i) => 2 + effects.reduce((s, b, j) => s + b * (columns[j]?.[i] ?? 0), 0) + random.normal(0, sigma));
  const full = ols(designMatrix(columns), y);
  if (!full) return { f: NaN, df1: 3, df2: n - 4, pValue: NaN };
  if (kind === 'global') return { f: full.fStatistic ?? NaN, df1: 3, df2: full.df, pValue: full.fPValue ?? NaN };
  const reduced = ols(designMatrix([columns[0] ?? []]), y);
  if (!reduced) return { f: NaN, df1: 2, df2: full.df, pValue: NaN };
  const test = partialF(full, reduced);
  return { f: test.f, df1: test.df1, df2: test.df2, pValue: test.pValue };
}

export interface JunkPath {
  /** Number of predictors in the model, from 1 (only the real one) to 1 + MAX_JUNK. */
  k: number[];
  r2: number[];
  adjusted: number[];
}

/**
 * Fits the response first on the one real predictor and then adding, one
 * at a time, predictors of pure noise unrelated to it. R squared can only
 * go up; adjusted R squared charges each added coefficient and usually
 * goes down once the added columns carry nothing.
 */
export function junkPath(seed: number, n: number, effect: number, junk: number): JunkPath {
  const random = new Random(seed);
  const x = Array.from({ length: n }, () => random.normal(0, 1));
  const y = x.map((value) => effect * value + random.normal(0, 1));
  const noise = Array.from({ length: junk }, () => Array.from({ length: n }, () => random.normal(0, 1)));
  const path: JunkPath = { k: [], r2: [], adjusted: [] };
  for (let extra = 0; extra <= junk; extra += 1) {
    const fit = ols(designMatrix([x, ...noise.slice(0, extra)]), y);
    if (!fit) break;
    path.k.push(1 + extra);
    path.r2.push(fit.r2);
    path.adjusted.push(fit.adjustedR2);
  }
  return path;
}


/** Range of the numeric predictor in the group views. */
export const GROUP_X_RANGE: [number, number] = [0, 10];
const PER_GROUP = 15;
const BASE_INTERCEPT = 20;

export interface GroupPoint {
  x: number;
  y: number;
  group: number;
}

/**
 * Observations of a numeric predictor in two groups. Group B shifts the
 * intercept by `shift`; with `interaction` its slope also changes by that
 * amount, so the two true lines are no longer parallel.
 */
export function groupData(seed: number, slope: number, shift: number, interaction: number, sigma: number): GroupPoint[] {
  const random = new Random(seed);
  return Array.from({ length: 2 * PER_GROUP }, (_, i) => {
    const group = i % 2;
    const x = random.uniform(...GROUP_X_RANGE);
    const y = BASE_INTERCEPT + shift * group + (slope + interaction * group) * x + random.normal(0, sigma);
    return { x, y, group };
  });
}


/** Smooth curve with a bump, a typical nonlinear response such as yield against temperature. */
export function curvedTruth(x: number): number {
  return 10 + 6 * Math.sin(x / 1.6) + 0.3 * x;
}


/** Legendre polynomials P_0, ..., P_degree at u in [-1, 1], by the three-term recurrence. */
export function legendreBasis(u: number, degree: number): number[] {
  const values = [1, u];
  for (let k = 1; k < degree; k += 1) {
    values.push(((2 * k + 1) * u * (values[k] ?? 0) - k * (values[k - 1] ?? 0)) / (k + 1));
  }
  return values.slice(0, degree + 1);
}

/** Shape of the error spread as a function of x in the heteroscedasticity views. */
export type SpreadShape = 'constante' | 'creciente' | 'en-u';

/** Range of the predictor in the heteroscedasticity views. */
export const SPREAD_X_RANGE: [number, number] = [0, 10];
const SPREAD_INTERCEPT = 5;
const SPREAD_SLOPE = 2;

/**
 * Standard deviation of the error at x: constant, growing linearly from the
 * left edge, or growing toward both edges. `strength` 0 always gives a
 * constant spread equal to `base`.
 */
export function spreadAt(x: number, shape: SpreadShape, strength: number, base: number): number {
  const [lo, hi] = SPREAD_X_RANGE;
  const u = (x - lo) / (hi - lo);
  if (shape === 'creciente') return base * (1 + 4 * strength * u);
  if (shape === 'en-u') return base * (1 + 8 * strength * (u - 0.5) ** 2);
  return base;
}

/** Observations y = 5 + 2 x + e with the error spread given by spreadAt. */
export function spreadData(random: Random, n: number, shape: SpreadShape, strength: number, base: number): { x: number; y: number }[] {
  return Array.from({ length: n }, () => {
    const x = random.uniform(...SPREAD_X_RANGE);
    return { x, y: SPREAD_INTERCEPT + SPREAD_SLOPE * x + random.normal(0, spreadAt(x, shape, strength, base)) };
  });
}

/** True slope of the heteroscedasticity data, the target of the coverage view. */
export const SPREAD_TRUE_SLOPE = SPREAD_SLOPE;

/** Error distributions with mean 0 and variance 1 for the normality views. */
export type ErrorKind = 'normal' | 'colas-pesadas' | 'asimetrica' | 'uniforme';

/** Draws one error of the given kind, scaled to variance 1 so the kinds differ only in shape. */
export function drawError(random: Random, kind: ErrorKind): number {
  if (kind === 'colas-pesadas') return random.studentT(3) / Math.sqrt(3);
  if (kind === 'asimetrica') return random.exponential(1) - 1;
  if (kind === 'uniforme') return random.uniform(-Math.sqrt(3), Math.sqrt(3));
  return random.normal(0, 1);
}

/**
 * Errors of a first order autoregressive process e_t = rho e_(t-1) + u_t
 * with stationary variance sigma^2, started from the stationary distribution.
 */
export function ar1Errors(random: Random, n: number, rho: number, sigma: number): number[] {
  const innovation = sigma * Math.sqrt(1 - rho * rho);
  const errors = [random.normal(0, sigma)];
  for (let t = 1; t < n; t += 1) errors.push(rho * (errors[t - 1] ?? 0) + random.normal(0, innovation));
  return errors;
}

/** Problem planted in the data of the diagnostic panels. */
export type DiagnosticProblem = 'ninguno' | 'curvatura' | 'heterocedasticidad' | 'colas-pesadas' | 'atipico';

const DIAGNOSTIC_X: [number, number] = [0, 10];
const DIAGNOSTIC_SD = 1.5;
/** Position and vertical offset of the planted outlier, far to the right of the other predictor values. */
const OUTLIER_X = 18;
const OUTLIER_SHIFT = -14;

/** Observations y = 10 + 2 x + error with one of the problems the four residual plots reveal. */
export function diagnosticData(random: Random, n: number, problem: DiagnosticProblem): { x: number; y: number }[] {
  return Array.from({ length: n }, (_, i) => {
    if (problem === 'atipico' && i === n - 1) return { x: OUTLIER_X, y: 10 + 2 * OUTLIER_X + OUTLIER_SHIFT };
    const x = random.uniform(...DIAGNOSTIC_X);
    const mean = 10 + 2 * x + (problem === 'curvatura' ? 0.35 * (x - 5) ** 2 : 0);
    const sd = problem === 'heterocedasticidad' ? DIAGNOSTIC_SD * (0.3 + 0.35 * x) : DIAGNOSTIC_SD;
    const error = problem === 'colas-pesadas' ? drawError(random, 'colas-pesadas') : random.normal(0, 1);
    return { x, y: mean + sd * error };
  });
}

/** Range of the predictor of the ordinary observations in the influence views. */
export const INFLUENCE_X: [number, number] = [0, 10];
const INFLUENCE_INTERCEPT = 5;
const INFLUENCE_SLOPE = 2;
const INFLUENCE_SD = 2;

/** True line of the influence views, the one the movable observation can follow or leave. */
function influenceTruth(x: number): number {
  return INFLUENCE_INTERCEPT + INFLUENCE_SLOPE * x;
}

/** Ordinary observations y = 5 + 2 x + e at equally spaced x values, without the movable one. */
export function influenceBase(random: Random, n: number): { x: number; y: number }[] {
  const [lo, hi] = INFLUENCE_X;
  return Array.from({ length: n }, (_, i) => {
    const x = lo + ((hi - lo) * (i + 0.5)) / n;
    return { x, y: influenceTruth(x) + random.normal(0, INFLUENCE_SD) };
  });
}

/**
 * Positions of the movable observation in the four stages of the influence
 * views, as a predictor value and a vertical offset from the line fitted to
 * the ordinary observations: typical, far in x but on that line, in the
 * middle but far from it, and far in both senses.
 */
export const INFLUENCE_STAGES: readonly { x: number; offset: number; label: string }[] = [
  { x: 5, offset: 2, label: 'típica: en el centro y cerca de la recta' },
  { x: 20, offset: 0, label: 'lejos en x pero sobre la recta' },
  { x: 5, offset: 12, label: 'en el centro pero lejos de la recta' },
  { x: 20, offset: -20, label: 'lejos en x y lejos de la recta' },
];

/** True coefficients of the six candidate predictors of the selection views: three real, three noise. */
export const SELECTION_BETAS: readonly number[] = [1.2, 0.8, 0.4, 0, 0, 0];
export const SELECTION_P = SELECTION_BETAS.length;
/** Bit mask of the true model, the predictors with nonzero coefficients. */
export const SELECTION_TRUE_MASK = SELECTION_BETAS.reduce<number>((mask, beta, j) => (beta !== 0 ? mask | (1 << j) : mask), 0);

/**
 * Data for the subset selection views: six standard normal predictors, the
 * fourth (pure noise) correlated rho with the first, and y with the true
 * coefficients scaled by `effect` plus standard normal error.
 */
export function selectionSample(random: Random, n: number, effect: number, rho: number): { columns: number[][]; y: number[] } {
  const columns = Array.from({ length: SELECTION_P }, () => Array.from({ length: n }, () => random.normal(0, 1)));
  const first = columns[0] ?? [];
  columns[3] = (columns[3] ?? []).map((z, i) => rho * (first[i] ?? 0) + Math.sqrt(1 - rho * rho) * z);
  const y = Array.from({ length: n }, (_, i) =>
    SELECTION_BETAS.reduce<number>((s, beta, j) => s + effect * beta * (columns[j]?.[i] ?? 0), 0) + random.normal(0, 1),
  );
  return { columns, y };
}
