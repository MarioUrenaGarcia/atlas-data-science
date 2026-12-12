import { determinant, inverse, multiply, solve, transpose, type Matrix } from '../linalg/index.ts';

/** A point in coded units of two factors. */
export interface Point2 {
  x1: number;
  x2: number;
}

/** Quadratic response y = b0 + b1 x1 + b2 x2 + b11 x1² + b22 x2² + b12 x1 x2. */
export type QuadraticCoefficients = [number, number, number, number, number, number];

export function evaluateQuadratic(b: QuadraticCoefficients, p: Point2): number {
  return (
    b[0] + b[1] * p.x1 + b[2] * p.x2 + b[3] * p.x1 * p.x1 + b[4] * p.x2 * p.x2 + b[5] * p.x1 * p.x2
  );
}

export type ModelKind = 'lineal' | 'interaccion' | 'cuadratico';

/** Row of the model matrix for a point. */
export function modelRow(kind: ModelKind, p: Point2): number[] {
  if (kind === 'lineal') return [1, p.x1, p.x2];
  if (kind === 'interaccion') return [1, p.x1, p.x2, p.x1 * p.x2];
  return [1, p.x1, p.x2, p.x1 * p.x1, p.x2 * p.x2, p.x1 * p.x2];
}

export function modelMatrix(kind: ModelKind, points: readonly Point2[]): Matrix {
  return points.map((p) => modelRow(kind, p));
}

/** Least squares coefficients, or null when the design cannot estimate the model. */
export function leastSquares(
  kind: ModelKind,
  points: readonly Point2[],
  y: readonly number[],
): number[] | null {
  const X = modelMatrix(kind, points);
  const Xt = transpose(X);
  const XtX = multiply(Xt, X);
  const Xty = Xt.map((row) => row.reduce((acc, v, i) => acc + v * (y[i] ?? 0), 0));
  return solve(XtX, Xty);
}

/** Full quadratic coefficients from a fitted model of any kind (missing terms are zero). */
export function asQuadratic(kind: ModelKind, b: readonly number[]): QuadraticCoefficients {
  if (kind === 'lineal') return [b[0] ?? 0, b[1] ?? 0, b[2] ?? 0, 0, 0, 0];
  if (kind === 'interaccion') return [b[0] ?? 0, b[1] ?? 0, b[2] ?? 0, 0, 0, b[3] ?? 0];
  return [b[0] ?? 0, b[1] ?? 0, b[2] ?? 0, b[3] ?? 0, b[4] ?? 0, b[5] ?? 0];
}

/** D criterion: determinant of the information matrix X'X. */
export function dCriterion(kind: ModelKind, points: readonly Point2[]): number {
  const X = modelMatrix(kind, points);
  return determinant(multiply(transpose(X), X));
}

/**
 * Scaled prediction variance n * x'(X'X)^-1 x as a function of the point. The
 * inverse is computed once, so evaluating it over a contour grid stays cheap.
 */
export function predictionVarianceFunction(
  kind: ModelKind,
  points: readonly Point2[],
): (at: Point2) => number {
  const X = modelMatrix(kind, points);
  const inv = inverse(multiply(transpose(X), X));
  if (!inv) return () => Infinity;
  const n = points.length;
  return (at) => {
    const x = modelRow(kind, at);
    let total = 0;
    for (let i = 0; i < inv.length; i += 1) {
      const row = inv[i] ?? [];
      let v = 0;
      for (let j = 0; j < row.length; j += 1) v += (row[j] ?? 0) * (x[j] ?? 0);
      total += (x[i] ?? 0) * v;
    }
    return n * total;
  };
}

/** Scaled prediction variance n * x'(X'X)^-1 x at a point; Infinity if X'X is singular. */
export function predictionVariance(kind: ModelKind, points: readonly Point2[], at: Point2): number {
  return predictionVarianceFunction(kind, points)(at);
}

/** Central composite design: 2² factorial corners, four axial points at ±α and center replicates. */
export function centralComposite(
  alpha: number,
  centers: number,
): { points: Point2[]; kind: ('factorial' | 'axial' | 'centro')[] } {
  const points: Point2[] = [];
  const kind: ('factorial' | 'axial' | 'centro')[] = [];
  for (const x1 of [-1, 1])
    for (const x2 of [-1, 1]) {
      points.push({ x1, x2 });
      kind.push('factorial');
    }
  for (const [x1, x2] of [
    [-alpha, 0],
    [alpha, 0],
    [0, -alpha],
    [0, alpha],
  ] as const) {
    points.push({ x1, x2 });
    kind.push('axial');
  }
  for (let i = 0; i < centers; i += 1) {
    points.push({ x1: 0, x2: 0 });
    kind.push('centro');
  }
  return { points, kind };
}

/** Axial distance that makes a two-factor central composite design rotatable: (2²)^(1/4) = √2. */
export const ROTATABLE_ALPHA_2 = Math.SQRT2;

/**
 * Coordinate-exchange search for a D-optimal design: each point in turn is
 * moved to the candidate grid location that most increases det(X'X).
 * Returns the sequence of designs so the search can be animated.
 */
export function coordinateExchange(
  kind: ModelKind,
  start: readonly Point2[],
  levels: readonly number[],
  sweeps: number,
): Point2[][] {
  let current = start.map((p) => ({ ...p }));
  const history: Point2[][] = [current.map((p) => ({ ...p }))];
  for (let s = 0; s < sweeps; s += 1) {
    let improved = false;
    for (let i = 0; i < current.length; i += 1) {
      let best = dCriterion(kind, current);
      let bestPoint = current[i] ?? { x1: 0, x2: 0 };
      for (const x1 of levels) {
        for (const x2 of levels) {
          const trial = current.map((p, j) => (j === i ? { x1, x2 } : p));
          const value = dCriterion(kind, trial);
          if (value > best + 1e-9) {
            best = value;
            bestPoint = { x1, x2 };
          }
        }
      }
      if (bestPoint !== current[i]) {
        current = current.map((p, j) => (j === i ? bestPoint : p));
        history.push(current.map((p) => ({ ...p })));
        improved = true;
      }
    }
    if (!improved) break;
  }
  return history;
}

/** Gradient of a quadratic at a point, for the path of steepest ascent. */
export function quadraticGradient(b: QuadraticCoefficients, p: Point2): Point2 {
  return {
    x1: b[1] + 2 * b[3] * p.x1 + b[5] * p.x2,
    x2: b[2] + 2 * b[4] * p.x2 + b[5] * p.x1,
  };
}

/** Stationary point of a quadratic (where the gradient vanishes), or null if degenerate. */
export function stationaryPoint(b: QuadraticCoefficients): Point2 | null {
  const H: Matrix = [
    [2 * b[3], b[5]],
    [b[5], 2 * b[4]],
  ];
  const s = solve(H, [-b[1], -b[2]]);
  return s ? { x1: s[0] ?? 0, x2: s[1] ?? 0 } : null;
}

export interface AscentRun {
  /** Kind of the stage: first-order design, a step on the path, second-order design or the final optimum. */
  kind: 'factorial' | 'camino' | 'axial' | 'optimo';
  /** Points observed in this stage, in natural units, with their responses. */
  points: { x1: number; x2: number; y: number }[];
  /** Center of the current design in natural units. */
  center: Point2;
  /** Fitted plane coefficients in coded units, for factorial stages. */
  plane?: [number, number, number];
  /** Fitted quadratic in coded units around the center and its stationary point, for the last stage. */
  quadratic?: QuadraticCoefficients;
  optimum?: Point2;
  cycle: number;
}

export interface AscentSpec {
  f: (p: Point2) => number;
  start: Point2;
  halfWidth: Point2;
  noise: number;
  cycles: number;
  normal: () => number;
}

/**
 * Box-Wilson strategy: a 2² design with a center point fits a plane, the
 * experimenter moves along the path of steepest ascent until the response
 * stops improving, and repeats. When the plane no longer points anywhere
 * (curvature dominates) a central composite design fits a quadratic.
 */
export function steepestAscent(spec: AscentSpec): AscentRun[] {
  const { f, halfWidth: h, noise } = spec;
  const observe = (p: Point2) => ({ ...p, y: f(p) + noise * spec.normal() });
  const toNatural = (c: Point2, u: Point2): Point2 => ({
    x1: c.x1 + u.x1 * h.x1,
    x2: c.x2 + u.x2 * h.x2,
  });
  const runs: AscentRun[] = [];
  let center = spec.start;
  for (let cycle = 1; cycle <= spec.cycles; cycle += 1) {
    const coded = [
      { x1: -1, x2: -1 },
      { x1: 1, x2: -1 },
      { x1: -1, x2: 1 },
      { x1: 1, x2: 1 },
      { x1: 0, x2: 0 },
    ];
    const points = coded.map((u) => observe(toNatural(center, u)));
    const ys = points.map((p) => p.y);
    const b0 = ys.reduce((a, b) => a + b, 0) / 5;
    const b1 = ((ys[1] ?? 0) + (ys[3] ?? 0) - (ys[0] ?? 0) - (ys[2] ?? 0)) / 4;
    const b2 = ((ys[2] ?? 0) + (ys[3] ?? 0) - (ys[0] ?? 0) - (ys[1] ?? 0)) / 4;
    runs.push({ kind: 'factorial', points, center, plane: [b0, b1, b2], cycle });
    const cornerMean = ((ys[0] ?? 0) + (ys[1] ?? 0) + (ys[2] ?? 0) + (ys[3] ?? 0)) / 4;
    const curvature = Math.abs((ys[4] ?? 0) - cornerMean);
    const slope = Math.hypot(b1, b2);
    if (slope < curvature || cycle === spec.cycles) break;
    const direction = { x1: b1 / slope, x2: b2 / slope };
    let best = points[4] ?? observe(center);
    for (let k = 1; k <= 14; k += 1) {
      const p = observe(toNatural(center, { x1: k * direction.x1, x2: k * direction.x2 }));
      runs.push({ kind: 'camino', points: [p], center, cycle });
      if (p.y < best.y) break;
      best = p;
    }
    center = { x1: best.x1, x2: best.x2 };
  }
  // Second-order design around the last center.
  const a = ROTATABLE_ALPHA_2;
  const axialCoded = [
    { x1: -a, x2: 0 },
    { x1: a, x2: 0 },
    { x1: 0, x2: -a },
    { x1: 0, x2: a },
    { x1: 0, x2: 0 },
    { x1: 0, x2: 0 },
  ];
  const last = runs.filter((r) => r.kind === 'factorial').at(-1);
  const factorialPoints =
    last && last.center.x1 === center.x1 && last.center.x2 === center.x2
      ? last.points
      : [
          { x1: -1, x2: -1 },
          { x1: 1, x2: -1 },
          { x1: -1, x2: 1 },
          { x1: 1, x2: 1 },
          { x1: 0, x2: 0 },
        ].map((u) => observe(toNatural(center, u)));
  if (!(last && last.center.x1 === center.x1 && last.center.x2 === center.x2)) {
    runs.push({ kind: 'factorial', points: factorialPoints, center, cycle: spec.cycles + 1 });
  }
  const axial = axialCoded.map((u) => observe(toNatural(center, u)));
  runs.push({ kind: 'axial', points: axial, center, cycle: spec.cycles + 1 });
  const all = [...factorialPoints, ...axial];
  const codedAll = all.map((p) => ({
    x1: (p.x1 - center.x1) / h.x1,
    x2: (p.x2 - center.x2) / h.x2,
  }));
  const b = leastSquares(
    'cuadratico',
    codedAll,
    all.map((p) => p.y),
  );
  if (b) {
    const quadratic = asQuadratic('cuadratico', b);
    const s = stationaryPoint(quadratic);
    runs.push({
      kind: 'optimo',
      points: [],
      center,
      quadratic,
      ...(s ? { optimum: toNatural(center, s) } : {}),
      cycle: spec.cycles + 1,
    });
  }
  return runs;
}
