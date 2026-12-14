/**
 * Bayesian regression with an intercept and one slope. Linear regression
 * with known noise variance and a normal prior is conjugate; logistic
 * regression uses the Laplace approximation around the posterior mode,
 * found by Newton's method.
 */
export type Mat2 = [[number, number], [number, number]];
export type Vec2 = [number, number];

const inv2 = (m: Mat2): Mat2 => {
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
  return [
    [m[1][1] / det, -m[0][1] / det],
    [-m[1][0] / det, m[0][0] / det],
  ];
};
const mulVec = (m: Mat2, v: Vec2): Vec2 => [
  m[0][0] * v[0] + m[0][1] * v[1],
  m[1][0] * v[0] + m[1][1] * v[1],
];

export interface Gaussian2 {
  mean: Vec2;
  cov: Mat2;
}

/**
 * Posterior of w = (intercept, slope) for y = w0 + w1 x + e, e ~ N(0, sigma2),
 * with prior w ~ N(0, priorVar I): precision X'X / sigma2 + I / priorVar and
 * mean Sigma X'y / sigma2.
 */
export function linearPosterior(
  xs: readonly number[],
  ys: readonly number[],
  sigma2: number,
  priorVar: number,
): Gaussian2 {
  let s0 = 0;
  let s1 = 0;
  let s2 = 0;
  let t0 = 0;
  let t1 = 0;
  xs.forEach((x, i) => {
    const y = ys[i] ?? 0;
    s0 += 1;
    s1 += x;
    s2 += x * x;
    t0 += y;
    t1 += x * y;
  });
  const precision: Mat2 = [
    [s0 / sigma2 + 1 / priorVar, s1 / sigma2],
    [s1 / sigma2, s2 / sigma2 + 1 / priorVar],
  ];
  const cov = inv2(precision);
  return { mean: mulVec(cov, [t0 / sigma2, t1 / sigma2]), cov };
}

/** Predictive mean and variance of y at x: the line's uncertainty plus the noise. */
export function linearPredictive(
  post: Gaussian2,
  x: number,
  sigma2: number,
): { mean: number; variance: number } {
  const phi: Vec2 = [1, x];
  const cv = mulVec(post.cov, phi);
  return {
    mean: post.mean[0] + post.mean[1] * x,
    variance: sigma2 + phi[0] * cv[0] + phi[1] * cv[1],
  };
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const NEWTON_ITERATIONS = 50;

/**
 * Laplace approximation to the posterior of a logistic regression with
 * prior N(0, priorVar I): Newton's method finds the mode, and the inverse
 * of the negative Hessian there is the covariance.
 */
export function logisticLaplace(
  xs: readonly number[],
  ys: readonly number[],
  priorVar: number,
): Gaussian2 {
  let w: Vec2 = [0, 0];
  let cov: Mat2 = [
    [priorVar, 0],
    [0, priorVar],
  ];
  for (let it = 0; it < NEWTON_ITERATIONS; it += 1) {
    const g: Vec2 = [-w[0] / priorVar, -w[1] / priorVar];
    const H: Mat2 = [
      [1 / priorVar, 0],
      [0, 1 / priorVar],
    ];
    xs.forEach((x, i) => {
      const p = sigmoid(w[0] + w[1] * x);
      const r = (ys[i] ?? 0) - p;
      g[0] += r;
      g[1] += r * x;
      const v = p * (1 - p);
      H[0][0] += v;
      H[0][1] += v * x;
      H[1][0] += v * x;
      H[1][1] += v * x * x;
    });
    cov = inv2(H);
    const step = mulVec(cov, g);
    w = [w[0] + step[0], w[1] + step[1]];
    if (Math.abs(step[0]) + Math.abs(step[1]) < 1e-12) break;
  }
  return { mean: w, cov };
}

/**
 * Posterior predictive probability at x under the Laplace approximation,
 * using the probit approximation sigmoid(m / sqrt(1 + pi v / 8)).
 */
export function logisticPredictive(post: Gaussian2, x: number): number {
  const m = post.mean[0] + post.mean[1] * x;
  const v = post.cov[0][0] + 2 * x * post.cov[0][1] + x * x * post.cov[1][1];
  return sigmoid(m / Math.sqrt(1 + (Math.PI * v) / 8));
}
