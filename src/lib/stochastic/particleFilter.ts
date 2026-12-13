import type { Random } from '../random/index.ts';

/** One-dimensional state-space models used by the particle filter. */
export const STATE_MODEL_IDS = ['lineal', 'no-lineal'] as const;
export type StateModelId = (typeof STATE_MODEL_IDS)[number];

export interface StateModel {
  id: StateModelId;
  /** Mean of X_t given X_{t-1} = x at time t. */
  transition: (x: number, t: number) => number;
  /** Mean of Y_t given X_t = x. */
  observe: (x: number) => number;
  initialMean: number;
  initialSd: number;
  /** Coefficient a of the linear model X_t = a X_{t-1} + noise, for the Kalman reference. */
  linearCoefficient: number | null;
}

/** Autoregressive coefficient of the linear model. */
export const LINEAR_COEFFICIENT = 0.95;

/**
 * Linear Gaussian model X_t = a X_{t-1} + V_t, Y_t = X_t + W_t, and the
 * classic nonlinear growth model whose quadratic observation makes the
 * posterior bimodal (the sign of the state is not observed).
 */
export function stateModel(id: StateModelId): StateModel {
  if (id === 'lineal') {
    return {
      id,
      transition: (x) => LINEAR_COEFFICIENT * x,
      observe: (x) => x,
      initialMean: 0,
      initialSd: 2,
      linearCoefficient: LINEAR_COEFFICIENT,
    };
  }
  return {
    id,
    transition: (x, t) => 0.5 * x + (25 * x) / (1 + x * x) + 8 * Math.cos(1.2 * t),
    observe: (x) => (x * x) / 20,
    initialMean: 0,
    initialSd: 2,
    linearCoefficient: null,
  };
}

export interface StateSimulation {
  states: number[];
  observations: number[];
}

/** Hidden states and observations for times 1..length (index 0 is time 1). */
export function simulateStateModel(
  model: StateModel,
  length: number,
  processSd: number,
  observationSd: number,
  random: Random,
): StateSimulation {
  const states: number[] = [];
  const observations: number[] = [];
  let x = random.normal(model.initialMean, model.initialSd);
  for (let t = 1; t <= length; t += 1) {
    x = model.transition(x, t) + random.normal(0, processSd);
    states.push(x);
    observations.push(model.observe(x) + random.normal(0, observationSd));
  }
  return { states, observations };
}

export function gaussianLogDensity(x: number, mean: number, sd: number): number {
  const z = (x - mean) / sd;
  return -0.5 * z * z - Math.log(sd) - 0.5 * Math.log(2 * Math.PI);
}

/** Normalized weights from log-weights, subtracting the maximum to avoid underflow. */
export function normalizeLogWeights(logWeights: readonly number[]): number[] {
  const top = Math.max(...logWeights);
  if (!Number.isFinite(top)) return logWeights.map(() => 1 / logWeights.length);
  const raw = logWeights.map((value) => Math.exp(value - top));
  const total = raw.reduce((sum, value) => sum + value, 0);
  return raw.map((value) => value / total);
}

/** Effective sample size 1 / sum w_i^2 of normalized weights. */
export function effectiveSampleSize(weights: readonly number[]): number {
  const sum = weights.reduce((total, w) => total + w * w, 0);
  return sum > 0 ? 1 / sum : 0;
}

/**
 * Systematic resampling: a single uniform u in [0, 1) places N evenly spaced
 * pointers (u + k) / N on the cumulative weights. Each particle is copied
 * floor(N w_i) or ceil(N w_i) times, with less variance than multinomial
 * resampling.
 */
export function systematicResample(weights: readonly number[], u: number): number[] {
  const count = weights.length;
  const indices: number[] = [];
  let cumulative = weights[0] ?? 0;
  let i = 0;
  for (let k = 0; k < count; k += 1) {
    const pointer = (u + k) / count;
    while (pointer > cumulative && i < count - 1) {
      i += 1;
      cumulative += weights[i] ?? 0;
    }
    indices.push(i);
  }
  return indices;
}

export function weightedMoments(
  values: readonly number[],
  weights: readonly number[],
): { mean: number; sd: number } {
  let mean = 0;
  values.forEach((value, i) => {
    mean += value * (weights[i] ?? 0);
  });
  let variance = 0;
  values.forEach((value, i) => {
    variance += (weights[i] ?? 0) * (value - mean) ** 2;
  });
  return { mean, sd: Math.sqrt(Math.max(0, variance)) };
}

/** Moves every particle through the transition, adding process noise. */
export function propagate(
  particles: readonly number[],
  model: StateModel,
  t: number,
  processSd: number,
  random: Random,
): number[] {
  return particles.map((x) => model.transition(x, t) + random.normal(0, processSd));
}

/** Multiplies the previous weights by the observation likelihood and normalizes. */
export function reweight(
  particles: readonly number[],
  previousWeights: readonly number[],
  observation: number,
  model: StateModel,
  observationSd: number,
): number[] {
  return normalizeLogWeights(
    particles.map(
      (x, i) =>
        Math.log(previousWeights[i] ?? 0) +
        gaussianLogDensity(observation, model.observe(x), observationSd),
    ),
  );
}

export interface KalmanState {
  mean: number;
  variance: number;
}

/**
 * Exact filter of the linear Gaussian model X_t = a X_{t-1} + V_t,
 * Y_t = X_t + W_t: prediction followed by correction with the Kalman gain.
 */
export function kalmanStep(
  previous: KalmanState,
  observation: number,
  a: number,
  processSd: number,
  observationSd: number,
): KalmanState {
  const predictedMean = a * previous.mean;
  const predictedVariance = a * a * previous.variance + processSd * processSd;
  const gain = predictedVariance / (predictedVariance + observationSd * observationSd);
  return {
    mean: predictedMean + gain * (observation - predictedMean),
    variance: (1 - gain) * predictedVariance,
  };
}
