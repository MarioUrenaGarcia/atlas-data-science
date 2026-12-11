/**
 * Deterministic and likelihood-free approximations to a posterior: the
 * Laplace approximation, mean-field variational inference with its ELBO,
 * stochastic variational inference with reparameterized gradients,
 * expectation propagation for probit observations, approximate Bayesian
 * computation by rejection, and the predictive criteria WAIC and PSIS-LOO.
 */
import { standardNormalCdf } from '../distributions/special.ts';
import { logSumExp } from '../numerics/index.ts';
import type { Random } from '../random/index.ts';

const DERIVATIVE_STEP = 1e-4;
const NEWTON_ITERATIONS = 50;

/* ------------------------------------------------------------------ */
/* Laplace approximation                                               */
/* ------------------------------------------------------------------ */

export interface Laplace {
  mode: number;
  /** Variance of the Gaussian approximation: -1 / (log p)''(mode). */
  variance: number;
  /** Laplace estimate of log of the integral of exp(logDensity). */
  logEvidence: number;
}

/**
 * One-dimensional Laplace approximation: the mode is found by Newton's
 * method with numerical derivatives, and the log density is replaced by its
 * second order Taylor expansion there, which is a Gaussian.
 */
export function laplace1d(logDensity: (x: number) => number, start: number): Laplace {
  const h = DERIVATIVE_STEP;
  const d1 = (x: number) => (logDensity(x + h) - logDensity(x - h)) / (2 * h);
  const d2 = (x: number) => (logDensity(x + h) - 2 * logDensity(x) + logDensity(x - h)) / (h * h);
  let x = start;
  for (let i = 0; i < NEWTON_ITERATIONS; i += 1) {
    const step = d1(x) / d2(x);
    x -= step;
    if (Math.abs(step) < 1e-10) break;
  }
  const variance = -1 / d2(x);
  return { mode: x, variance, logEvidence: logDensity(x) + 0.5 * Math.log(2 * Math.PI * variance) };
}

/* ------------------------------------------------------------------ */
/* Mean-field variational inference on a bivariate normal              */
/* ------------------------------------------------------------------ */

export interface MeanFieldStep {
  /** Means of the two factors q1 and q2. */
  m: [number, number];
  /** Variances of the factors: 1 / Lambda_ii, fixed by the target precision. */
  v: [number, number];
  elbo: number;
}

/**
 * Coordinate ascent for a factorized Gaussian q1(x1) q2(x2) approximating a
 * bivariate normal with mean mu and covariance [[s1^2, r s1 s2], [r s1 s2,
 * s2^2]]. Each update sets one factor mean given the other; the variances
 * are 1 / Lambda_ii, smaller than the true marginal variances when r != 0.
 */
export function meanFieldGaussian(
  mu: [number, number],
  sd: [number, number],
  r: number,
  start: [number, number],
  sweeps: number,
): MeanFieldStep[] {
  const det = sd[0] ** 2 * sd[1] ** 2 * (1 - r * r);
  const L11 = sd[1] ** 2 / det;
  const L22 = sd[0] ** 2 / det;
  const L12 = (-r * sd[0] * sd[1]) / det;
  const v: [number, number] = [1 / L11, 1 / L22];
  const elbo = (m: [number, number]) => {
    // E_q[log p] + H[q] for Gaussian p and factorized Gaussian q.
    const d0 = m[0] - mu[0];
    const d1 = m[1] - mu[1];
    const quad = L11 * (d0 * d0 + v[0]) + L22 * (d1 * d1 + v[1]) + 2 * L12 * d0 * d1;
    const logP = -Math.log(2 * Math.PI) - 0.5 * Math.log(det) - 0.5 * quad;
    const entropy = 1 + Math.log(2 * Math.PI) + 0.5 * Math.log(v[0] * v[1]);
    return logP + entropy;
  };
  let m: [number, number] = [...start];
  const out: MeanFieldStep[] = [{ m: [...m], v, elbo: elbo(m) }];
  for (let t = 0; t < sweeps; t += 1) {
    m = [mu[0] - (L12 / L11) * (m[1] - mu[1]), m[1]];
    out.push({ m: [...m], v, elbo: elbo(m) });
    m = [m[0], mu[1] - (L12 / L22) * (m[0] - mu[0])];
    out.push({ m: [...m], v, elbo: elbo(m) });
  }
  return out;
}

/** KL(q || p) for one-dimensional Gaussians. */
export function klGaussian(mq: number, vq: number, mp: number, vp: number): number {
  return 0.5 * (Math.log(vp / vq) + (vq + (mq - mp) ** 2) / vp - 1);
}

/* ------------------------------------------------------------------ */
/* Stochastic variational inference                                    */
/* ------------------------------------------------------------------ */

export interface SviStep {
  m: number;
  /** Log standard deviation of q. */
  logS: number;
  /** Monte Carlo estimate of the ELBO with the same draws. */
  elbo: number;
}

/**
 * Gaussian variational family N(m, s^2) fitted by stochastic gradient ascent
 * on the ELBO: each step draws z = m + s e with e ~ N(0, 1), so gradients
 * of E_q[log p(z)] pass through z (reparameterization), and adds the exact
 * gradient of the entropy log s.
 */
export function stochasticVi(
  random: Random,
  logDensity: (z: number) => number,
  gradLog: (z: number) => number,
  start: { m: number; logS: number },
  rate: number,
  draws: number,
  iterations: number,
): SviStep[] {
  let { m, logS } = start;
  const out: SviStep[] = [];
  for (let t = 0; t < iterations; t += 1) {
    const s = Math.exp(logS);
    let gm = 0;
    let gs = 0;
    let elbo = 0;
    for (let k = 0; k < draws; k += 1) {
      const e = random.normal();
      const z = m + s * e;
      const g = gradLog(z);
      gm += g;
      gs += g * e * s;
      elbo += logDensity(z);
    }
    elbo = elbo / draws + logS + 0.5 * (1 + Math.log(2 * Math.PI));
    out.push({ m, logS, elbo });
    m += (rate * gm) / draws;
    logS += rate * (gs / draws + 1);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Expectation propagation for a probit model                          */
/* ------------------------------------------------------------------ */

export interface EpState {
  /** Gaussian approximation of the posterior. */
  mean: number;
  variance: number;
  /** Site natural parameters (precision and precision times mean). */
  sites: { tau: number; nu: number }[];
}

const normalPdf = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);

/**
 * Expectation propagation for theta with prior N(0, v0) and observations
 * P(y_i = 1 | theta) = Phi(x_i theta), y_i in {-1, 1}. Each pass removes one
 * site (cavity), matches the mean and variance of cavity times the exact
 * probit factor, which are available in closed form, and stores the new
 * Gaussian site. Returns the state after every site update.
 */
export function expectationPropagationProbit(
  xs: readonly number[],
  ys: readonly number[],
  v0: number,
  passes: number,
): EpState[] {
  const n = xs.length;
  const sites = xs.map(() => ({ tau: 0, nu: 0 }));
  const posterior = () => {
    const tau = 1 / v0 + sites.reduce((s, q) => s + q.tau, 0);
    const nu = sites.reduce((s, q) => s + q.nu, 0);
    return { mean: nu / tau, variance: 1 / tau };
  };
  const out: EpState[] = [{ ...posterior(), sites: sites.map((s) => ({ ...s })) }];
  for (let pass = 0; pass < passes; pass += 1) {
    for (let i = 0; i < n; i += 1) {
      const site = sites[i] as { tau: number; nu: number };
      const post = posterior();
      const cavTau = 1 / post.variance - site.tau;
      const cavNu = post.mean / post.variance - site.nu;
      const cm = cavNu / cavTau;
      const cv = 1 / cavTau;
      const a = (ys[i] ?? 1) * (xs[i] ?? 0);
      // Moments of N(theta; cm, cv) Phi(a theta), normalized.
      const denom = Math.sqrt(1 + a * a * cv);
      const z = (a * cm) / denom;
      const ratio = normalPdf(z) / Math.max(standardNormalCdf(z), 1e-300);
      const newMean = cm + (cv * a * ratio) / denom;
      const newVar = cv - ((cv * cv * a * a) / (denom * denom)) * ratio * (z + ratio);
      site.tau = 1 / newVar - cavTau;
      site.nu = newMean / newVar - cavNu;
      out.push({ ...posterior(), sites: sites.map((s) => ({ ...s })) });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Approximate Bayesian computation                                    */
/* ------------------------------------------------------------------ */

export interface AbcDraw {
  theta: number;
  /** Summary statistic of the simulated data. */
  summary: number;
  distance: number;
  accepted: boolean;
}

/**
 * Rejection ABC: draw theta from the prior, simulate data, and keep theta
 * when the simulated summary is within `tolerance` of the observed one. No
 * likelihood is ever evaluated.
 */
export function abcRejection(
  random: Random,
  prior: (r: Random) => number,
  simulateSummary: (r: Random, theta: number) => number,
  observed: number,
  tolerance: number,
  n: number,
): AbcDraw[] {
  return Array.from({ length: n }, () => {
    const theta = prior(random);
    const summary = simulateSummary(random, theta);
    const distance = Math.abs(summary - observed);
    return { theta, summary, distance, accepted: distance <= tolerance };
  });
}

/* ------------------------------------------------------------------ */
/* WAIC and PSIS-LOO                                                   */
/* ------------------------------------------------------------------ */

/** Pointwise log predictive density from a matrix logLik[s][i] of S draws by n observations. */
function columns(logLik: readonly (readonly number[])[]): number[][] {
  const n = logLik[0]?.length ?? 0;
  return Array.from({ length: n }, (_, i) => logLik.map((row) => row[i] ?? 0));
}

export interface Waic {
  /** Log pointwise predictive density, sum over i of log mean_s p(y_i | theta_s). */
  lppd: number;
  /** Effective number of parameters: sum of posterior variances of log p(y_i | theta). */
  pWaic: number;
  /** -2 (lppd - pWaic). */
  waic: number;
}

export function waic(logLik: readonly (readonly number[])[]): Waic {
  const cols = columns(logLik);
  const S = logLik.length;
  let lppd = 0;
  let p = 0;
  for (const c of cols) {
    lppd += logSumExp(c) - Math.log(S);
    const m = c.reduce((s, v) => s + v, 0) / S;
    p += c.reduce((s, v) => s + (v - m) ** 2, 0) / (S - 1);
  }
  return { lppd, pWaic: p, waic: -2 * (lppd - p) };
}

/**
 * Generalized Pareto fit to exceedances by the method of Zhang and Stephens,
 * with the shape estimate shrunk toward 0.5 as recommended for PSIS.
 */
export function fitGeneralizedPareto(exceedances: readonly number[]): { k: number; sigma: number } {
  const x = [...exceedances].sort((a, b) => a - b);
  const n = x.length;
  const PRIOR = 3;
  const m = 30 + Math.floor(Math.sqrt(n));
  const quartile = x[Math.floor(n / 4 + 0.5) - 1] ?? x[0] ?? 1;
  const xmax = x[n - 1] ?? 1;
  const thetas = Array.from(
    { length: m },
    (_, j) => 1 / xmax + (1 - Math.sqrt(m / (j + 1 - 0.5))) / PRIOR / quartile,
  );
  // Profile log likelihood of each candidate theta (negative values give heavy tails).
  const profile = thetas.map((theta) => {
    const a = -theta;
    const kk = x.reduce((s, v) => s + Math.log1p(a * v), 0) / n;
    return n * (Math.log(a / kk) - kk - 1);
  });
  const weights = profile.map((l) => 1 / profile.reduce((s, l2) => s + Math.exp(l2 - l), 0));
  const theta = thetas.reduce((s, t, j) => s + t * (weights[j] ?? 0), 0);
  let k = x.reduce((s, v) => s + Math.log1p(-theta * v), 0) / n;
  const sigma = -k / theta;
  // Weakly informative shrinkage of the shape toward 0.5.
  k = (k * n + 0.5 * 10) / (n + 10);
  return { k, sigma };
}

export interface PsisLoo {
  /** Sum of pointwise LOO log predictive densities. */
  elpd: number;
  /** Pareto shape estimate for each observation; above 0.7 the estimate is unreliable. */
  khat: number[];
  pointwise: number[];
}

/**
 * Pareto smoothed importance sampling LOO: the importance ratios
 * 1 / p(y_i | theta_s) are smoothed by replacing the largest ones with
 * quantiles of a fitted generalized Pareto, truncated, and used to estimate
 * p(y_i | y_-i).
 */
export function psisLoo(logLik: readonly (readonly number[])[]): PsisLoo {
  const cols = columns(logLik);
  const S = logLik.length;
  const khat: number[] = [];
  const pointwise: number[] = [];
  for (const c of cols) {
    const logR = c.map((v) => -v);
    const max = Math.max(...logR);
    const r = logR.map((v) => Math.exp(v - max));
    const order = r.map((_, s) => s).sort((a, b) => (r[a] ?? 0) - (r[b] ?? 0));
    const M = Math.min(Math.ceil(0.2 * S), Math.ceil(3 * Math.sqrt(S)));
    const cutoff = r[order[S - M - 1] ?? 0] ?? 0;
    const tail = order.slice(S - M);
    const fit = fitGeneralizedPareto(tail.map((s) => (r[s] ?? 0) - cutoff));
    khat.push(fit.k);
    const smoothed = [...r];
    tail.forEach((s, j) => {
      const p = (j + 0.5) / M;
      const q = fit.k === 0 ? -Math.log(1 - p) : ((1 - p) ** -fit.k - 1) / fit.k;
      smoothed[s] = Math.min(cutoff + fit.sigma * q, Math.max(...r));
    });
    const meanW = smoothed.reduce((s, w) => s + w, 0) / S;
    const cap = meanW * Math.sqrt(S);
    const w = smoothed.map((v) => Math.min(v, cap));
    const total = w.reduce((s, v) => s + v, 0);
    // p(y_i | y_-i) is approximated by sum w_s p(y_i | theta_s) / sum w_s.
    const lw = w.map((v) => Math.log(v / total));
    pointwise.push(logSumExp(c.map((v, s) => v + (lw[s] ?? 0))));
  }
  return { elpd: pointwise.reduce((s, v) => s + v, 0), khat, pointwise };
}
