import type { Matrix } from '../../../lib/linalg/index.ts';
import type { Complex, VarSpec } from '../../../lib/timeseries/index.ts';
import type { ParameterDefinition } from '../../core/parameters.ts';

/** Sliders for the four entries of a 2 x 2 VAR(1) matrix; a_ij is the effect of series j on series i. */
export function matrixParameters(a: Matrix, symbol = 'a'): ParameterDefinition[] {
  const entries: [number, number, string][] = [
    [0, 0, 'Efecto de y₁ sobre y₁'],
    [0, 1, 'Efecto de y₂ sobre y₁'],
    [1, 0, 'Efecto de y₁ sobre y₂'],
    [1, 1, 'Efecto de y₂ sobre y₂'],
  ];
  return entries.map(([i, j, label]) => ({
    type: 'number',
    key: `a${i + 1}${j + 1}`,
    label,
    min: -0.95,
    max: 0.95,
    step: 0.05,
    default: a[i]?.[j] ?? 0,
    symbol: `${symbol}${['₁₁', '₁₂', '₂₁', '₂₂'][i * 2 + j]}`,
    digits: 2,
  }));
}

/** Reads the 2 x 2 matrix back from the parameter values. */
export function matrixFromValues(values: Record<string, unknown>): Matrix {
  return [
    [Number(values.a11), Number(values.a12)],
    [Number(values.a21), Number(values.a22)],
  ];
}

/** Eigenvalues of a 2 x 2 matrix from its trace and determinant. */
export function eigenvalues2(a: Matrix): Complex[] {
  const tr = (a[0]?.[0] ?? 0) + (a[1]?.[1] ?? 0);
  const det = (a[0]?.[0] ?? 0) * (a[1]?.[1] ?? 0) - (a[0]?.[1] ?? 0) * (a[1]?.[0] ?? 0);
  const disc = (tr * tr) / 4 - det;
  if (disc >= 0) {
    const r = Math.sqrt(disc);
    return [
      { re: tr / 2 + r, im: 0 },
      { re: tr / 2 - r, im: 0 },
    ];
  }
  const r = Math.sqrt(-disc);
  return [
    { re: tr / 2, im: r },
    { re: tr / 2, im: -r },
  ];
}

/** Two-variable VAR(1) with innovation correlation rho and unit variances. */
export function var1Spec(a: Matrix, rho = 0): VarSpec {
  return {
    coefficients: [a],
    constant: [0, 0],
    sigma: [
      [1, rho],
      [rho, 1],
    ],
  };
}

/** The same VAR with the two variables swapped, used to change the Cholesky ordering. */
export function swapVariables(spec: VarSpec): VarSpec {
  const swap = (m: Matrix): Matrix => [
    [m[1]?.[1] ?? 0, m[1]?.[0] ?? 0],
    [m[0]?.[1] ?? 0, m[0]?.[0] ?? 0],
  ];
  return {
    coefficients: spec.coefficients.map(swap),
    constant: [spec.constant[1] ?? 0, spec.constant[0] ?? 0],
    sigma: swap(spec.sigma),
  };
}

/** Swaps rows and columns of a 2 x 2 result back to the original variable order. */
export function unswap(m: Matrix): Matrix {
  return [
    [m[1]?.[1] ?? 0, m[1]?.[0] ?? 0],
    [m[0]?.[1] ?? 0, m[0]?.[0] ?? 0],
  ];
}

export function maxModulus(values: readonly Complex[]): number {
  return Math.max(0, ...values.map((z) => Math.hypot(z.re, z.im)));
}
