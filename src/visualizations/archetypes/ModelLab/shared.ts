import { betaBinomialPredictive } from '../../../lib/bayes/conjugate.ts';
import { modelProbabilities } from '../../../lib/bayes/summaries.ts';
import { binomial } from '../../../lib/distributions/index.ts';
import { logBeta } from '../../../lib/distributions/special.ts';
import { seriesColor } from '../../core/colors.ts';
import type { ModelLabConfig, ModelSpec } from './schema.ts';

/** Log probability of an ordered sequence with s successes in k trials under a model. */
export function logEvidence(model: ModelSpec, s: number, k: number): number {
  if (model.valor !== undefined) {
    return s * Math.log(model.valor) + (k - s) * Math.log(1 - model.valor);
  }
  const a = model.a ?? 1;
  const b = model.b ?? 1;
  return logBeta(a + s, b + k - s) - logBeta(a, b);
}

/** Predictive probabilities of 0..m successes in m future trials under one model. */
export function modelPredictive(model: ModelSpec, s: number, k: number, m: number): number[] {
  if (model.valor !== undefined) {
    const d = binomial(m, model.valor);
    return Array.from({ length: m + 1 }, (_, y) => d.pmf(y));
  }
  const state = { a: (model.a ?? 1) + s, b: (model.b ?? 1) + k - s };
  return Array.from({ length: m + 1 }, (_, y) => betaBinomialPredictive(state, m, y));
}

export function modelText(model: ModelSpec): string {
  return model.valor !== undefined
    ? `${model.nombre}: p = ${model.valor}`
    : `${model.nombre}: p ~ Beta(${model.a ?? 1}, ${model.b ?? 1})`;
}

export function priorWeights(config: ModelLabConfig): number[] {
  const given = config.modelos.map((m) => m.previa);
  if (given.every((w) => w !== undefined)) {
    const total = given.reduce<number>((acc, w) => acc + (w ?? 0), 0);
    return given.map((w) => (w ?? 0) / total);
  }
  return config.modelos.map(() => 1 / config.modelos.length);
}

export interface Track {
  /** Successes after k trials, for k = 0..n. */
  successes: number[];
  /** Log evidence of each model after k trials. */
  logEvidences: number[][];
  /** Posterior model probabilities after k trials. */
  probabilities: number[][];
}

/** Evidence and posterior model probabilities after every prefix of the data. */
export function track(config: ModelLabConfig): Track {
  const weights = priorWeights(config);
  const successes = [0];
  for (const y of config.datos) successes.push((successes.at(-1) ?? 0) + y);
  const logEvidences = successes.map((s, k) => config.modelos.map((m) => logEvidence(m, s, k)));
  const probabilities = logEvidences.map((logs) => modelProbabilities(logs, weights));
  return { successes, logEvidences, probabilities };
}

export const modelColor = (j: number) => seriesColor(j);
