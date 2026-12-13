import { chiSquare } from '../distributions/continuous.ts';
import { standardNormalCdf } from '../distributions/special.ts';
import { inverse, multiplyVector, type Matrix, type Vector } from '../linalg/index.ts';

export interface SurvivalRecord {
  time: number;
  /** 1 if the event was observed, 0 if the time is censored. */
  event: number;
  /** Group label for comparisons. */
  group?: number;
  covariates?: number[];
  /** Entry time for left truncated data; the subject is at risk only after it. */
  entry?: number;
}

export interface RiskTableRow {
  time: number;
  atRisk: number;
  events: number;
  censored: number;
}

/** Distinct event and censoring times with the number at risk just before each one. */
export function riskTable(data: readonly SurvivalRecord[]): RiskTableRow[] {
  const times = [...new Set(data.map((d) => d.time))].sort((a, b) => a - b);
  return times.map((time) => ({
    time,
    atRisk: data.filter((d) => d.time >= time && (d.entry ?? -Infinity) < time).length,
    events: data.filter((d) => d.time === time && d.event === 1).length,
    censored: data.filter((d) => d.time === time && d.event === 0).length,
  }));
}

export interface KaplanMeierStep {
  time: number;
  survival: number;
  atRisk: number;
  events: number;
  censored: number;
  /** Greenwood standard error of the survival estimate. */
  standardError: number;
}

/**
 * Kaplan-Meier product limit estimate S(t) = prod (1 - d_i / n_i) over the
 * event times up to t. Censored subjects leave the risk set without making
 * the curve drop. Greenwood's formula gives the variance.
 */
export function kaplanMeier(data: readonly SurvivalRecord[]): KaplanMeierStep[] {
  let survival = 1;
  let greenwood = 0;
  return riskTable(data).map((row) => {
    if (row.events > 0 && row.atRisk > 0) {
      survival *= 1 - row.events / row.atRisk;
      if (row.atRisk > row.events) greenwood += row.events / (row.atRisk * (row.atRisk - row.events));
    }
    return { ...row, survival, standardError: survival * Math.sqrt(greenwood) };
  });
}

/** Value of a right continuous step function at t (1 before the first step). */
export function stepValue(steps: readonly { time: number; survival: number }[], t: number): number {
  let value = 1;
  for (const s of steps) {
    if (s.time > t) break;
    value = s.survival;
  }
  return value;
}

/** Median survival: first time at which S(t) <= 0.5, or null if the curve never reaches it. */
export function medianSurvival(steps: readonly KaplanMeierStep[]): number | null {
  return steps.find((s) => s.survival <= 0.5)?.time ?? null;
}

/** Nelson-Aalen cumulative hazard H(t) = sum d_i / n_i, and exp(-H) as a survival estimate. */
export function nelsonAalen(data: readonly SurvivalRecord[]): { time: number; cumulativeHazard: number; survival: number }[] {
  let hazard = 0;
  return riskTable(data).map((row) => {
    if (row.atRisk > 0) hazard += row.events / row.atRisk;
    return { time: row.time, cumulativeHazard: hazard, survival: Math.exp(-hazard) };
  });
}

/**
 * Log-rank test of equal survival in two or more groups: at each event
 * time the observed events of each group are compared with the expected
 * number under a common hazard; the quadratic form in the differences is
 * chi squared with (groups - 1) degrees of freedom.
 */
export function logRank(data: readonly SurvivalRecord[]): {
  observed: number[];
  expected: number[];
  statistic: number;
  df: number;
  pValue: number;
} {
  const groups = [...new Set(data.map((d) => d.group ?? 0))].sort((a, b) => a - b);
  const g = groups.length;
  const observed = groups.map(() => 0);
  const expected = groups.map(() => 0);
  const variance: number[][] = groups.map(() => groups.map(() => 0));
  const times = [...new Set(data.filter((d) => d.event === 1).map((d) => d.time))].sort((a, b) => a - b);
  for (const t of times) {
    const atRisk = groups.map((k) => data.filter((d) => (d.group ?? 0) === k && d.time >= t).length);
    const events = groups.map((k) => data.filter((d) => (d.group ?? 0) === k && d.time === t && d.event === 1).length);
    const n = atRisk.reduce((s, v) => s + v, 0);
    const d = events.reduce((s, v) => s + v, 0);
    if (n === 0) continue;
    groups.forEach((_, a) => {
      observed[a] = (observed[a] ?? 0) + (events[a] ?? 0);
      expected[a] = (expected[a] ?? 0) + (d * (atRisk[a] ?? 0)) / n;
      if (n > 1) {
        groups.forEach((__, b) => {
          const shared = (d * (n - d)) / (n * n * (n - 1));
          const term = a === b ? shared * (atRisk[a] ?? 0) * (n - (atRisk[a] ?? 0)) : -shared * (atRisk[a] ?? 0) * (atRisk[b] ?? 0);
          (variance[a] as number[])[b] = (variance[a]?.[b] ?? 0) + term;
        });
      }
    });
  }
  // The full covariance is singular; drop the last group, as usual.
  const diff = observed.slice(0, g - 1).map((o, a) => o - (expected[a] ?? 0));
  const reduced = variance.slice(0, g - 1).map((row) => row.slice(0, g - 1));
  const inv = inverse(reduced);
  const solved = inv ? multiplyVector(inv, diff) : [];
  const statistic = inv ? diff.reduce((s, v, a) => s + v * (solved[a] ?? 0), 0) : 0;
  const df = g - 1;
  return { observed, expected, statistic, df, pValue: df > 0 ? 1 - chiSquare(df).cdf(statistic) : 1 };
}

export interface CoxFit {
  coefficients: Vector;
  standardErrors: Vector;
  /** exp(b), the hazard ratios. */
  hazardRatios: Vector;
  logPartialLikelihood: number;
  iterations: number;
  covariance: Matrix;
  /** Breslow estimate of the baseline cumulative hazard at each event time. */
  baseline: { time: number; cumulativeHazard: number }[];
}

/**
 * Cox proportional hazards by Newton-Raphson on the partial likelihood,
 * with Breslow's handling of tied event times. Each event compares the
 * subject who failed with everyone still at risk, so the baseline hazard
 * cancels and only the relative risks exp(x b) are estimated.
 */
export function coxRegression(data: readonly SurvivalRecord[], maxIterations = 50): CoxFit {
  const p = data[0]?.covariates?.length ?? 0;
  let beta: Vector = Array.from({ length: p }, () => 0);
  let covariance: Matrix = [];
  let loglik = 0;
  let iterations = 0;
  const eventTimes = [...new Set(data.filter((d) => d.event === 1).map((d) => d.time))].sort((a, b) => a - b);
  for (; iterations < maxIterations; iterations += 1) {
    const score = Array.from({ length: p }, () => 0);
    const information = Array.from({ length: p }, () => Array.from({ length: p }, () => 0));
    loglik = 0;
    for (const t of eventTimes) {
      const risk = data.filter((d) => d.time >= t && (d.entry ?? -Infinity) < t);
      const failing = data.filter((d) => d.time === t && d.event === 1);
      const weights = risk.map((d) => Math.exp((d.covariates ?? []).reduce((s, v, j) => s + v * (beta[j] ?? 0), 0)));
      const total = weights.reduce((s, w) => s + w, 0);
      const meanX = Array.from({ length: p }, (_, j) => risk.reduce((s, d, i) => s + (weights[i] ?? 0) * (d.covariates?.[j] ?? 0), 0) / total);
      const secondMoment = Array.from({ length: p }, (_, a) =>
        Array.from({ length: p }, (__, b) => risk.reduce((s, d, i) => s + (weights[i] ?? 0) * (d.covariates?.[a] ?? 0) * (d.covariates?.[b] ?? 0), 0) / total),
      );
      for (const f of failing) {
        const xb = (f.covariates ?? []).reduce((s, v, j) => s + v * (beta[j] ?? 0), 0);
        loglik += xb - Math.log(total);
        for (let a = 0; a < p; a += 1) {
          score[a] = (score[a] ?? 0) + (f.covariates?.[a] ?? 0) - (meanX[a] ?? 0);
          for (let b = 0; b < p; b += 1) {
            (information[a] as number[])[b] = (information[a]?.[b] ?? 0) + (secondMoment[a]?.[b] ?? 0) - (meanX[a] ?? 0) * (meanX[b] ?? 0);
          }
        }
      }
    }
    const inv = inverse(information);
    if (!inv) break;
    covariance = inv;
    const step = multiplyVector(inv, score);
    beta = beta.map((b, j) => b + (step[j] ?? 0));
    if (Math.max(...step.map(Math.abs)) < 1e-10) {
      iterations += 1;
      break;
    }
  }
  const baseline: { time: number; cumulativeHazard: number }[] = [];
  let cumulative = 0;
  for (const t of eventTimes) {
    const risk = data.filter((d) => d.time >= t && (d.entry ?? -Infinity) < t);
    const d = data.filter((r) => r.time === t && r.event === 1).length;
    const total = risk.reduce((s, r) => s + Math.exp((r.covariates ?? []).reduce((u, v, j) => u + v * (beta[j] ?? 0), 0)), 0);
    cumulative += d / total;
    baseline.push({ time: t, cumulativeHazard: cumulative });
  }
  const standardErrors = beta.map((_, j) => Math.sqrt(Math.max(0, covariance[j]?.[j] ?? NaN)));
  return { coefficients: beta, standardErrors, hazardRatios: beta.map(Math.exp), logPartialLikelihood: loglik, iterations, covariance, baseline };
}

/** Survival curve of a subject with covariates x under a Cox fit: S0(t)^exp(x b). */
export function coxSurvival(fit: CoxFit, covariates: readonly number[]): { time: number; survival: number }[] {
  const risk = Math.exp(covariates.reduce((s, v, j) => s + v * (fit.coefficients[j] ?? 0), 0));
  return fit.baseline.map((b) => ({ time: b.time, survival: Math.exp(-b.cumulativeHazard * risk) }));
}

/**
 * Schoenfeld residuals of the first covariate at each event: the observed
 * value minus its risk weighted mean. Under proportional hazards they have
 * no trend in time; a correlation with time far from 0 signals a hazard
 * ratio that changes.
 */
export function schoenfeldResiduals(data: readonly SurvivalRecord[], fit: CoxFit, covariate = 0): { time: number; residual: number }[] {
  const result: { time: number; residual: number }[] = [];
  for (const f of data.filter((d) => d.event === 1).sort((a, b) => a.time - b.time)) {
    const risk = data.filter((d) => d.time >= f.time);
    const weights = risk.map((d) => Math.exp((d.covariates ?? []).reduce((s, v, j) => s + v * (fit.coefficients[j] ?? 0), 0)));
    const total = weights.reduce((s, w) => s + w, 0);
    const mean = risk.reduce((s, d, i) => s + (weights[i] ?? 0) * (d.covariates?.[covariate] ?? 0), 0) / total;
    result.push({ time: f.time, residual: (f.covariates?.[covariate] ?? 0) - mean });
  }
  return result;
}

/** Correlation between Schoenfeld residuals and time, with an approximate z test of zero trend. */
export function proportionalHazardsCheck(residuals: readonly { time: number; residual: number }[]): { correlation: number; pValue: number } {
  const n = residuals.length;
  const mt = residuals.reduce((s, r) => s + r.time, 0) / n;
  const mr = residuals.reduce((s, r) => s + r.residual, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (const r of residuals) {
    sxy += (r.time - mt) * (r.residual - mr);
    sxx += (r.time - mt) ** 2;
    syy += (r.residual - mr) ** 2;
  }
  const correlation = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
  // Fisher's z transform of the correlation is close to normal with variance 1 / (n - 3).
  const z = 0.5 * Math.log((1 + correlation) / (1 - correlation)) * Math.sqrt(Math.max(1, n - 3));
  return { correlation, pValue: 2 * (1 - standardNormalCdf(Math.abs(z))) };
}

/**
 * Weibull accelerated failure time model log T = b0 + b1 x + sigma W, with
 * W standard extreme value, fitted by maximum likelihood with gradient
 * ascent in (b0, b1, log sigma); censored times contribute their survival.
 */
export function weibullAft(data: readonly SurvivalRecord[], steps = 4000, rate = 0.05): { intercept: number; slope: number; scale: number; logLikelihood: number } {
  let b0 = Math.log(data.reduce((s, d) => s + d.time, 0) / data.length);
  let b1 = 0;
  let logSigma = 0;
  const loglik = (a: number, b: number, ls: number) =>
    data.reduce((s, d) => {
      const sigma = Math.exp(ls);
      const z = (Math.log(d.time) - a - b * (d.covariates?.[0] ?? 0)) / sigma;
      return s + (d.event === 1 ? z - Math.exp(z) - ls - Math.log(d.time) : -Math.exp(z));
    }, 0);
  for (let t = 0; t < steps; t += 1) {
    let g0 = 0;
    let g1 = 0;
    let gs = 0;
    const sigma = Math.exp(logSigma);
    for (const d of data) {
      const x = d.covariates?.[0] ?? 0;
      const z = (Math.log(d.time) - b0 - b1 * x) / sigma;
      const dz = d.event === 1 ? 1 - Math.exp(z) : -Math.exp(z);
      g0 += (-dz) / sigma;
      g1 += (-dz * x) / sigma;
      gs += -dz * z - (d.event === 1 ? 1 : 0);
    }
    b0 += (rate * g0) / data.length;
    b1 += (rate * g1) / data.length;
    logSigma += (rate * gs) / data.length;
  }
  return { intercept: b0, slope: b1, scale: Math.exp(logSigma), logLikelihood: loglik(b0, b1, logSigma) };
}

/**
 * Cumulative incidence of each cause with competing risks (Aalen-Johansen):
 * F_k(t) = sum over event times of S(t-) d_k / n, where S is the
 * Kaplan-Meier survival from any cause. One minus Kaplan-Meier of a single
 * cause, treating the others as censored, overstates the incidence.
 */
export function cumulativeIncidence(data: readonly (SurvivalRecord & { cause: number })[], causes: number): { time: number; incidence: number[] }[] {
  let survival = 1;
  const incidence = Array.from({ length: causes }, () => 0);
  const times = [...new Set(data.map((d) => d.time))].sort((a, b) => a - b);
  return times.map((t) => {
    const atRisk = data.filter((d) => d.time >= t).length;
    const byCause = Array.from({ length: causes }, (_, k) => data.filter((d) => d.time === t && d.event === 1 && d.cause === k + 1).length);
    const total = byCause.reduce((s, v) => s + v, 0);
    if (atRisk > 0) {
      byCause.forEach((d, k) => {
        incidence[k] = (incidence[k] ?? 0) + (survival * d) / atRisk;
      });
      survival *= 1 - total / atRisk;
    }
    return { time: t, incidence: [...incidence] };
  });
}

/**
 * Splits each subject's follow up at the time a binary covariate switches
 * on, producing (start, stop] records for a Cox model with a time
 * dependent covariate; the entry field holds the start of each interval.
 */
export function splitAtSwitch(data: readonly (SurvivalRecord & { switchTime: number | null })[]): SurvivalRecord[] {
  return data.flatMap((d) => {
    if (d.switchTime === null || d.switchTime >= d.time) return [{ time: d.time, event: d.event, entry: 0, covariates: [0] }];
    return [
      { time: d.switchTime, event: 0, entry: 0, covariates: [0] },
      { time: d.time, event: d.event, entry: d.switchTime, covariates: [1] },
    ];
  });
}
