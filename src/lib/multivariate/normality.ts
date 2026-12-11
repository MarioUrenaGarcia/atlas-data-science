import { chiSquare, normal } from '../distributions/continuous.ts';
import { inverse, multiplyVector, type Matrix } from '../linalg/index.ts';
import { centerData, covarianceMatrix, type DataMatrix } from './descriptive.ts';

export interface MardiaResult {
  /** Multivariate skewness b_{1,p} and kurtosis b_{2,p}. */
  skewness: number;
  kurtosis: number;
  /** n b_{1,p} / 6, approximately chi-square with p(p+1)(p+2)/6 degrees of freedom under normality. */
  skewnessStatistic: number;
  skewnessDf: number;
  skewnessPValue: number;
  /** (b_{2,p} - p(p+2)) / sqrt(8p(p+2)/n), approximately standard normal under normality. */
  kurtosisStatistic: number;
  kurtosisPValue: number;
}

/**
 * Mardia's tests of multivariate normality. With m_ij = (x_i - x̄)ᵀ S^{-1}
 * (x_j - x̄), using the divisor-n covariance, skewness is b_{1,p} = (1/n²)
 * Σ_i Σ_j m_ij³ and kurtosis is b_{2,p} = (1/n) Σ_i m_ii², whose normal value
 * is p(p+2).
 */
export function mardiaTest(data: DataMatrix): MardiaResult {
  const n = data.length;
  const p = data[0]?.length ?? 0;
  const centered = centerData(data);
  const s = covarianceMatrix(data, false);
  const inv: Matrix = inverse(s) ?? s;
  const transformed = centered.map((row) => multiplyVector(inv, row));
  let skew = 0;
  let kurt = 0;
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const mij = (centered[i] ?? []).reduce(
        (sum, value, k) => sum + value * (transformed[j]?.[k] ?? 0),
        0,
      );
      skew += mij ** 3;
      if (i === j) kurt += mij * mij;
    }
  }
  const skewness = skew / (n * n);
  const kurtosis = kurt / n;
  const skewnessDf = (p * (p + 1) * (p + 2)) / 6;
  const skewnessStatistic = (n * skewness) / 6;
  const kurtosisStatistic = (kurtosis - p * (p + 2)) / Math.sqrt((8 * p * (p + 2)) / n);
  return {
    skewness,
    kurtosis,
    skewnessStatistic,
    skewnessDf,
    skewnessPValue: 1 - chiSquare(skewnessDf).cdf(skewnessStatistic),
    kurtosisStatistic,
    kurtosisPValue: 2 * (1 - normal(0, 1).cdf(Math.abs(kurtosisStatistic))),
  };
}

/**
 * Squared Mahalanobis distances of each observation to the sample mean, the
 * ingredients of the chi-square Q-Q plot: under normality they are roughly
 * chi-square with p degrees of freedom.
 */
export function mahalanobisDistances(data: DataMatrix): number[] {
  const centered = centerData(data);
  const inv = inverse(covarianceMatrix(data));
  if (!inv) return centered.map(() => Number.NaN);
  return centered.map((row) => {
    const t = multiplyVector(inv, row);
    return row.reduce((sum, value, k) => sum + value * (t[k] ?? 0), 0);
  });
}

/** Chi-square quantiles for a Q-Q plot of n squared distances in p dimensions, at (i - 1/2)/n. */
export function chiSquareQuantiles(n: number, p: number): number[] {
  const dist = chiSquare(p);
  return Array.from({ length: n }, (_, i) => dist.quantile((i + 0.5) / n));
}
