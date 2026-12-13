import {
  add,
  cholesky,
  identity,
  inverse,
  multiply,
  multiplyVector,
  transpose,
  type Matrix,
} from '../linalg/index.ts';
import type { Random } from '../random/index.ts';

/**
 * Linear Gaussian state-space model:
 * x_t = F x_{t-1} + w_t, w_t ~ N(0, Q);  y_t = H x_t + v_t, v_t ~ N(0, R).
 */
export interface StateSpaceModel {
  F: Matrix;
  H: Matrix;
  Q: Matrix;
  R: Matrix;
}

export interface KalmanStep {
  predictedMean: number[];
  predictedCov: Matrix;
  /** Kalman gain K_t = P_{t|t-1} H' S_t^{-1}. */
  gain: Matrix;
  /** Innovation y_t - H x_{t|t-1}. */
  innovation: number[];
  innovationCov: Matrix;
  filteredMean: number[];
  filteredCov: Matrix;
}

function sub(a: Matrix, b: Matrix): Matrix {
  return a.map((row, i) => row.map((v, j) => v - (b[i]?.[j] ?? 0)));
}

/** One predict and update step. A missing observation (NaN) skips the update. */
export function kalmanStep(
  model: StateSpaceModel,
  mean: readonly number[],
  cov: Matrix,
  y: readonly number[],
): KalmanStep {
  const { F, H, Q, R } = model;
  const predictedMean = multiplyVector(F, [...mean]);
  const predictedCov = add(multiply(multiply(F, cov), transpose(F)), Q);
  const observed = y.every((v) => Number.isFinite(v));
  const hx = multiplyVector(H, predictedMean);
  const innovation = y.map((v, i) => v - (hx[i] ?? 0));
  const innovationCov = add(multiply(multiply(H, predictedCov), transpose(H)), R);
  const sInv = inverse(innovationCov) ?? innovationCov.map((r) => r.map(() => 0));
  const gain = multiply(multiply(predictedCov, transpose(H)), sInv);
  if (!observed) {
    return {
      predictedMean,
      predictedCov,
      gain: gain.map((r) => r.map(() => 0)),
      innovation: innovation.map(() => NaN),
      innovationCov,
      filteredMean: predictedMean,
      filteredCov: predictedCov,
    };
  }
  const correction = multiplyVector(gain, innovation);
  const filteredMean = predictedMean.map((v, i) => v + (correction[i] ?? 0));
  // Joseph form keeps the covariance symmetric and positive semidefinite.
  const ikh = sub(identity(predictedMean.length), multiply(gain, H));
  const filteredCov = add(
    multiply(multiply(ikh, predictedCov), transpose(ikh)),
    multiply(multiply(gain, R), transpose(gain)),
  );
  return {
    predictedMean,
    predictedCov,
    gain,
    innovation,
    innovationCov,
    filteredMean,
    filteredCov,
  };
}

export interface KalmanRun {
  steps: KalmanStep[];
  /** Gaussian log-likelihood from the prediction-error decomposition. */
  logLikelihood: number;
}

/** Runs the Kalman filter over a sequence of observation vectors. */
export function kalmanFilter(
  model: StateSpaceModel,
  observations: readonly (readonly number[])[],
  initialMean: readonly number[],
  initialCov: Matrix,
): KalmanRun {
  let mean = [...initialMean];
  let cov = initialCov;
  const steps: KalmanStep[] = [];
  let logLikelihood = 0;
  for (const y of observations) {
    const step = kalmanStep(model, mean, cov, y);
    steps.push(step);
    if (step.innovation.every((v) => Number.isFinite(v))) {
      const k = y.length;
      const sInv = inverse(step.innovationCov);
      const det = determinantSmall(step.innovationCov);
      if (sInv && det > 0) {
        const q = step.innovation.reduce(
          (a, v, i) => a + v * step.innovation.reduce((b, w, j) => b + (sInv[i]?.[j] ?? 0) * w, 0),
          0,
        );
        logLikelihood += -0.5 * (k * Math.log(2 * Math.PI) + Math.log(det) + q);
      }
    }
    mean = step.filteredMean;
    cov = step.filteredCov;
  }
  return { steps, logLikelihood };
}

function determinantSmall(m: Matrix): number {
  if (m.length === 1) return m[0]?.[0] ?? 0;
  if (m.length === 2)
    return (m[0]?.[0] ?? 0) * (m[1]?.[1] ?? 0) - (m[0]?.[1] ?? 0) * (m[1]?.[0] ?? 0);
  // Gaussian elimination for larger matrices.
  const a = m.map((r) => [...r]);
  let det = 1;
  for (let i = 0; i < a.length; i += 1) {
    let pivot = i;
    for (let r = i + 1; r < a.length; r += 1)
      if (Math.abs(a[r]?.[i] ?? 0) > Math.abs(a[pivot]?.[i] ?? 0)) pivot = r;
    if (pivot !== i) {
      [a[i], a[pivot]] = [a[pivot] ?? [], a[i] ?? []];
      det = -det;
    }
    const p = a[i]?.[i] ?? 0;
    if (p === 0) return 0;
    det *= p;
    for (let r = i + 1; r < a.length; r += 1) {
      const f = (a[r]?.[i] ?? 0) / p;
      for (let c = i; c < a.length; c += 1)
        (a[r] as number[])[c] = (a[r]?.[c] ?? 0) - f * (a[i]?.[c] ?? 0);
    }
  }
  return det;
}

export interface SmoothedState {
  mean: number[];
  cov: Matrix;
}

/** Rauch-Tung-Striebel smoother: backward pass that uses all observations for every state. */
export function rtsSmoother(model: StateSpaceModel, run: KalmanRun): SmoothedState[] {
  const n = run.steps.length;
  const out: SmoothedState[] = Array.from({ length: n });
  const last = run.steps[n - 1];
  if (!last) return [];
  out[n - 1] = { mean: last.filteredMean, cov: last.filteredCov };
  for (let t = n - 2; t >= 0; t -= 1) {
    const cur = run.steps[t];
    const next = run.steps[t + 1];
    const after = out[t + 1];
    if (!cur || !next || !after) continue;
    const pInv = inverse(next.predictedCov);
    if (!pInv) {
      out[t] = { mean: cur.filteredMean, cov: cur.filteredCov };
      continue;
    }
    const c = multiply(multiply(cur.filteredCov, transpose(model.F)), pInv);
    const diff = after.mean.map((v, i) => v - (next.predictedMean[i] ?? 0));
    const shift = multiplyVector(c, diff);
    const mean = cur.filteredMean.map((v, i) => v + (shift[i] ?? 0));
    const cov = add(
      cur.filteredCov,
      multiply(multiply(c, sub(after.cov, next.predictedCov)), transpose(c)),
    );
    out[t] = { mean, cov };
  }
  return out;
}

/** Local level model: mu_t = mu_{t-1} + eta_t, y_t = mu_t + eps_t. */
export function localLevelModel(levelVariance: number, noiseVariance: number): StateSpaceModel {
  return { F: [[1]], H: [[1]], Q: [[levelVariance]], R: [[noiseVariance]] };
}

/** Local linear trend model with level and slope states. */
export function localLinearTrendModel(
  levelVariance: number,
  slopeVariance: number,
  noiseVariance: number,
): StateSpaceModel {
  return {
    F: [
      [1, 1],
      [0, 1],
    ],
    H: [[1, 0]],
    Q: [
      [levelVariance, 0],
      [0, slopeVariance],
    ],
    R: [[noiseVariance]],
  };
}

/** Constant-velocity tracking model in one dimension with time step dt. */
export function constantVelocityModel(
  dt: number,
  accelerationVariance: number,
  measurementVariance: number,
): StateSpaceModel {
  const q = accelerationVariance;
  return {
    F: [
      [1, dt],
      [0, 1],
    ],
    H: [[1, 0]],
    Q: [
      [(q * dt ** 4) / 4, (q * dt ** 3) / 2],
      [(q * dt ** 3) / 2, q * dt ** 2],
    ],
    R: [[measurementVariance]],
  };
}

/** Draws N(0, cov) using its Cholesky factor; a singular covariance falls back to its diagonal. */
function gaussianNoise(cov: Matrix, random: Random): number[] {
  const z = cov.map(() => random.normal());
  const l = cholesky(cov);
  if (l) return multiplyVector(l, z);
  return z.map((v, i) => v * Math.sqrt(Math.max(0, cov[i]?.[i] ?? 0)));
}

/** Simulates states and observations from a linear Gaussian state-space model. */
export function simulateStateSpace(
  model: StateSpaceModel,
  initial: readonly number[],
  n: number,
  random: Random,
): { states: number[][]; observations: number[][] } {
  let x = [...initial];
  const states: number[][] = [];
  const observations: number[][] = [];
  for (let t = 0; t < n; t += 1) {
    const w = gaussianNoise(model.Q, random);
    x = multiplyVector(model.F, x).map((v, i) => v + (w[i] ?? 0));
    const v = gaussianNoise(model.R, random);
    states.push(x);
    observations.push(multiplyVector(model.H, x).map((h, i) => h + (v[i] ?? 0)));
  }
  return { states, observations };
}

/** Steady-state Kalman gain of the local level model with signal-to-noise ratio q = sigma_eta^2 / sigma_eps^2. */
export function localLevelSteadyGain(q: number): number {
  const p = (q + Math.sqrt(q * q + 4 * q)) / 2;
  return p / (p + 1);
}

export interface ChangePointResult {
  /** Cumulative sums used by the method. */
  statistic: number[];
  /** Index where the change is detected, or -1. */
  detectedAt: number;
}

/**
 * One-sided CUSUM for an increase in mean: S_t = max(0, S_{t-1} + (x_t - mu0 - k)),
 * signaling when S_t exceeds h.
 */
export function cusum(
  series: readonly number[],
  mu0: number,
  k: number,
  h: number,
): ChangePointResult {
  let s = 0;
  let detectedAt = -1;
  const statistic = series.map((x, t) => {
    s = Math.max(0, s + (x - mu0 - k));
    if (detectedAt < 0 && s > h) detectedAt = t;
    return s;
  });
  return { statistic, detectedAt };
}

/**
 * Exact optimal partition of a series into segments of constant mean by
 * dynamic programming with pruning (PELT), with Gaussian cost and penalty
 * beta per change point. Returns the start index of every segment after the first.
 */
export function pelt(series: readonly number[], penalty: number, minSize = 2): number[] {
  const n = series.length;
  const cs = [0];
  const cs2 = [0];
  series.forEach((v, i) => {
    cs.push((cs[i] ?? 0) + v);
    cs2.push((cs2[i] ?? 0) + v * v);
  });
  const cost = (a: number, b: number) => {
    const len = b - a;
    const s = (cs[b] ?? 0) - (cs[a] ?? 0);
    return (cs2[b] ?? 0) - (cs2[a] ?? 0) - (s * s) / len;
  };
  const f: number[] = [-penalty];
  const last: number[] = [0];
  let candidates = [0];
  for (let t = 1; t <= n; t += 1) {
    let best = Infinity;
    let arg = 0;
    for (const s of candidates) {
      if (t - s < minSize) continue;
      const v = (f[s] ?? Infinity) + cost(s, t) + penalty;
      if (v < best) {
        best = v;
        arg = s;
      }
    }
    f[t] = best;
    last[t] = arg;
    // Pruning: a start that cannot beat the current optimum now never will.
    candidates = candidates.filter(
      (s) => t - s < minSize || (f[s] ?? Infinity) + cost(s, t) <= best,
    );
    if (Number.isFinite(best)) candidates.push(t);
  }
  const cps: number[] = [];
  let t = n;
  while (t > 0) {
    const s = last[t] ?? 0;
    if (s > 0) cps.push(s);
    t = s;
  }
  return cps.reverse();
}
