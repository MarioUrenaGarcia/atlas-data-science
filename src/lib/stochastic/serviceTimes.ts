import type { Random } from '../random/index.ts';

/**
 * Interarrival and service time families named by their Kendall letter:
 * M exponential, D deterministic, E Erlang with k phases, H two-phase
 * hyperexponential. All are parameterized by their mean so that only the
 * variability changes when the family changes.
 */
export const TIME_KINDS = ['M', 'D', 'E', 'H'] as const;
export type TimeKind = (typeof TIME_KINDS)[number];

export interface TimeSpec {
  kind: TimeKind;
  mean: number;
  /** Phases of the Erlang family. */
  phases?: number;
  /** Squared coefficient of variation of the hyperexponential family, greater than 1. */
  scv?: number;
}

export const DEFAULT_PHASES = 4;
export const DEFAULT_HYPER_SCV = 4;

/** Squared coefficient of variation Var(T) / E[T]^2. */
export function squaredCv(spec: TimeSpec): number {
  switch (spec.kind) {
    case 'M':
      return 1;
    case 'D':
      return 0;
    case 'E':
      return 1 / (spec.phases ?? DEFAULT_PHASES);
    case 'H':
      return spec.scv ?? DEFAULT_HYPER_SCV;
  }
}

export function timeVariance(spec: TimeSpec): number {
  return squaredCv(spec) * spec.mean * spec.mean;
}

/**
 * Balanced-means two-phase hyperexponential with the given mean and squared
 * coefficient of variation: each phase contributes half of the mean.
 */
export function hyperexponentialPhases(
  mean: number,
  scv: number,
): { p: number; rate1: number; rate2: number } {
  const p = 0.5 * (1 + Math.sqrt((scv - 1) / (scv + 1)));
  return { p, rate1: (2 * p) / mean, rate2: (2 * (1 - p)) / mean };
}

export function sampleTime(spec: TimeSpec, random: Random): number {
  switch (spec.kind) {
    case 'M':
      return random.exponential(1 / spec.mean);
    case 'D':
      return spec.mean;
    case 'E': {
      const k = spec.phases ?? DEFAULT_PHASES;
      return random.gamma(k, k / spec.mean);
    }
    case 'H': {
      const { p, rate1, rate2 } = hyperexponentialPhases(spec.mean, spec.scv ?? DEFAULT_HYPER_SCV);
      return random.exponential(random.bernoulli(p) ? rate1 : rate2);
    }
  }
}

/** Kendall letter with its parameter, as written in the notation (E4, H2). */
export function kendallLetter(spec: TimeSpec): string {
  switch (spec.kind) {
    case 'E':
      return `E_{${spec.phases ?? DEFAULT_PHASES}}`;
    case 'H':
      return 'H_2';
    default:
      return spec.kind;
  }
}

export const TIME_KIND_LABELS: Record<TimeKind, string> = {
  M: 'M: exponencial',
  D: 'D: determinista',
  E: 'E: Erlang',
  H: 'H: hiperexponencial',
};
