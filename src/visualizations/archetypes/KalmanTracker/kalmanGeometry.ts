import type { Matrix } from '../../../lib/linalg/index.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  constantVelocityModel,
  kalmanFilter,
  type KalmanRun,
  type StateSpaceModel,
} from '../../../lib/timeseries/index.ts';

/** Semi-axes and angle of the 2-sigma ellipse of a 2 x 2 covariance (95 % region is about 2.45 sigma). */
export function ellipse(cov: Matrix, scale = 2): { rx: number; ry: number; angle: number } {
  const a = cov[0]?.[0] ?? 0;
  const b = cov[0]?.[1] ?? 0;
  const c = cov[1]?.[1] ?? 0;
  const tr = (a + c) / 2;
  const d = Math.sqrt(Math.max(0, ((a - c) / 2) ** 2 + b * b));
  const l1 = Math.max(0, tr + d);
  const l2 = Math.max(0, tr - d);
  const angle = Math.atan2(l1 - a, b || 1e-12);
  return {
    rx: scale * Math.sqrt(l1),
    ry: scale * Math.sqrt(l2),
    angle: b === 0 && a >= c ? 0 : angle,
  };
}

/** Constant-velocity model in the plane: state (x, y, vx, vy), position measured with noise. */
export function planarModel(dt: number, q: number, r: number): StateSpaceModel {
  const one = constantVelocityModel(dt, q, r);
  const f1 = one.F;
  const q1 = one.Q;
  const block = (m: Matrix): Matrix => [
    [m[0]?.[0] ?? 0, 0, m[0]?.[1] ?? 0, 0],
    [0, m[0]?.[0] ?? 0, 0, m[0]?.[1] ?? 0],
    [m[1]?.[0] ?? 0, 0, m[1]?.[1] ?? 0, 0],
    [0, m[1]?.[0] ?? 0, 0, m[1]?.[1] ?? 0],
  ];
  return {
    F: block(f1),
    Q: block(q1),
    H: [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
    ],
    R: [
      [r, 0],
      [0, r],
    ],
  };
}

export interface PlanarTrack {
  states: number[][];
  observations: number[][];
  run: KalmanRun;
}

/**
 * A target moving with nearly constant velocity, its noisy position
 * measurements (NaN where missing) and the Kalman filter run over them.
 */
export function planarTrack(
  steps: number,
  q: number,
  r: number,
  seed: number,
  missing: readonly [number, number] | null = null,
): PlanarTrack {
  const model = planarModel(1, q, r);
  const random = new Random(seed);
  let x = [0, 0, 1, 0.6];
  const states: number[][] = [];
  const observations: number[][] = [];
  const sq = Math.sqrt(q);
  const sr = Math.sqrt(r);
  for (let t = 0; t < steps; t += 1) {
    const ax = sq * random.normal();
    const ay = sq * random.normal();
    const [px = 0, py = 0, vx = 0, vy = 0] = x;
    x = [px + vx + ax / 2, py + vy + ay / 2, vx + ax, vy + ay];
    states.push(x);
    const gone = missing && t >= missing[0] && t < missing[1];
    observations.push(
      gone
        ? [Number.NaN, Number.NaN]
        : [(x[0] ?? 0) + sr * random.normal(), (x[1] ?? 0) + sr * random.normal()],
    );
  }
  const run = kalmanFilter(
    model,
    observations,
    [0, 0, 1, 0.6],
    [
      [r, 0, 0, 0],
      [0, r, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ],
  );
  return { states, observations, run };
}

export function positionCov(cov: Matrix): Matrix {
  return [
    [cov[0]?.[0] ?? 0, cov[0]?.[1] ?? 0],
    [cov[1]?.[0] ?? 0, cov[1]?.[1] ?? 0],
  ];
}
