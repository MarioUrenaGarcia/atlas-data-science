import type { ToyProcessId } from '../../../lib/stochastic/examples.ts';

export const TOY_LABELS: Record<ToyProcessId, string> = {
  markov: 'Cadena de Markov del clima',
  poisson: 'Proceso de Poisson',
  ar1: 'Proceso AR(1)',
  browniano: 'Movimiento browniano',
  caminata: 'Caminata aleatoria simple',
};

/** Index set T and state space S of each example, in words and in LaTeX. */
export const TOY_SETS: Record<ToyProcessId, { index: string; state: string; tex: string }> = {
  markov: {
    index: 'discreto: T = {0, 1, 2, ...}',
    state: 'discreto: S = {soleado, nublado, lluvioso}',
    tex: 'T = \\{0, 1, 2, \\dots\\},\\; S = \\{0, 1, 2\\}',
  },
  poisson: {
    index: 'continuo: T = [0, ∞)',
    state: 'discreto: S = {0, 1, 2, ...}',
    tex: 'T = [0, \\infty),\\; S = \\{0, 1, 2, \\dots\\}',
  },
  ar1: {
    index: 'discreto: T = {0, 1, 2, ...}',
    state: 'continuo: S = ℝ',
    tex: 'T = \\{0, 1, 2, \\dots\\},\\; S = \\mathbb{R}',
  },
  browniano: {
    index: 'continuo: T = [0, ∞)',
    state: 'continuo: S = ℝ',
    tex: 'T = [0, \\infty),\\; S = \\mathbb{R}',
  },
  caminata: {
    index: 'discreto: T = {0, 1, 2, ...}',
    state: 'discreto: S = ℤ',
    tex: 'T = \\{0, 1, 2, \\dots\\},\\; S = \\mathbb{Z}',
  },
};

export const WEATHER_STATES = ['soleado', 'nublado', 'lluvioso'] as const;

/** Symbol used for time in each example: n for discrete time, t for continuous time. */
export function timeSymbol(discreteTime: boolean): string {
  return discreteTime ? 'n' : 't';
}
