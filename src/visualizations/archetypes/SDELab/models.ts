import type { Sde } from '../../../lib/stochastic/sde.ts';
import type { SdeModelId } from './schema.ts';

/** Parameters fixed by the scenario of each model; sigma and X_0 come from the controls. */
export const GBM_MU = 0.3;
export const OU_THETA = 1.5;
export const OU_MEAN = 0;

export interface ModelSpec {
  label: string;
  tex: string;
  sde: Sde;
  /** Exact mean and variance at time t from x0, when known. */
  moments: ((x0: number, t: number) => { mean: number; variance: number }) | null;
}

/**
 * The three models of the SDE views: geometric Brownian motion (multiplicative
 * noise, explicit solution), Ornstein-Uhlenbeck (pull toward a mean, Gaussian)
 * and a double well (drift X - X^3 with two stable points), whose density
 * splits into two bumps.
 */
export function modelSpec(id: SdeModelId, sigma: number): ModelSpec {
  switch (id) {
    case 'geometrico':
      return {
        label: 'Browniano geométrico',
        tex: `dX_t = ${GBM_MU} X_t\\, dt + ${sigma} X_t\\, dW_t`,
        sde: {
          drift: (x) => GBM_MU * x,
          diffusion: (x) => sigma * x,
          diffusionDerivative: () => sigma,
        },
        moments: (x0, t) => ({
          mean: x0 * Math.exp(GBM_MU * t),
          variance: x0 * x0 * Math.exp(2 * GBM_MU * t) * (Math.exp(sigma * sigma * t) - 1),
        }),
      };
    case 'ornstein-uhlenbeck':
      return {
        label: 'Ornstein-Uhlenbeck',
        tex: `dX_t = ${OU_THETA}\\,(${OU_MEAN} - X_t)\\, dt + ${sigma}\\, dW_t`,
        sde: {
          drift: (x) => OU_THETA * (OU_MEAN - x),
          diffusion: () => sigma,
          diffusionDerivative: () => 0,
        },
        moments: (x0, t) => ({
          mean: OU_MEAN + (x0 - OU_MEAN) * Math.exp(-OU_THETA * t),
          variance: (sigma * sigma * (1 - Math.exp(-2 * OU_THETA * t))) / (2 * OU_THETA),
        }),
      };
    case 'doble-pozo':
      return {
        label: 'Doble pozo',
        tex: `dX_t = (X_t - X_t^3)\\, dt + ${sigma}\\, dW_t`,
        sde: {
          drift: (x) => x - x * x * x,
          diffusion: () => sigma,
          diffusionDerivative: () => 0,
        },
        moments: null,
      };
  }
}

export const MODEL_LABELS: Record<SdeModelId, string> = {
  geometrico: 'Browniano geométrico (ruido multiplicativo)',
  'ornstein-uhlenbeck': 'Ornstein-Uhlenbeck (reversión a la media)',
  'doble-pozo': 'Doble pozo (dos estados estables)',
};
