import type { Random } from '../random/index.ts';
import { holt, holtWinters, simpleExponentialSmoothing } from './smoothing.ts';

export type EtsError = 'A' | 'M';
export type EtsTrend = 'N' | 'A' | 'Ad';
export type EtsSeason = 'N' | 'A' | 'M';

export interface EtsSpec {
  error: EtsError;
  trend: EtsTrend;
  season: EtsSeason;
}

export interface EtsParameters {
  alpha: number;
  beta: number;
  gamma: number;
  phi: number;
}

export interface EtsFit {
  spec: EtsSpec;
  parameters: EtsParameters;
  /** One-step forecasts within the sample. */
  fitted: number[];
  /** Point forecasts for h = 1..horizon. */
  forecast: number[];
  /** Standard deviation of the errors: absolute for additive, relative for multiplicative. */
  sigma: number;
  logLikelihood: number;
  /** Number of estimated parameters, including initial states and sigma. */
  k: number;
  aicc: number;
}

const ALPHAS = Array.from({ length: 19 }, (_, i) => 0.05 * (i + 1));
const SMALL = [0.01, 0.05, 0.1, 0.2, 0.3];
const PHIS = [0.8, 0.85, 0.9, 0.95, 0.98];

/** Name such as ETS(A,Ad,N). */
export function etsName(spec: EtsSpec): string {
  return `ETS(${spec.error},${spec.trend},${spec.season})`;
}

/** Fitted values and forecasts of the smoothing method behind an ETS model (the same for both error types). */
export function etsPoint(
  series: readonly number[],
  spec: EtsSpec,
  m: number,
  p: EtsParameters,
  horizon: number,
): { fitted: number[]; forecast: number[] } {
  if (spec.season !== 'N') {
    const r = holtWinters(
      series,
      m,
      p.alpha,
      p.beta,
      p.gamma,
      spec.season === 'A' ? 'aditiva' : 'multiplicativa',
      horizon,
    );
    return { fitted: r.fitted, forecast: r.forecast };
  }
  if (spec.trend === 'N') {
    const r = simpleExponentialSmoothing(series, p.alpha);
    const last = r.level[r.level.length - 1] ?? series[series.length - 1] ?? 0;
    return { fitted: r.fitted, forecast: Array.from({ length: horizon }, () => last) };
  }
  const r = holt(series, p.alpha, p.beta, horizon, spec.trend === 'Ad' ? p.phi : 1);
  return { fitted: r.fitted, forecast: r.forecast };
}

/** Gaussian log-likelihood of the one-step errors; relative errors and a Jacobian term for multiplicative errors. */
export function etsLogLikelihood(
  series: readonly number[],
  fitted: readonly number[],
  error: EtsError,
): { logLikelihood: number; sigma: number } {
  const n = series.length;
  let ss = 0;
  let jacobian = 0;
  series.forEach((y, t) => {
    const f = fitted[t] ?? 0;
    if (error === 'A') ss += (y - f) ** 2;
    else {
      ss += ((y - f) / f) ** 2;
      jacobian += Math.log(Math.abs(f));
    }
  });
  const s2 = ss / n;
  return {
    logLikelihood: -(n / 2) * (Math.log(2 * Math.PI * s2) + 1) - jacobian,
    sigma: Math.sqrt(s2),
  };
}

function parameterCount(spec: EtsSpec, m: number): number {
  let k = 1 + 1 + 1; // alpha, initial level, sigma
  if (spec.trend !== 'N') k += 2; // beta, initial slope
  if (spec.trend === 'Ad') k += 1; // phi
  if (spec.season !== 'N') k += 1 + (m - 1); // gamma, initial seasonal indices
  return k;
}

/**
 * Fits an ETS model by a grid search of the smoothing parameters that
 * maximizes the Gaussian likelihood, and reports its AICc.
 */
export function fitEts(
  series: readonly number[],
  spec: EtsSpec,
  m: number,
  horizon: number,
): EtsFit {
  const betas = spec.trend === 'N' ? [0] : SMALL;
  const gammas = spec.season === 'N' ? [0] : SMALL;
  const phis = spec.trend === 'Ad' ? PHIS : [1];
  let best: {
    p: EtsParameters;
    ll: number;
    sigma: number;
    fitted: number[];
    forecast: number[];
  } | null = null;
  for (const alpha of ALPHAS)
    for (const beta of betas)
      for (const gamma of gammas)
        for (const phi of phis) {
          const p = { alpha, beta, gamma, phi };
          const point = etsPoint(series, spec, m, p, horizon);
          const { logLikelihood, sigma } = etsLogLikelihood(series, point.fitted, spec.error);
          if (Number.isFinite(logLikelihood) && (!best || logLikelihood > best.ll))
            best = { p, ll: logLikelihood, sigma, fitted: point.fitted, forecast: point.forecast };
        }
  const n = series.length;
  const k = parameterCount(spec, m);
  const ll = best?.ll ?? Number.NaN;
  const aic = -2 * ll + 2 * k;
  return {
    spec,
    parameters: best?.p ?? { alpha: 0.5, beta: 0, gamma: 0, phi: 1 },
    fitted: best?.fitted ?? [],
    forecast: best?.forecast ?? [],
    sigma: best?.sigma ?? Number.NaN,
    logLikelihood: ll,
    k,
    aicc: aic + (2 * k * (k + 1)) / Math.max(1, n - k - 1),
  };
}

/**
 * Forecast paths simulated from the fitted model: each future value is the
 * one-step forecast of the series extended so far, plus an additive or a
 * relative Gaussian error, and the states are updated with it.
 */
export function simulateEtsPaths(
  series: readonly number[],
  fit: EtsFit,
  m: number,
  horizon: number,
  paths: number,
  random: Random,
): number[][] {
  return Array.from({ length: paths }, () => {
    const extended = [...series];
    const path: number[] = [];
    for (let h = 0; h < horizon; h += 1) {
      const next = etsPoint(extended, fit.spec, m, fit.parameters, 1).forecast[0] ?? 0;
      const e = random.normal(0, fit.sigma);
      const y = fit.spec.error === 'A' ? next + e : next * (1 + e);
      extended.push(y);
      path.push(y);
    }
    return path;
  });
}

/**
 * Multipliers c_j of the additive-error variance
 * Var(e_{n+h}) = sigma^2 (1 + sum_{j=1}^{h-1} c_j^2) for linear ETS models:
 * c_j = alpha (1 + beta (phi + ... + phi^j)) + gamma 1{j mod m = 0}.
 */
export function etsVarianceFactors(
  p: EtsParameters,
  spec: EtsSpec,
  m: number,
  horizon: number,
): number[] {
  const out: number[] = [];
  let sum = 1;
  let damp = 0;
  for (let h = 1; h <= horizon; h += 1) {
    out.push(sum);
    const j = h;
    damp += spec.trend === 'Ad' ? p.phi ** j : 1;
    const trendPart = spec.trend === 'N' ? 0 : p.alpha * p.beta * damp;
    const seasonPart = spec.season !== 'N' && j % m === 0 ? p.gamma : 0;
    const c = p.alpha + trendPart + seasonPart;
    sum += c * c;
  }
  return out;
}
