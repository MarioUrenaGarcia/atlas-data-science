import { ols } from './unitRoot.ts';

export interface SimpleRegression {
  intercept: number;
  slope: number;
  /** Standard error of the slope. */
  slopeSe: number;
  residuals: number[];
}

function simpleOls(y: readonly number[], x: readonly number[]): SimpleRegression | null {
  const fit = ols(
    x.map((v) => [1, v]),
    y,
  );
  if (!fit) return null;
  return {
    intercept: fit.coefficients[0] ?? 0,
    slope: fit.coefficients[1] ?? 0,
    slopeSe: fit.standardErrors[1] ?? Number.NaN,
    residuals: fit.residuals,
  };
}

export interface ArErrorRegression {
  ols: SimpleRegression;
  /** Regression of y on x with AR(1) errors, estimated by iterated Cochrane-Orcutt. */
  arError: SimpleRegression;
  /** Estimated autocorrelation of the errors. */
  rho: number;
  /** Errors eta_t = y_t - b0 - b1 x_t of the AR(1)-error fit. */
  eta: number[];
}

/**
 * Regression y_t = b0 + b1 x_t + eta_t with eta_t = rho eta_{t-1} + e_t:
 * ordinary least squares, then Cochrane-Orcutt iterations that estimate rho
 * from the residuals and refit on quasi-differences y_t - rho y_{t-1}.
 */
export function regressionWithArErrors(
  y: readonly number[],
  x: readonly number[],
  iterations = 20,
): ArErrorRegression | null {
  const first = simpleOls(y, x);
  if (!first) return null;
  let b0 = first.intercept;
  let b1 = first.slope;
  let rho = 0;
  let fit: SimpleRegression | null = first;
  for (let it = 0; it < iterations; it += 1) {
    const eta = y.map((v, t) => v - b0 - b1 * (x[t] ?? 0));
    let num = 0;
    let den = 0;
    for (let t = 1; t < eta.length; t += 1) {
      num += (eta[t] ?? 0) * (eta[t - 1] ?? 0);
      den += (eta[t - 1] ?? 0) ** 2;
    }
    rho = den === 0 ? 0 : num / den;
    const ys = y.slice(1).map((v, t) => v - rho * (y[t] ?? 0));
    const xs = x.slice(1).map((v, t) => v - rho * (x[t] ?? 0));
    fit = simpleOls(ys, xs);
    if (!fit) return null;
    b0 = fit.intercept / (1 - rho);
    b1 = fit.slope;
  }
  return {
    ols: first,
    arError: {
      intercept: b0,
      slope: b1,
      slopeSe: fit?.slopeSe ?? Number.NaN,
      residuals: fit?.residuals ?? [],
    },
    rho,
    eta: y.map((v, t) => v - b0 - b1 * (x[t] ?? 0)),
  };
}

/** Impulse response weights v_j of omega B^b / (1 - delta B): zero before b, then omega delta^(j - b). */
export function transferWeights(
  omega: number,
  delta: number,
  delay: number,
  count: number,
): number[] {
  return Array.from({ length: count }, (_, j) => (j < delay ? 0 : omega * delta ** (j - delay)));
}
