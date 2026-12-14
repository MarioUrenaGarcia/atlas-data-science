import type { Matrix } from '../../../lib/linalg/index.ts';
import { impulseResponse, varianceDecomposition } from '../../../lib/timeseries/index.ts';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { matrixParameters, swapVariables, unswap, var1Spec } from './varModels.ts';

export type Ordering = '12' | '21';

/** Matrix, innovation correlation and Cholesky ordering controls shared by the shock views. */
export function shockParameters(a: Matrix, rho: number, ordering: Ordering): ParameterDefinition[] {
  return [
    ...matrixParameters(a),
    {
      type: 'number',
      key: 'rho',
      label: 'Correlación de las innovaciones',
      min: -0.9,
      max: 0.9,
      step: 0.05,
      default: rho,
      symbol: 'ρ',
      digits: 2,
    },
    {
      type: 'select',
      key: 'orden',
      label: 'Orden de Cholesky',
      options: [
        { value: '12', label: 'primero y₁, después y₂' },
        { value: '21', label: 'primero y₂, después y₁' },
      ],
      default: ordering,
    },
  ];
}

/**
 * Orthogonalized responses Theta_h (entry [i][j]: variable i to shock j) for
 * the chosen ordering, returned in the original variable order.
 */
export function orderedResponses(
  a: Matrix,
  rho: number,
  ordering: Ordering,
  horizon: number,
): Matrix[] {
  const spec = var1Spec(a, rho);
  return ordering === '12'
    ? impulseResponse(spec, horizon)
    : impulseResponse(swapVariables(spec), horizon).map(unswap);
}

/** Variance decomposition result[h][i][j] in the original variable order. */
export function orderedDecomposition(
  a: Matrix,
  rho: number,
  ordering: Ordering,
  horizon: number,
): Matrix[] {
  const spec = var1Spec(a, rho);
  return ordering === '12'
    ? varianceDecomposition(spec, horizon)
    : varianceDecomposition(swapVariables(spec), horizon).map(unswap);
}
