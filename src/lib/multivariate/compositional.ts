import type { Vector } from '../linalg/index.ts';

/** Rescales positive parts so they add up to 1 (the closure operation). */
export function closure(x: Vector): Vector {
  const total = x.reduce((a, b) => a + b, 0);
  return x.map((value) => value / total);
}

function geometricMean(x: Vector): number {
  return Math.exp(x.reduce((sum, value) => sum + Math.log(value), 0) / x.length);
}

/** Centered log-ratio transform: log(x_j / g(x)), where g is the geometric mean. Its parts add up to 0. */
export function clr(x: Vector): Vector {
  const g = geometricMean(x);
  return x.map((value) => Math.log(value / g));
}

/** Inverse of clr: exponentiate and close. */
export function clrInverse(z: Vector): Vector {
  return closure(z.map((value) => Math.exp(value)));
}

/** Additive log-ratio transform with the last part as reference: log(x_j / x_D), j < D. */
export function alr(x: Vector): Vector {
  const last = x[x.length - 1] ?? 1;
  return x.slice(0, -1).map((value) => Math.log(value / last));
}

/**
 * Isometric log-ratio transform with the pivot (sequential binary) basis:
 * z_j = sqrt((D - j) / (D - j + 1)) log(x_j / g(x_{j+1}, ..., x_D)), j = 1..D-1.
 * It maps the simplex to ordinary coordinates preserving the Aitchison distance.
 */
export function ilr(x: Vector): Vector {
  const d = x.length;
  return Array.from({ length: d - 1 }, (_, idx) => {
    const j = idx + 1;
    const rest = x.slice(j);
    return Math.sqrt((d - j) / (d - j + 1)) * Math.log((x[idx] ?? 1) / geometricMean(rest));
  });
}

/** Aitchison distance: the Euclidean distance between clr coordinates. */
export function aitchisonDistance(x: Vector, y: Vector): number {
  const a = clr(x);
  const b = clr(y);
  return Math.sqrt(a.reduce((sum, value, j) => sum + (value - (b[j] ?? 0)) ** 2, 0));
}

/** Perturbation x ⊕ y = C(x_1 y_1, ..., x_D y_D), the "addition" of the simplex. */
export function perturb(x: Vector, y: Vector): Vector {
  return closure(x.map((value, j) => value * (y[j] ?? 1)));
}

/** Powering a ⊙ x = C(x_1^a, ..., x_D^a), the "scalar multiplication" of the simplex. */
export function power(a: number, x: Vector): Vector {
  return closure(x.map((value) => value ** a));
}

/** Closed geometric mean of several compositions: the center of the simplex geometry. */
export function compositionalCenter(xs: readonly Vector[]): Vector {
  const d = xs[0]?.length ?? 0;
  return closure(
    Array.from({ length: d }, (_, j) =>
      Math.exp(xs.reduce((sum, x) => sum + Math.log(x[j] ?? 1), 0) / xs.length),
    ),
  );
}
