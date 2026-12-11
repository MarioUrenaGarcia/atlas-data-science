import { solve, type Matrix, type Vector } from '../linalg/index.ts';

/**
 * Legendre polynomials P_0 ... P_degree at t in [-1, 1]. Fitting in this
 * basis instead of plain powers keeps the normal equations well conditioned
 * up to degree 15 or so, which plain monomials on [0, 1] do not.
 */
export function legendreBasis(t: number, degree: number): number[] {
  const values = [1];
  if (degree >= 1) values.push(t);
  for (let k = 2; k <= degree; k += 1) {
    const previous = values[k - 1] ?? 0;
    const beforePrevious = values[k - 2] ?? 0;
    values.push(((2 * k - 1) * t * previous - (k - 1) * beforePrevious) / k);
  }
  return values;
}

/** Maps x from the interval [a, b] to [-1, 1]. */
export function toUnit(x: number, interval: readonly [number, number]): number {
  return (2 * (x - interval[0])) / (interval[1] - interval[0]) - 1;
}

export interface LinearFit {
  weights: Vector;
  /** Feature map used by the fit. */
  features: (x: number) => number[];
}

export function predict(fit: LinearFit, x: number): number {
  const phi = fit.features(x);
  let total = 0;
  for (let j = 0; j < phi.length; j += 1) total += (phi[j] ?? 0) * (fit.weights[j] ?? 0);
  return total;
}

/**
 * Ridge least squares with the given features: minimizes
 * sum (y_i - w . phi(x_i))^2 + lambda * |w|^2, leaving the intercept
 * (first feature) unpenalized. With p > n features and lambda = 0 the
 * minimum norm interpolating solution w = Phi^T (Phi Phi^T)^{-1} y is
 * returned, the one gradient descent from zero converges to.
 */
export function fitFeatures(
  x: readonly number[],
  y: readonly number[],
  features: (x: number) => number[],
  lambda = 0,
): LinearFit {
  const phi: Matrix = x.map((value) => features(value));
  const n = phi.length;
  const p = phi[0]?.length ?? 0;
  if (p > n && lambda === 0) {
    const gram: Matrix = phi.map((row) =>
      phi.map((other) => row.reduce((s, v, j) => s + v * (other[j] ?? 0), 0)),
    );
    // A jitter far below the data scale keeps the solve defined when two rows coincide.
    for (let i = 0; i < n; i += 1) (gram[i] as number[])[i] = (gram[i]?.[i] ?? 0) + 1e-10;
    const alpha = solve(gram, [...y]) ?? new Array<number>(n).fill(0);
    const weights = new Array<number>(p).fill(0);
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < p; j += 1) weights[j] = (weights[j] ?? 0) + (alpha[i] ?? 0) * (phi[i]?.[j] ?? 0);
    }
    return { weights, features };
  }
  const normal: Matrix = Array.from({ length: p }, (_, a) =>
    Array.from({ length: p }, (_, b) => {
      let total = 0;
      for (let i = 0; i < n; i += 1) total += (phi[i]?.[a] ?? 0) * (phi[i]?.[b] ?? 0);
      return total + (a === b && a > 0 ? lambda : 0) + (a === b ? 1e-12 : 0);
    }),
  );
  const rhs = Array.from({ length: p }, (_, a) => {
    let total = 0;
    for (let i = 0; i < n; i += 1) total += (phi[i]?.[a] ?? 0) * (y[i] ?? 0);
    return total;
  });
  const weights = solve(normal, rhs) ?? new Array<number>(p).fill(0);
  return { weights, features };
}

/** Polynomial of the given degree on the interval, fitted by (ridge) least squares. */
export function fitPolynomial(
  x: readonly number[],
  y: readonly number[],
  degree: number,
  interval: readonly [number, number],
  lambda = 0,
): LinearFit {
  return fitFeatures(x, y, (value) => legendreBasis(toUnit(value, interval), degree), lambda);
}

export function meanSquaredError(
  fit: (x: number) => number,
  x: readonly number[],
  y: readonly number[],
): number {
  if (x.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < x.length; i += 1) total += ((y[i] ?? 0) - fit(x[i] ?? 0)) ** 2;
  return total / x.length;
}

/** k nearest neighbors regression: the mean response of the k closest training points. */
export function knnRegress(
  x: readonly number[],
  y: readonly number[],
  k: number,
): (query: number) => number {
  return (query) => {
    const order = x
      .map((value, index) => ({ d: Math.abs(value - query), index }))
      .sort((a, b) => a.d - b.d || a.index - b.index)
      .slice(0, Math.max(1, Math.min(k, x.length)));
    return order.reduce((s, item) => s + (y[item.index] ?? 0), 0) / Math.max(1, order.length);
  };
}

/**
 * Regression tree of a fixed depth on one input: each split picks the
 * threshold that most reduces the squared error, and leaves predict their mean.
 */
export function regressionTree(
  x: readonly number[],
  y: readonly number[],
  depth: number,
  minLeaf = 1,
): (query: number) => number {
  const pairs = x.map((value, i) => ({ x: value, y: y[i] ?? 0 })).sort((a, b) => a.x - b.x);
  type Node = { value: number } | { threshold: number; left: Node; right: Node };
  const build = (items: { x: number; y: number }[], level: number): Node => {
    const mean = items.reduce((s, p) => s + p.y, 0) / Math.max(1, items.length);
    if (level === 0 || items.length < 2 * minLeaf) return { value: mean };
    let best = { score: Infinity, index: -1 };
    let leftSum = 0;
    let leftSquares = 0;
    const totalSum = items.reduce((s, p) => s + p.y, 0);
    const totalSquares = items.reduce((s, p) => s + p.y * p.y, 0);
    for (let i = 0; i < items.length - 1; i += 1) {
      const value = items[i]?.y ?? 0;
      leftSum += value;
      leftSquares += value * value;
      const nl = i + 1;
      const nr = items.length - nl;
      if (nl < minLeaf || nr < minLeaf || (items[i]?.x ?? 0) === (items[i + 1]?.x ?? 0)) continue;
      const rightSum = totalSum - leftSum;
      const score =
        leftSquares - (leftSum * leftSum) / nl + (totalSquares - leftSquares) - (rightSum * rightSum) / nr;
      if (score < best.score) best = { score, index: i };
    }
    if (best.index < 0) return { value: mean };
    const threshold = ((items[best.index]?.x ?? 0) + (items[best.index + 1]?.x ?? 0)) / 2;
    return {
      threshold,
      left: build(items.slice(0, best.index + 1), level - 1),
      right: build(items.slice(best.index + 1), level - 1),
    };
  };
  const root = build(pairs, depth);
  return (query) => {
    let node = root;
    while ('threshold' in node) node = query < node.threshold ? node.left : node.right;
    return node.value;
  };
}

export interface WeakFeatureProblem {
  /** Rows of D standard normal features. */
  trainX: number[][];
  trainY: number[];
  testX: number[][];
  testY: number[];
}

/**
 * Linear data with D standard normal features and coefficients that decay
 * as j^(-decay), so every feature carries some signal but the first ones
 * carry more. Fitting only the first p features by minimum norm least
 * squares reproduces double descent as p crosses n.
 */
export function weakFeatureProblem(
  random: { normal: (mean?: number, sd?: number) => number },
  dimension: number,
  n: number,
  testSize: number,
  decay: number,
  sigma: number,
): WeakFeatureProblem {
  const beta = Array.from({ length: dimension }, (_, j) => random.normal(0, 1) * (j + 1) ** -decay);
  const draw = (m: number) => {
    const rows = Array.from({ length: m }, () => Array.from({ length: dimension }, () => random.normal()));
    const ys = rows.map((row) => row.reduce((s, v, j) => s + v * (beta[j] ?? 0), 0) + random.normal(0, sigma));
    return { rows, ys };
  };
  const train = draw(n);
  const test = draw(testSize);
  return { trainX: train.rows, trainY: train.ys, testX: test.rows, testY: test.ys };
}

/** Test error of minimum norm least squares on the first p features. */
export function firstFeaturesTestError(problem: WeakFeatureProblem, p: number): { test: number; norm: number } {
  const rows = problem.trainX;
  const fit = fitFeatures(
    rows.map((_, i) => i),
    problem.trainY,
    (i) => (rows[i] ?? []).slice(0, p),
  );
  let total = 0;
  problem.testX.forEach((row, i) => {
    let prediction = 0;
    for (let j = 0; j < p; j += 1) prediction += (row[j] ?? 0) * (fit.weights[j] ?? 0);
    total += ((problem.testY[i] ?? 0) - prediction) ** 2;
  });
  return { test: total / Math.max(1, problem.testX.length), norm: Math.hypot(...fit.weights) };
}

/**
 * Straight line fitted with the Huber loss by iteratively reweighted least
 * squares: residuals beyond delta get weight delta / |r|, so a single far
 * point pulls the line much less than in ordinary least squares.
 */
export function huberLine(
  x: readonly number[],
  y: readonly number[],
  delta: number,
  iterations = 50,
): { intercept: number; slope: number } {
  let intercept = 0;
  let slope = 0;
  let weights = x.map(() => 1);
  for (let it = 0; it < iterations; it += 1) {
    const sw = weights.reduce((s, w) => s + w, 0);
    const mx = weights.reduce((s, w, i) => s + w * (x[i] ?? 0), 0) / sw;
    const my = weights.reduce((s, w, i) => s + w * (y[i] ?? 0), 0) / sw;
    let sxy = 0;
    let sxx = 0;
    weights.forEach((w, i) => {
      sxy += w * ((x[i] ?? 0) - mx) * ((y[i] ?? 0) - my);
      sxx += w * ((x[i] ?? 0) - mx) ** 2;
    });
    const nextSlope = sxx === 0 ? 0 : sxy / sxx;
    const nextIntercept = my - nextSlope * mx;
    const change = Math.abs(nextSlope - slope) + Math.abs(nextIntercept - intercept);
    slope = nextSlope;
    intercept = nextIntercept;
    weights = x.map((xi, i) => {
      const r = Math.abs((y[i] ?? 0) - intercept - slope * xi);
      return r <= delta ? 1 : delta / r;
    });
    if (change < 1e-12) break;
  }
  return { intercept, slope };
}
