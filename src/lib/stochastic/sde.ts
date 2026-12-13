import type { Random } from '../random/index.ts';

/** Scalar SDE dX = a(X) dt + b(X) dW with the derivative of b, needed by Milstein. */
export interface Sde {
  drift: (x: number) => number;
  diffusion: (x: number) => number;
  diffusionDerivative: (x: number) => number;
}

export type Scheme = 'euler-maruyama' | 'milstein';

/** One Euler-Maruyama step: X + a(X) dt + b(X) dW. */
export function eulerMaruyamaStep(sde: Sde, x: number, dt: number, dW: number): number {
  return x + sde.drift(x) * dt + sde.diffusion(x) * dW;
}

/**
 * One Milstein step: Euler-Maruyama plus (1/2) b(X) b'(X) (dW^2 - dt), the
 * Itô-Taylor term that raises the strong order from 1/2 to 1.
 */
export function milsteinStep(sde: Sde, x: number, dt: number, dW: number): number {
  return (
    eulerMaruyamaStep(sde, x, dt, dW) +
    0.5 * sde.diffusion(x) * sde.diffusionDerivative(x) * (dW * dW - dt)
  );
}

/** Integrates the SDE from x0 with the given Brownian increments, all of length dt. */
export function integrate(
  sde: Sde,
  x0: number,
  increments: ArrayLike<number>,
  dt: number,
  scheme: Scheme,
): Float64Array {
  const path = new Float64Array(increments.length + 1);
  path[0] = x0;
  const step = scheme === 'milstein' ? milsteinStep : eulerMaruyamaStep;
  for (let i = 0; i < increments.length; i += 1) {
    path[i + 1] = step(sde, path[i] ?? 0, dt, increments[i] ?? 0);
  }
  return path;
}

/** Increments of N(0, dt). */
export function brownianIncrements(steps: number, dt: number, random: Random): Float64Array {
  const sd = Math.sqrt(dt);
  const result = new Float64Array(steps);
  for (let i = 0; i < steps; i += 1) result[i] = sd * random.normal();
  return result;
}

/** Sums consecutive groups of `factor` increments: the same Brownian path on a coarser grid. */
export function coarsen(increments: ArrayLike<number>, factor: number): Float64Array {
  const result = new Float64Array(Math.floor(increments.length / factor));
  for (let i = 0; i < result.length; i += 1) {
    let sum = 0;
    for (let j = 0; j < factor; j += 1) sum += increments[i * factor + j] ?? 0;
    result[i] = sum;
  }
  return result;
}

/** Geometric Brownian motion dS = mu S dt + sigma S dW. */
export function gbmSde(mu: number, sigma: number): Sde {
  return {
    drift: (x) => mu * x,
    diffusion: (x) => sigma * x,
    diffusionDerivative: () => sigma,
  };
}

/** Exact solution S_t = S_0 exp((mu - sigma^2 / 2) t + sigma W_t). */
export function gbmExact(s0: number, mu: number, sigma: number, t: number, w: number): number {
  return s0 * Math.exp((mu - (sigma * sigma) / 2) * t + sigma * w);
}

export interface ErrorPoint {
  dt: number;
  /** Mean absolute error at the final time, the strong error. */
  strong: number;
  /**
   * |mean of X_T^num - mean of X_T| over the same paths, the weak error. Using
   * the exact solutions driven by the same noise as the reference cancels most
   * of the Monte Carlo error, so the bias of the scheme becomes visible.
   */
  weak: number;
}

/**
 * Strong and weak errors at time T of a scheme for geometric Brownian motion,
 * with `paths` fine Brownian paths of 2^levels steps each. The coarser grids
 * reuse the same Brownian increments, so every error is measured against the
 * exact solution driven by the same noise.
 */
export function gbmErrorStudy(
  scheme: Scheme,
  mu: number,
  sigma: number,
  s0: number,
  horizon: number,
  levels: readonly number[],
  paths: number,
  random: Random,
): ErrorPoint[] {
  const finest = Math.max(...levels);
  const fineSteps = 2 ** finest;
  const fineDt = horizon / fineSteps;
  const sde = gbmSde(mu, sigma);
  const absolute = levels.map(() => 0);
  const sums = levels.map(() => 0);
  let exactSum = 0;
  for (let p = 0; p < paths; p += 1) {
    const increments = brownianIncrements(fineSteps, fineDt, random);
    let w = 0;
    for (const d of increments) w += d;
    const exact = gbmExact(s0, mu, sigma, horizon, w);
    exactSum += exact;
    levels.forEach((level, index) => {
      const factor = 2 ** (finest - level);
      const coarse = factor === 1 ? increments : coarsen(increments, factor);
      const dt = horizon / 2 ** level;
      let x = s0;
      const step = scheme === 'milstein' ? milsteinStep : eulerMaruyamaStep;
      for (const d of coarse) x = step(sde, x, dt, d);
      absolute[index] = (absolute[index] ?? 0) + Math.abs(x - exact);
      sums[index] = (sums[index] ?? 0) + x;
    });
  }
  const exactMean = exactSum / paths;
  return levels.map((level, index) => ({
    dt: horizon / 2 ** level,
    strong: (absolute[index] ?? 0) / paths,
    weak: Math.abs((sums[index] ?? 0) / paths - exactMean),
  }));
}

/** Mean of the Ornstein-Uhlenbeck process dX = theta (mu - X) dt + sigma dW at time t. */
export function ouMean(x0: number, theta: number, mu: number, t: number): number {
  return mu + (x0 - mu) * Math.exp(-theta * t);
}

/** Variance sigma^2 (1 - e^{-2 theta t}) / (2 theta) of the Ornstein-Uhlenbeck process. */
export function ouVariance(theta: number, sigma: number, t: number): number {
  return (sigma * sigma * (1 - Math.exp(-2 * theta * t))) / (2 * theta);
}

/** Stationary autocovariance sigma^2 e^{-theta h} / (2 theta) of Ornstein-Uhlenbeck at lag h. */
export function ouAutocovariance(theta: number, sigma: number, h: number): number {
  return ((sigma * sigma) / (2 * theta)) * Math.exp(-theta * Math.abs(h));
}

export interface CirParameters {
  /** Speed of mean reversion. */
  kappa: number;
  /** Long-run mean. */
  theta: number;
  /** Volatility. */
  sigma: number;
}

/** Feller condition 2 kappa theta >= sigma^2: when it holds the process never reaches 0. */
export function fellerHolds({ kappa, theta, sigma }: CirParameters): boolean {
  return 2 * kappa * theta >= sigma * sigma;
}

export function cirMean(x0: number, { kappa, theta }: CirParameters, t: number): number {
  return theta + (x0 - theta) * Math.exp(-kappa * t);
}

export function cirVariance(x0: number, { kappa, theta, sigma }: CirParameters, t: number): number {
  const e = Math.exp(-kappa * t);
  return (
    (x0 * sigma * sigma * e * (1 - e)) / kappa +
    (theta * sigma * sigma * (1 - e) ** 2) / (2 * kappa)
  );
}

/** Shape and rate of the stationary Gamma law of CIR: shape 2 kappa theta / sigma^2, rate 2 kappa / sigma^2. */
export function cirStationary({ kappa, theta, sigma }: CirParameters): {
  shape: number;
  rate: number;
} {
  return { shape: (2 * kappa * theta) / (sigma * sigma), rate: (2 * kappa) / (sigma * sigma) };
}

/**
 * Exact CIR transition: X_{t+dt} = c Y with Y noncentral chi-square with
 * d = 4 kappa theta / sigma^2 degrees of freedom and noncentrality x e^{-kappa dt} / c,
 * where c = sigma^2 (1 - e^{-kappa dt}) / (4 kappa). The noncentral chi-square
 * is drawn as a Poisson mixture of central ones, so no discretization error
 * appears and the value is never negative.
 */
export function cirExactStep(x: number, p: CirParameters, dt: number, random: Random): number {
  const e = Math.exp(-p.kappa * dt);
  const c = (p.sigma * p.sigma * (1 - e)) / (4 * p.kappa);
  const d = (4 * p.kappa * p.theta) / (p.sigma * p.sigma);
  const lambda = (Math.max(0, x) * e) / c;
  const n = lambda > 0 ? random.poisson(lambda / 2) : 0;
  return c * 2 * random.gamma(d / 2 + n, 1);
}

/** Euler step of CIR without any fix, which can produce negative values. */
export function cirEulerStep(x: number, p: CirParameters, dt: number, dW: number): number {
  return x + p.kappa * (p.theta - x) * dt + p.sigma * Math.sqrt(Math.max(0, x)) * dW;
}

/**
 * One explicit finite-volume step of the Fokker-Planck equation
 * dp/dt = -d(a p)/dx + (1/2) d^2(b^2 p)/dx^2 on a uniform grid of cell
 * centers. Fluxes at the cell faces conserve probability exactly and vanish
 * at both ends (reflecting walls). Stability needs dt <= dx^2 / max(b^2).
 */
export function fokkerPlanckStep(
  p: Float64Array,
  x: Float64Array,
  dt: number,
  drift: (x: number) => number,
  diffusion: (x: number) => number,
): Float64Array {
  const n = p.length;
  const dx = (x[1] ?? 1) - (x[0] ?? 0);
  const flux = new Float64Array(n + 1);
  for (let i = 1; i < n; i += 1) {
    const left = p[i - 1] ?? 0;
    const right = p[i] ?? 0;
    const face = ((x[i - 1] ?? 0) + (x[i] ?? 0)) / 2;
    const a = drift(face);
    // Upwind advection keeps the density non-negative.
    const advective = a > 0 ? a * left : a * right;
    const bl = diffusion(x[i - 1] ?? 0) ** 2;
    const br = diffusion(x[i] ?? 0) ** 2;
    const diffusive = -(br * right - bl * left) / (2 * dx);
    flux[i] = advective + diffusive;
  }
  const next = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    next[i] = Math.max(0, (p[i] ?? 0) - (dt / dx) * ((flux[i + 1] ?? 0) - (flux[i] ?? 0)));
  }
  return next;
}

/** Largest stable time step of fokkerPlanckStep on the grid. */
export function fokkerPlanckTimeStep(
  x: Float64Array,
  drift: (x: number) => number,
  diffusion: (x: number) => number,
): number {
  const dx = (x[1] ?? 1) - (x[0] ?? 0);
  let b2 = 1e-12;
  let a = 1e-12;
  for (const value of x) {
    b2 = Math.max(b2, diffusion(value) ** 2);
    a = Math.max(a, Math.abs(drift(value)));
  }
  return 0.4 * Math.min((dx * dx) / b2, dx / a);
}

/** Normal density with the given mean and standard deviation on the grid, normalized to unit mass. */
export function gaussianOnGrid(x: Float64Array, mean: number, sd: number): Float64Array {
  const dx = (x[1] ?? 1) - (x[0] ?? 0);
  const p = new Float64Array(x.length);
  let total = 0;
  for (let i = 0; i < x.length; i += 1) {
    const z = ((x[i] ?? 0) - mean) / sd;
    p[i] = Math.exp(-0.5 * z * z);
    total += (p[i] ?? 0) * dx;
  }
  for (let i = 0; i < x.length; i += 1) p[i] = (p[i] ?? 0) / total;
  return p;
}

/** Total mass of a density sampled on a uniform grid. */
export function gridMass(p: ArrayLike<number>, dx: number): number {
  let total = 0;
  for (let i = 0; i < p.length; i += 1) total += (p[i] ?? 0) * dx;
  return total;
}

/**
 * Stationary density of dX = a(X) dt + b dW with constant b on the grid:
 * proportional to exp(2 U(x) / b^2), where U' = a, normalized numerically.
 */
export function stationaryOnGrid(
  x: Float64Array,
  drift: (x: number) => number,
  b: number,
): Float64Array {
  const dx = (x[1] ?? 1) - (x[0] ?? 0);
  const log = new Float64Array(x.length);
  for (let i = 1; i < x.length; i += 1) {
    const mid = ((x[i - 1] ?? 0) + (x[i] ?? 0)) / 2;
    log[i] = (log[i - 1] ?? 0) + ((2 * drift(mid)) / (b * b)) * dx;
  }
  const top = Math.max(...log);
  const p = new Float64Array(x.length);
  let total = 0;
  for (let i = 0; i < x.length; i += 1) {
    p[i] = Math.exp((log[i] ?? 0) - top);
    total += (p[i] ?? 0) * dx;
  }
  for (let i = 0; i < x.length; i += 1) p[i] = (p[i] ?? 0) / total;
  return p;
}
