import { standardNormalCdf } from '../distributions/special.ts';
import { eigenSymmetric, inverse, multiply, multiplyVector, transpose, type Matrix, type Vector } from '../linalg/index.ts';
import { designMatrix, ols } from './linear.ts';

/** Check loss rho_tau(r) = r (tau - 1{r < 0}) of quantile regression. */
export function checkLoss(residual: number, tau: number): number {
  return residual * (tau - (residual < 0 ? 1 : 0));
}

/**
 * Quantile regression of order tau by iteratively reweighted least
 * squares on the check loss: each residual gets weight
 * |tau - 1{r < 0}| / max(|r|, eps), which makes the weighted squared loss
 * agree with the check loss at the current fit. The small eps keeps the
 * weights finite at points the line passes through.
 */
export function quantileRegression(x: Matrix, y: readonly number[], tau: number, iterations = 300, eps = 1e-6): Vector {
  let beta = ols(x, y, false)?.coefficients ?? Array.from({ length: x[0]?.length ?? 0 }, () => 0);
  for (let k = 0; k < iterations; k += 1) {
    const weights = y.map((v, i) => {
      const r = v - (x[i] ?? []).reduce((s, value, j) => s + value * (beta[j] ?? 0), 0);
      return (r < 0 ? 1 - tau : tau) / Math.max(Math.abs(r), eps);
    });
    const root = weights.map(Math.sqrt);
    const next = ols(
      x.map((row, i) => row.map((v) => v * (root[i] ?? 0))),
      y.map((v, i) => v * (root[i] ?? 0)),
      false,
    )?.coefficients;
    if (!next) break;
    const change = Math.max(...next.map((b, j) => Math.abs(b - (beta[j] ?? 0))));
    beta = next;
    if (change < 1e-10) break;
  }
  return beta;
}

/**
 * Nonlinear least squares by Levenberg-Marquardt: Gauss-Newton steps
 * (J^T J + mu diag(J^T J)) d = J^T r with a damping mu that grows when a
 * step fails and shrinks when it succeeds. The Jacobian is taken by
 * central differences, enough for the smooth models of the Atlas.
 */
export function levenbergMarquardt(
  model: (x: number, theta: readonly number[]) => number,
  x: readonly number[],
  y: readonly number[],
  start: readonly number[],
  maxIterations = 200,
): { theta: number[]; rss: number; iterations: number; path: number[][] } {
  let theta = [...start];
  const rssOf = (t: readonly number[]) => y.reduce((s, v, i) => s + (v - model(x[i] ?? 0, t)) ** 2, 0);
  let rss = rssOf(theta);
  let mu = 1e-3;
  const path = [[...theta]];
  let iterations = 0;
  for (; iterations < maxIterations; iterations += 1) {
    const jacobian = x.map((xi) =>
      theta.map((_, j) => {
        const h = 1e-6 * Math.max(1, Math.abs(theta[j] ?? 0));
        const up = theta.map((t, k) => (k === j ? t + h : t));
        const down = theta.map((t, k) => (k === j ? t - h : t));
        return (model(xi, up) - model(xi, down)) / (2 * h);
      }),
    );
    const residuals = y.map((v, i) => v - model(x[i] ?? 0, theta));
    const jt = transpose(jacobian);
    const jtj = multiply(jt, jacobian);
    const gradient = multiplyVector(jt, residuals);
    let improved = false;
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const damped = jtj.map((row, a) => row.map((v, b) => (a === b ? v * (1 + mu) : v)));
      const inv = inverse(damped);
      if (!inv) {
        mu *= 10;
        continue;
      }
      const step = multiplyVector(inv, gradient);
      const candidate = theta.map((t, j) => t + (step[j] ?? 0));
      const candidateRss = rssOf(candidate);
      if (candidateRss < rss) {
        const relative = (rss - candidateRss) / Math.max(rss, 1e-300);
        theta = candidate;
        rss = candidateRss;
        mu = Math.max(1e-12, mu / 10);
        improved = true;
        path.push([...theta]);
        if (relative < 1e-14) return { theta, rss, iterations: iterations + 1, path };
        break;
      }
      mu *= 10;
    }
    if (!improved) break;
  }
  return { theta, rss, iterations, path };
}

/** Truncated power basis of degree d with the given knots: 1, x, ..., x^d, (x - k)_+^d. */
export function truncatedPowerBasis(x: number, knots: readonly number[], degree = 3): number[] {
  const powers = Array.from({ length: degree + 1 }, (_, k) => x ** k);
  return [...powers, ...knots.map((k) => Math.max(0, x - k) ** degree)];
}

/**
 * Natural cubic spline basis (Hastie, Tibshirani and Friedman, 5.4):
 * linear beyond the boundary knots, which tames the wild extrapolation of
 * an ordinary cubic spline.
 */
export function naturalSplineBasis(x: number, knots: readonly number[]): number[] {
  const k = knots.length;
  const last = knots[k - 1] ?? 0;
  const d = (j: number) => {
    const kj = knots[j] ?? 0;
    return (Math.max(0, x - kj) ** 3 - Math.max(0, x - last) ** 3) / (last - kj);
  };
  const dLast = d(k - 2);
  return [1, x, ...Array.from({ length: k - 2 }, (_, j) => d(j) - dLast)];
}

/** Cox-de Boor recursion for the B-spline basis of a given degree on an extended knot vector. */
export function bSplineBasis(x: number, knots: readonly number[], degree: number): number[] {
  const count = knots.length - degree - 1;
  let values: number[] = Array.from({ length: knots.length - 1 }, (_, i) => {
    const left = knots[i] ?? 0;
    const right = knots[i + 1] ?? 0;
    const lastInterval = i === knots.length - degree - 2 && x === knots[knots.length - 1];
    return (x >= left && x < right) || (lastInterval && right > left) ? 1 : 0;
  });
  for (let d = 1; d <= degree; d += 1) {
    values = Array.from({ length: knots.length - d - 1 }, (_, i) => {
      const a = (knots[i + d] ?? 0) - (knots[i] ?? 0);
      const b = (knots[i + d + 1] ?? 0) - (knots[i + 1] ?? 0);
      const left = a > 0 ? ((x - (knots[i] ?? 0)) / a) * (values[i] ?? 0) : 0;
      const right = b > 0 ? (((knots[i + d + 1] ?? 0) - x) / b) * (values[i + 1] ?? 0) : 0;
      return left + right;
    });
  }
  return values.slice(0, count);
}

/** Clamped knot vector: boundary knots repeated degree + 1 times around equally spaced interior knots. */
export function clampedKnots(min: number, max: number, interior: number, degree = 3): number[] {
  const inner = Array.from({ length: interior }, (_, i) => min + ((i + 1) * (max - min)) / (interior + 1));
  return [...Array.from({ length: degree + 1 }, () => min), ...inner, ...Array.from({ length: degree + 1 }, () => max)];
}

/**
 * Penalized B-spline smoother (P-spline): many cubic B-splines with a
 * second difference penalty lambda ||D2 a||^2 on adjacent coefficients.
 * It behaves like a smoothing spline; lambda trades closeness to the data
 * for roughness, and the trace of the smoother matrix gives the effective
 * degrees of freedom.
 */
export function penalizedSpline(
  x: readonly number[],
  y: readonly number[],
  lambda: number,
  interior = 20,
): { coefficients: Vector; predict: (t: number) => number; effectiveDf: number; fitted: Vector } {
  const min = Math.min(...x);
  const max = Math.max(...x);
  const knots = clampedKnots(min, max, interior);
  const basis = x.map((v) => bSplineBasis(v, knots, 3));
  const m = basis[0]?.length ?? 0;
  const penalty: Matrix = Array.from({ length: m }, () => Array.from({ length: m }, () => 0));
  for (let i = 0; i + 2 < m; i += 1) {
    const d = [1, -2, 1];
    for (let a = 0; a < 3; a += 1) for (let b = 0; b < 3; b += 1) (penalty[i + a] as number[])[i + b] = (penalty[i + a]?.[i + b] ?? 0) + (d[a] ?? 0) * (d[b] ?? 0);
  }
  const bt = transpose(basis);
  const gram = multiply(bt, basis);
  const lhs = gram.map((row, a) => row.map((v, b) => v + lambda * (penalty[a]?.[b] ?? 0)));
  const inv = inverse(lhs) ?? lhs.map((row, a) => row.map((_, b) => (a === b ? 1 : 0)));
  const coefficients = multiplyVector(inv, multiplyVector(bt, [...y]));
  // tr(B (B^T B + lambda P)^(-1) B^T) = tr((B^T B + lambda P)^(-1) B^T B), an m by m product instead of n by n.
  const hatTrace = multiply(inv, gram).reduce((s, row, i) => s + (row[i] ?? 0), 0);
  const predict = (t: number) => bSplineBasis(Math.min(max, Math.max(min, t)), knots, 3).reduce((s, v, j) => s + v * (coefficients[j] ?? 0), 0);
  return { coefficients, predict, effectiveDf: hatTrace, fitted: x.map(predict) };
}

/**
 * Additive model y = a + f1(x1) + f2(x2) by backfitting: each smooth is
 * refitted to the partial residuals of the others until they settle.
 * Every f_j is centered so the intercept carries the mean.
 */
export function backfitGam(
  columns: readonly (readonly number[])[],
  y: readonly number[],
  lambda: number,
  rounds = 30,
): { intercept: number; components: Vector[]; fitted: Vector } {
  const n = y.length;
  const intercept = y.reduce((s, v) => s + v, 0) / n;
  const components: Vector[] = columns.map(() => Array.from({ length: n }, () => 0));
  for (let round = 0; round < rounds; round += 1) {
    columns.forEach((column, j) => {
      const partial = y.map((v, i) => v - intercept - components.reduce((s, c, k) => (k === j ? s : s + (c[i] ?? 0)), 0));
      const smooth = penalizedSpline(column, partial, lambda, 12).fitted;
      const center = smooth.reduce((s, v) => s + v, 0) / n;
      components[j] = smooth.map((v) => v - center);
    });
  }
  return { intercept, components, fitted: y.map((_, i) => intercept + components.reduce((s, c) => s + (c[i] ?? 0), 0)) };
}

export interface HingeTerm {
  variable: number;
  knot: number;
  /** +1 for max(0, x - knot), -1 for max(0, knot - x). */
  sign: 1 | -1;
}

/**
 * Forward pass of MARS for additive hinge terms: at each step the pair of
 * mirrored hinges at the knot and variable that most reduce the residual
 * sum of squares is added. Knots are tried at the observed values.
 */
export function marsForward(columns: readonly (readonly number[])[], y: readonly number[], maxPairs: number): { terms: HingeTerm[]; rss: number[]; coefficients: Vector } {
  const terms: HingeTerm[] = [];
  const rssPath: number[] = [];
  const hinge = (t: HingeTerm, i: number) => Math.max(0, t.sign * ((columns[t.variable]?.[i] ?? 0) - t.knot));
  const fitTerms = (candidate: HingeTerm[]) => ols(designMatrix(candidate.map((t) => y.map((_, i) => hinge(t, i)))), y);
  for (let pair = 0; pair < maxPairs; pair += 1) {
    let best: { terms: HingeTerm[]; rss: number } | null = null;
    columns.forEach((column, variable) => {
      const knots = [...new Set(column)].sort((a, b) => a - b).slice(1, -1);
      for (const knot of knots) {
        const candidate: HingeTerm[] = [...terms, { variable, knot, sign: 1 }, { variable, knot, sign: -1 }];
        const fit = fitTerms(candidate);
        if (fit && (!best || fit.rss < best.rss)) best = { terms: candidate, rss: fit.rss };
      }
    });
    if (!best) break;
    const chosen: { terms: HingeTerm[]; rss: number } = best;
    terms.splice(0, terms.length, ...chosen.terms);
    rssPath.push(chosen.rss);
  }
  return { terms, rss: rssPath, coefficients: fitTerms(terms)?.coefficients ?? [] };
}

/**
 * Deming regression with error variance ratio delta = var(e_y) / var(e_x);
 * delta = 1 is orthogonal (total least squares) regression, which
 * minimizes perpendicular distances.
 */
export function demingRegression(x: readonly number[], y: readonly number[], delta = 1): { intercept: number; slope: number } {
  const n = x.length;
  const mx = x.reduce((s, v) => s + v, 0) / n;
  const my = y.reduce((s, v) => s + v, 0) / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  x.forEach((v, i) => {
    sxx += (v - mx) ** 2;
    syy += ((y[i] ?? 0) - my) ** 2;
    sxy += (v - mx) * ((y[i] ?? 0) - my);
  });
  const slope = (syy - delta * sxx + Math.sqrt((syy - delta * sxx) ** 2 + 4 * delta * sxy * sxy)) / (2 * sxy);
  return { intercept: my - slope * mx, slope };
}

/** Total least squares line through the principal axis of the centered points. */
export function totalLeastSquares(x: readonly number[], y: readonly number[]): { intercept: number; slope: number } {
  const n = x.length;
  const mx = x.reduce((s, v) => s + v, 0) / n;
  const my = y.reduce((s, v) => s + v, 0) / n;
  const c = [
    [x.reduce((s, v) => s + (v - mx) ** 2, 0), x.reduce((s, v, i) => s + (v - mx) * ((y[i] ?? 0) - my), 0)],
    [x.reduce((s, v, i) => s + (v - mx) * ((y[i] ?? 0) - my), 0), y.reduce((s, v) => s + (v - my) ** 2, 0)],
  ];
  const eig = eigenSymmetric(c);
  const top = eig.values.indexOf(Math.max(...eig.values));
  const vx = eig.vectors[0]?.[top] ?? 1;
  const vy = eig.vectors[1]?.[top] ?? 0;
  const slope = vy / vx;
  return { intercept: my - slope * mx, slope };
}

/**
 * Tobit model for a response censored from below at `lower`: observed
 * values contribute the normal density and censored ones the probability
 * of falling below the limit. Fitted by gradient ascent in (b0, b1, log s).
 */
export function tobit(x: readonly number[], y: readonly number[], lower: number, steps = 6000, rate = 0.02): { intercept: number; slope: number; sigma: number } {
  const ols1 = ols(designMatrix([x]), y);
  let b0 = ols1?.coefficients[0] ?? 0;
  let b1 = ols1?.coefficients[1] ?? 0;
  let logSigma = Math.log(Math.sqrt(ols1?.sigma2 ?? 1));
  const density = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
  for (let t = 0; t < steps; t += 1) {
    const sigma = Math.exp(logSigma);
    let g0 = 0;
    let g1 = 0;
    let gs = 0;
    x.forEach((xi, i) => {
      const mu = b0 + b1 * xi;
      if ((y[i] ?? 0) <= lower) {
        const z = (lower - mu) / sigma;
        const ratio = density(z) / Math.max(1e-300, standardNormalCdf(z));
        g0 += -ratio / sigma;
        g1 += (-ratio * xi) / sigma;
        gs += -ratio * z;
      } else {
        const z = ((y[i] ?? 0) - mu) / sigma;
        g0 += z / sigma;
        g1 += (z * xi) / sigma;
        gs += z * z - 1;
      }
    });
    b0 += (rate * g0) / x.length;
    b1 += (rate * g1) / x.length;
    logSigma += (rate * gs) / x.length;
  }
  return { intercept: b0, slope: b1, sigma: Math.exp(logSigma) };
}

/**
 * Beta regression with logit link for the mean and a common precision
 * phi: y ~ Beta(mu phi, (1 - mu) phi). Fitted by gradient ascent; the
 * digamma function enters the score of the beta log likelihood.
 */
export function betaRegression(x: readonly number[], y: readonly number[], steps = 6000, rate = 0.05): { intercept: number; slope: number; phi: number } {
  const digamma = (v: number) => {
    let result = 0;
    let z = v;
    while (z < 6) {
      result -= 1 / z;
      z += 1;
    }
    const f = 1 / (z * z);
    return result + Math.log(z) - 0.5 / z - f * (1 / 12 - f * (1 / 120 - f / 252));
  };
  const logitY = y.map((v) => Math.log(v / (1 - v)));
  const start = ols(designMatrix([x]), logitY);
  let b0 = start?.coefficients[0] ?? 0;
  let b1 = start?.coefficients[1] ?? 0;
  let logPhi = Math.log(10);
  for (let t = 0; t < steps; t += 1) {
    const phi = Math.exp(logPhi);
    let g0 = 0;
    let g1 = 0;
    let gp = 0;
    x.forEach((xi, i) => {
      const eta = b0 + b1 * xi;
      const mu = 1 / (1 + Math.exp(-eta));
      const yi = y[i] ?? 0.5;
      const ystar = Math.log(yi / (1 - yi));
      const mustar = digamma(mu * phi) - digamma((1 - mu) * phi);
      const dEta = phi * (ystar - mustar) * mu * (1 - mu);
      g0 += dEta;
      g1 += dEta * xi;
      gp +=
        phi *
        (mu * (ystar - mustar) + Math.log(1 - yi) - digamma((1 - mu) * phi) + digamma(phi));
    });
    b0 += (rate * g0) / x.length;
    b1 += (rate * g1) / x.length;
    logPhi += (rate * gp) / x.length / 10;
  }
  return { intercept: b0, slope: b1, phi: Math.exp(logPhi) };
}

/**
 * Principal components regression: regress y on the first k principal
 * component scores of the centered predictors and map the coefficients
 * back to the predictors.
 */
export function principalComponentsRegression(columns: readonly (readonly number[])[], y: readonly number[], k: number): { coefficients: Vector; intercept: number; explainedVariance: number[] } {
  const n = y.length;
  const means = columns.map((c) => c.reduce((s, v) => s + v, 0) / n);
  const centered = Array.from({ length: n }, (_, i) => columns.map((c, j) => (c[i] ?? 0) - (means[j] ?? 0)));
  const covariance = multiply(transpose(centered), centered).map((row) => row.map((v) => v / (n - 1)));
  const eig = eigenSymmetric(covariance);
  const order = eig.values.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
  const loadings = order.slice(0, k).map((i) => eig.vectors.map((row) => row[i] ?? 0));
  const scores = centered.map((row) => loadings.map((l) => row.reduce((s, v, j) => s + v * (l[j] ?? 0), 0)));
  const yMean = y.reduce((s, v) => s + v, 0) / n;
  const fit = ols(scores, y.map((v) => v - yMean), false);
  const gamma = fit?.coefficients ?? [];
  const coefficients = columns.map((_, j) => loadings.reduce((s, l, c) => s + (l[j] ?? 0) * (gamma[c] ?? 0), 0));
  const totalVariance = eig.values.reduce((s, v) => s + v, 0);
  return {
    coefficients,
    intercept: yMean - coefficients.reduce((s, b, j) => s + b * (means[j] ?? 0), 0),
    explainedVariance: order.map((i) => (eig.values[i] ?? 0) / totalVariance),
  };
}

/**
 * Partial least squares by NIPALS for one response: each component is the
 * direction of the predictors with the largest covariance with y, then
 * predictors and response are deflated. Unlike principal components it
 * looks at y when building the directions.
 */
export function partialLeastSquares(columns: readonly (readonly number[])[], y: readonly number[], k: number): { coefficients: Vector; intercept: number } {
  const n = y.length;
  const p = columns.length;
  const means = columns.map((c) => c.reduce((s, v) => s + v, 0) / n);
  const yMean = y.reduce((s, v) => s + v, 0) / n;
  let x = Array.from({ length: n }, (_, i) => columns.map((c, j) => (c[i] ?? 0) - (means[j] ?? 0)));
  let r = y.map((v) => v - yMean);
  const weights: Vector[] = [];
  const loadings: Vector[] = [];
  const qs: number[] = [];
  for (let c = 0; c < k; c += 1) {
    let w = Array.from({ length: p }, (_, j) => x.reduce((s, row, i) => s + (row[j] ?? 0) * (r[i] ?? 0), 0));
    const norm = Math.hypot(...w) || 1;
    w = w.map((v) => v / norm);
    const t = x.map((row) => row.reduce((s, v, j) => s + v * (w[j] ?? 0), 0));
    const tt = t.reduce((s, v) => s + v * v, 0) || 1;
    const loading = Array.from({ length: p }, (_, j) => x.reduce((s, row, i) => s + (row[j] ?? 0) * (t[i] ?? 0), 0) / tt);
    const q = r.reduce((s, v, i) => s + v * (t[i] ?? 0), 0) / tt;
    x = x.map((row, i) => row.map((v, j) => v - (t[i] ?? 0) * (loading[j] ?? 0)));
    r = r.map((v, i) => v - q * (t[i] ?? 0));
    weights.push(w);
    loadings.push(loading);
    qs.push(q);
  }
  // b = W (P^T W)^(-1) q.
  const ptw = loadings.map((l) => weights.map((w) => l.reduce((s, v, j) => s + v * (w[j] ?? 0), 0)));
  const inv = inverse(ptw) ?? ptw;
  const middle = multiplyVector(inv, qs);
  const coefficients = Array.from({ length: p }, (_, j) => weights.reduce((s, w, c) => s + (w[j] ?? 0) * (middle[c] ?? 0), 0));
  return { coefficients, intercept: yMean - coefficients.reduce((s, b, j) => s + b * (means[j] ?? 0), 0) };
}
