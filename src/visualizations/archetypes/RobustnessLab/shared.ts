import type { LocationEstimator, ScaleEstimator } from '../../../lib/inference/robustness.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';

export const LOCATION_ESTIMATORS: {
  id: LocationEstimator;
  tex: string;
  label: string;
  color: string;
}[] = [
  { id: 'media', tex: '\\bar{x}', label: 'Media', color: DATA_COLORS.negative },
  {
    id: 'recortada',
    tex: '\\bar{x}_{0.1}',
    label: 'Media recortada al 10 %',
    color: DATA_COLORS.quaternary,
  },
  { id: 'mediana', tex: '\\tilde{x}', label: 'Mediana', color: DATA_COLORS.olive },
  { id: 'huber', tex: '\\hat{\\mu}_H', label: 'Huber (k = 1.345)', color: DATA_COLORS.primary },
  {
    id: 'tukey',
    tex: '\\hat{\\mu}_T',
    label: 'Bicuadrada de Tukey (k = 4.685)',
    color: DATA_COLORS.tertiary,
  },
];

export const SCALE_ESTIMATORS: { id: ScaleEstimator; tex: string; label: string; color: string }[] =
  [
    { id: 'desviacion', tex: 's', label: 'Desviación estándar', color: DATA_COLORS.negative },
    { id: 'ric', tex: '\\text{RIC}/1.349', label: 'RIC / 1.349', color: DATA_COLORS.quaternary },
    { id: 'mad', tex: '1.4826\\,\\text{MAD}', label: '1.4826 × MAD', color: DATA_COLORS.primary },
  ];

export const PACKAGE_MEAN = 10;
export const PACKAGE_SD = 1;

/** Weights of packages in kilograms, rounded to grams. */
export function drawPackages(g: Random, n: number): number[] {
  return Array.from(
    { length: n },
    () => Math.round(g.normal(PACKAGE_MEAN, PACKAGE_SD) * 1000) / 1000,
  );
}

/** Ellipse of level `c2` (squared Mahalanobis radius) of a bivariate gaussian, as polygon points. */
export function ellipsePoints(
  center: readonly [number, number],
  cov: readonly [number, number, number],
  c2: number,
  segments = 80,
): [number, number][] {
  const [a, b, c] = cov;
  // Cholesky factor of [[a, b], [b, c]].
  const l11 = Math.sqrt(a);
  const l21 = b / l11;
  const l22 = Math.sqrt(Math.max(0, c - l21 * l21));
  const r = Math.sqrt(c2);
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = (2 * Math.PI * i) / segments;
    const u = r * Math.cos(t);
    const v = r * Math.sin(t);
    return [center[0] + l11 * u, center[1] + l21 * u + l22 * v];
  });
}

/** 0.975 quantile of chi-square with 2 degrees of freedom: -2 log(0.025). */
export const CHI2_2_975 = -2 * Math.log(0.025);
