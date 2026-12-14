import {
  add,
  cholesky,
  inverse,
  multiply,
  multiplyVector,
  transpose,
  type Matrix,
} from '../linalg/index.ts';

export interface Gaussian {
  mean: number[];
  cov: Matrix;
}

/** Range and bearing of a point seen from the origin: (sqrt(x^2 + y^2), atan2(y, x)). */
export function rangeBearing(x: number, y: number): [number, number] {
  return [Math.hypot(x, y), Math.atan2(y, x)];
}

/** Jacobian of the range-bearing measurement with respect to the position (x, y). */
export function rangeBearingJacobian(x: number, y: number): Matrix {
  const r2 = x * x + y * y;
  const r = Math.sqrt(r2);
  return [
    [x / r, y / r],
    [-y / r2, x / r2],
  ];
}

function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/**
 * Extended Kalman filter step for a constant-velocity state (x, y, vx, vy)
 * observed through range and bearing from the origin: the measurement is
 * linearized with its Jacobian at the predicted position.
 */
export function ekfRangeBearingStep(
  prior: Gaussian,
  f: Matrix,
  q: Matrix,
  r: Matrix,
  y: readonly [number, number],
): { predicted: Gaussian; filtered: Gaussian; innovation: number[] } {
  const mean = multiplyVector(f, prior.mean);
  const cov = add(multiply(multiply(f, prior.cov), transpose(f)), q);
  const px = mean[0] ?? 0;
  const py = mean[1] ?? 0;
  const jPos = rangeBearingJacobian(px, py);
  const h: Matrix = jPos.map((row) => [row[0] ?? 0, row[1] ?? 0, 0, 0]);
  const [pr, pb] = rangeBearing(px, py);
  const innovation = [y[0] - pr, wrapAngle(y[1] - pb)];
  const s = add(multiply(multiply(h, cov), transpose(h)), r);
  const sInv = inverse(s);
  if (!sInv) return { predicted: { mean, cov }, filtered: { mean, cov }, innovation };
  const k = multiply(multiply(cov, transpose(h)), sInv);
  const filteredMean = mean.map(
    (m, i) => m + (k[i] ?? []).reduce((a, v, j) => a + v * (innovation[j] ?? 0), 0),
  );
  const kh = multiply(k, h);
  const ikh = kh.map((row, i) => row.map((v, j) => (i === j ? 1 : 0) - v));
  return {
    predicted: { mean, cov },
    filtered: { mean: filteredMean, cov: multiply(ikh, cov) },
    innovation,
  };
}

export interface SigmaPoints {
  points: number[][];
  meanWeights: number[];
  covWeights: number[];
}

/** Sigma points of the unscented transform with spread lambda (alpha = 1, beta = 0 weights). */
export function sigmaPoints(g: Gaussian, lambda: number): SigmaPoints {
  const n = g.mean.length;
  const scaled = g.cov.map((row) => row.map((v) => v * (n + lambda)));
  const l =
    cholesky(scaled) ??
    scaled.map((row, i) => row.map((v, j) => (i === j ? Math.sqrt(Math.max(0, v)) : 0)));
  const points = [g.mean.slice()];
  for (let i = 0; i < n; i += 1) {
    const col = l.map((row) => row[i] ?? 0);
    points.push(g.mean.map((m, k) => m + (col[k] ?? 0)));
    points.push(g.mean.map((m, k) => m - (col[k] ?? 0)));
  }
  const w0 = lambda / (n + lambda);
  const wi = 1 / (2 * (n + lambda));
  const weights = points.map((_, i) => (i === 0 ? w0 : wi));
  return { points, meanWeights: weights, covWeights: weights };
}

/** Unscented transform of a Gaussian through g: weighted mean and covariance of the mapped sigma points. */
export function unscentedTransform(
  g: Gaussian,
  fn: (x: readonly number[]) => number[],
  lambda: number,
): Gaussian & { mapped: number[][] } {
  const sp = sigmaPoints(g, lambda);
  const mapped = sp.points.map((p) => fn(p));
  const m = mapped[0]?.length ?? 0;
  const mean = Array.from({ length: m }, (_, k) =>
    mapped.reduce((a, p, i) => a + (sp.meanWeights[i] ?? 0) * (p[k] ?? 0), 0),
  );
  const cov = Array.from({ length: m }, (_, a) =>
    Array.from({ length: m }, (_, b) =>
      mapped.reduce(
        (acc, p, i) =>
          acc +
          (sp.covWeights[i] ?? 0) * ((p[a] ?? 0) - (mean[a] ?? 0)) * ((p[b] ?? 0) - (mean[b] ?? 0)),
        0,
      ),
    ),
  );
  return { mean, cov, mapped };
}

/** First-order (extended) transform: g at the mean and J P J' with the Jacobian J. */
export function linearizedTransform(
  g: Gaussian,
  fn: (x: readonly number[]) => number[],
  jacobian: (x: readonly number[]) => Matrix,
): Gaussian {
  const j = jacobian(g.mean);
  return { mean: fn(g.mean), cov: multiply(multiply(j, g.cov), transpose(j)) };
}

export interface RegimeSpec {
  /** Mean and standard deviation of each regime. */
  means: readonly number[];
  sds: readonly number[];
  /** Transition matrix P[i][j] = P(s_t = j | s_{t-1} = i). */
  transition: Matrix;
}

function normalPdf(x: number, m: number, s: number): number {
  return Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
}

/**
 * Hamilton filter for a Markov-switching mean model and Kim smoother:
 * predicted, filtered and smoothed regime probabilities for every time.
 */
export function hamiltonFilter(
  y: readonly number[],
  spec: RegimeSpec,
  initial: readonly number[],
): { predicted: number[][]; filtered: number[][]; smoothed: number[][]; logLikelihood: number } {
  const k = spec.means.length;
  const p = spec.transition;
  const predicted: number[][] = [];
  const filtered: number[][] = [];
  let prev = [...initial];
  let logLikelihood = 0;
  y.forEach((obs, t) => {
    const pred =
      t === 0
        ? [...initial]
        : Array.from({ length: k }, (_, j) =>
            prev.reduce((a, pi, i) => a + pi * (p[i]?.[j] ?? 0), 0),
          );
    const joint = pred.map((v, j) => v * normalPdf(obs, spec.means[j] ?? 0, spec.sds[j] ?? 1));
    const total = joint.reduce((a, b) => a + b, 0);
    logLikelihood += Math.log(total);
    const filt = joint.map((v) => v / total);
    predicted.push(pred);
    filtered.push(filt);
    prev = filt;
  });
  const n = y.length;
  const smoothed: number[][] = Array.from({ length: n }, () => []);
  smoothed[n - 1] = filtered[n - 1] ?? [];
  for (let t = n - 2; t >= 0; t -= 1) {
    const f = filtered[t] ?? [];
    const nextPred = predicted[t + 1] ?? [];
    const nextSmooth = smoothed[t + 1] ?? [];
    smoothed[t] = f.map(
      (fi, i) =>
        fi *
        Array.from(
          { length: k },
          (_, j) => ((p[i]?.[j] ?? 0) * (nextSmooth[j] ?? 0)) / Math.max(1e-300, nextPred[j] ?? 0),
        ).reduce((a, b) => a + b, 0),
    );
  }
  return { predicted, filtered, smoothed, logLikelihood };
}

/**
 * Bayesian online change point detection (Adams and MacKay) for a normal
 * mean with known variance sigma^2 and a normal prior N(mu0, tau0^2) on each
 * segment mean, with constant hazard 1 / lambda. Returns the run-length
 * posterior at every time (truncated at maxRun), its most likely run length
 * and the probability that the current segment started at most `recent`
 * observations ago. P(r_t = 0) itself always equals the hazard, so it carries
 * no information; the mass on short run lengths does.
 */
export function bayesianOnlineChangePoint(
  y: readonly number[],
  hazardLength: number,
  mu0: number,
  tau0: number,
  sigma: number,
  maxRun = 200,
  recent = 5,
): { runLength: number[][]; mapRun: number[]; recentChange: number[] } {
  const hazard = 1 / hazardLength;
  let probs = [1];
  let means = [mu0];
  let vars = [tau0 * tau0];
  const runLength: number[][] = [];
  const mapRun: number[] = [];
  const recentChange: number[] = [];
  for (const x of y) {
    const pred = probs.map((_, r) =>
      normalPdf(x, means[r] ?? mu0, Math.sqrt((vars[r] ?? 0) + sigma * sigma)),
    );
    const growth = probs.map((pr, r) => pr * (pred[r] ?? 0) * (1 - hazard));
    const cp = probs.reduce((a, pr, r) => a + pr * (pred[r] ?? 0) * hazard, 0);
    let next = [cp, ...growth];
    const total = next.reduce((a, b) => a + b, 0);
    next = next.map((v) => v / total);
    const nextMeans = [mu0];
    const nextVars = [tau0 * tau0];
    means.forEach((m, r) => {
      const v = vars[r] ?? 0;
      const post = 1 / (1 / v + 1 / (sigma * sigma));
      nextMeans.push(post * (m / v + x / (sigma * sigma)));
      nextVars.push(post);
    });
    if (next.length > maxRun) {
      const tail = next.slice(maxRun - 1).reduce((a, b) => a + b, 0);
      next = [...next.slice(0, maxRun - 1), tail];
      nextMeans.length = maxRun;
      nextVars.length = maxRun;
    }
    probs = next;
    means = nextMeans;
    vars = nextVars;
    runLength.push(probs.slice());
    let best = 0;
    probs.forEach((v, r) => {
      if (v > (probs[best] ?? 0)) best = r;
    });
    mapRun.push(best);
    recentChange.push(probs.slice(0, recent + 1).reduce((a, b) => a + b, 0));
  }
  return { runLength, mapRun, recentChange };
}
