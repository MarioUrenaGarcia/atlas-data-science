import type { Random } from '../random/index.ts';

/** Discrete hidden Markov model: initial law, transition matrix A and emission matrix B. */
export interface Hmm {
  initial: number[];
  transition: number[][];
  /** emission[i][k] = P(observation k | hidden state i). */
  emission: number[][];
}

export interface HmmSample {
  states: number[];
  observations: number[];
}

function entry(matrix: readonly (readonly number[])[], i: number, j: number): number {
  return matrix[i]?.[j] ?? 0;
}

/** Simulates T steps of the hidden chain and its emissions. */
export function sampleHmm(model: Hmm, length: number, random: Random): HmmSample {
  const states: number[] = [];
  const observations: number[] = [];
  let state = random.categorical(model.initial);
  for (let t = 0; t < length; t += 1) {
    if (t > 0) state = random.categorical(model.transition[state] ?? []);
    states.push(state);
    observations.push(random.categorical(model.emission[state] ?? []));
  }
  return { states, observations };
}

export interface ForwardResult {
  /**
   * Scaled forward variables: alpha[t][i] = P(X_t = i | o_1..o_t), the
   * filtered probabilities. Each row sums to one.
   */
  alpha: number[][];
  /** Unnormalized one-step predictions times emission, before scaling. */
  raw: number[][];
  /** scales[t] = P(o_t | o_1..o_{t-1}); their product is the likelihood. */
  scales: number[];
  logLikelihood: number;
}

/**
 * Forward algorithm with per-step normalization. Scaling avoids the
 * underflow of the raw alpha values, which shrink geometrically with T.
 */
export function forward(model: Hmm, observations: readonly number[]): ForwardResult {
  const size = model.initial.length;
  const alpha: number[][] = [];
  const raw: number[][] = [];
  const scales: number[] = [];
  let logLikelihood = 0;
  observations.forEach((o, t) => {
    const previous = alpha[t - 1];
    const row = Array.from({ length: size }, (_, j) => {
      const prior = previous
        ? previous.reduce((sum, value, i) => sum + value * entry(model.transition, i, j), 0)
        : (model.initial[j] ?? 0);
      return prior * entry(model.emission, j, o);
    });
    const scale = row.reduce((sum, value) => sum + value, 0);
    raw.push(row);
    scales.push(scale);
    logLikelihood += Math.log(scale);
    alpha.push(row.map((value) => (scale > 0 ? value / scale : 1 / size)));
  });
  return { alpha, raw, scales, logLikelihood };
}

/**
 * Backward variables scaled with the forward constants, so that
 * alpha[t][i] * beta[t][i] = P(X_t = i | o_1..o_T).
 */
export function backward(
  model: Hmm,
  observations: readonly number[],
  scales: readonly number[],
): number[][] {
  const size = model.initial.length;
  const length = observations.length;
  const beta: number[][] = new Array<number[]>(length);
  if (length === 0) return [];
  beta[length - 1] = new Array<number>(size).fill(1);
  for (let t = length - 2; t >= 0; t -= 1) {
    const next = beta[t + 1] ?? [];
    const o = observations[t + 1] ?? 0;
    const scale = scales[t + 1] ?? 1;
    beta[t] = Array.from(
      { length: size },
      (_, i) =>
        next.reduce(
          (sum, value, j) =>
            sum + entry(model.transition, i, j) * entry(model.emission, j, o) * value,
          0,
        ) / scale,
    );
  }
  return beta;
}

/** Smoothed probabilities gamma[t][i] = P(X_t = i | o_1..o_T). */
export function smoothed(alpha: readonly number[][], beta: readonly number[][]): number[][] {
  return alpha.map((row, t) => {
    const values = row.map((value, i) => value * (beta[t]?.[i] ?? 0));
    const total = values.reduce((sum, value) => sum + value, 0);
    return values.map((value) => (total > 0 ? value / total : 0));
  });
}

export interface ViterbiResult {
  /** delta[t][j]: log-probability of the best path that ends in state j at time t. */
  delta: number[][];
  /** psi[t][j]: best predecessor of state j at time t (psi[0] is all -1). */
  psi: number[][];
  path: number[];
  logProbability: number;
}

const LOG_ZERO = -Infinity;

function safeLog(value: number): number {
  return value > 0 ? Math.log(value) : LOG_ZERO;
}

/** Viterbi algorithm in log space: most probable hidden path given the observations. */
export function viterbi(model: Hmm, observations: readonly number[]): ViterbiResult {
  const size = model.initial.length;
  const delta: number[][] = [];
  const psi: number[][] = [];
  observations.forEach((o, t) => {
    const previous = delta[t - 1];
    const row: number[] = [];
    const back: number[] = [];
    for (let j = 0; j < size; j += 1) {
      const emit = safeLog(entry(model.emission, j, o));
      if (!previous) {
        row.push(safeLog(model.initial[j] ?? 0) + emit);
        back.push(-1);
        continue;
      }
      let best = LOG_ZERO;
      let arg = 0;
      for (let i = 0; i < size; i += 1) {
        const candidate = (previous[i] ?? LOG_ZERO) + safeLog(entry(model.transition, i, j));
        if (candidate > best) {
          best = candidate;
          arg = i;
        }
      }
      row.push(best + emit);
      back.push(arg);
    }
    delta.push(row);
    psi.push(back);
  });
  const last = delta.at(-1) ?? [];
  let end = 0;
  last.forEach((value, j) => {
    if (value > (last[end] ?? LOG_ZERO)) end = j;
  });
  const path = new Array<number>(observations.length).fill(0);
  if (observations.length > 0) {
    path[observations.length - 1] = end;
    for (let t = observations.length - 1; t > 0; t -= 1) {
      path[t - 1] = psi[t]?.[path[t] ?? 0] ?? 0;
    }
  }
  return { delta, psi, path, logProbability: last[end] ?? LOG_ZERO };
}

export interface BaumWelchStep {
  model: Hmm;
  /** Log-likelihood of the observations under the model before the update. */
  logLikelihood: number;
}

/**
 * One EM iteration: the E step computes the smoothed state and transition
 * probabilities, the M step replaces the parameters by their expected
 * relative frequencies. The likelihood never decreases between iterations.
 */
export function baumWelchStep(model: Hmm, observations: readonly number[]): BaumWelchStep {
  const size = model.initial.length;
  const symbols = model.emission[0]?.length ?? 0;
  const length = observations.length;
  const { alpha, scales, logLikelihood } = forward(model, observations);
  const beta = backward(model, observations, scales);
  const gamma = smoothed(alpha, beta);

  const transitionCounts = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  const fromCounts = new Array<number>(size).fill(0);
  for (let t = 0; t < length - 1; t += 1) {
    const o = observations[t + 1] ?? 0;
    const scale = scales[t + 1] ?? 1;
    for (let i = 0; i < size; i += 1) {
      fromCounts[i] = (fromCounts[i] ?? 0) + (gamma[t]?.[i] ?? 0);
      for (let j = 0; j < size; j += 1) {
        const xi =
          ((alpha[t]?.[i] ?? 0) *
            entry(model.transition, i, j) *
            entry(model.emission, j, o) *
            (beta[t + 1]?.[j] ?? 0)) /
          scale;
        const row = transitionCounts[i];
        if (row) row[j] = (row[j] ?? 0) + xi;
      }
    }
  }
  const emissionCounts = Array.from({ length: size }, () => new Array<number>(symbols).fill(0));
  const stateCounts = new Array<number>(size).fill(0);
  observations.forEach((o, t) => {
    for (let i = 0; i < size; i += 1) {
      const g = gamma[t]?.[i] ?? 0;
      const row = emissionCounts[i];
      if (row) row[o] = (row[o] ?? 0) + g;
      stateCounts[i] = (stateCounts[i] ?? 0) + g;
    }
  });

  const keepRow = (counts: number[], total: number, fallback: readonly number[]) =>
    total > 0 ? counts.map((value) => value / total) : [...fallback];
  return {
    logLikelihood,
    model: {
      initial: [...(gamma[0] ?? model.initial)],
      transition: transitionCounts.map((row, i) =>
        keepRow(row, fromCounts[i] ?? 0, model.transition[i] ?? []),
      ),
      emission: emissionCounts.map((row, i) =>
        keepRow(row, stateCounts[i] ?? 0, model.emission[i] ?? []),
      ),
    },
  };
}

/** Exact likelihood by summing over every hidden path; only for tiny cases and tests. */
export function bruteForceLikelihood(model: Hmm, observations: readonly number[]): number {
  const size = model.initial.length;
  const length = observations.length;
  let total = 0;
  const paths = size ** length;
  for (let code = 0; code < paths; code += 1) {
    let rest = code;
    let probability = 1;
    let previous = -1;
    for (let t = 0; t < length; t += 1) {
      const state = rest % size;
      rest = Math.floor(rest / size);
      probability *=
        (previous < 0 ? (model.initial[state] ?? 0) : entry(model.transition, previous, state)) *
        entry(model.emission, state, observations[t] ?? 0);
      previous = state;
    }
    total += probability;
  }
  return total;
}

/** Joint probability P(x_1..x_T, o_1..o_T) of a hidden path and the observations. */
export function pathProbability(
  model: Hmm,
  states: readonly number[],
  observations: readonly number[],
): number {
  let probability = 1;
  states.forEach((state, t) => {
    probability *=
      (t === 0 ? (model.initial[state] ?? 0) : entry(model.transition, states[t - 1] ?? 0, state)) *
      entry(model.emission, state, observations[t] ?? 0);
  });
  return probability;
}

/** Share of positions where two state sequences agree. */
export function agreement(a: readonly number[], b: readonly number[]): number {
  if (a.length === 0) return 0;
  let same = 0;
  a.forEach((value, t) => {
    if (value === b[t]) same += 1;
  });
  return same / a.length;
}

/** Most probable state at each time from a matrix of probabilities. */
export function pointwiseArgmax(probabilities: readonly number[][]): number[] {
  return probabilities.map((row) => {
    let best = 0;
    row.forEach((value, i) => {
      if (value > (row[best] ?? 0)) best = i;
    });
    return best;
  });
}
