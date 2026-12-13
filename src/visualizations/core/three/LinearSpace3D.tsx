import { useMemo, type ReactNode } from 'react';
import type { LinearSpaceSpec } from './builders/linear.ts';
import { formatAxisValue } from './builders/format.ts';
import { applyMatrix3, IDENTITY3, interpolateMatrix, isPlanar, toMatrix3 } from './linearMath.ts';
import type { CameraView } from './runtime.ts';
import { WORLD } from './space.ts';
import styles from './three.module.css';
import { ThreeStage } from './ThreeStage.tsx';

const loadLinear = () => import('./builders/linear.ts').then((module) => module.linearBuilder);

/** Front right and above, aimed at the origin, which sits in the middle of the box height. */
const LINEAR_VIEW: CameraView = {
  position: [9.2, -12.4, 8.6 + WORLD.height / 2],
  target: [0, 0, WORLD.height / 2],
  fitWidth: 9,
};

/** Seen almost from above, for maps of the plane: z = 0 faces the reader with a slight tilt. */
const PLANAR_VIEW: CameraView = {
  position: [0, -7.5, 19 + WORLD.height / 2],
  target: [0, 0, WORLD.height / 2],
  fitWidth: 9,
};

export interface LinearSpace3DProps extends LinearSpaceSpec {
  label: string;
  view?: CameraView;
  aspect?: number;
  overlay?: ReactNode;
  note?: string | null;
  fallback?: ReactNode;
}

const triple = (v: readonly number[]) => `(${v.map((x) => formatAxisValue(x)).join(', ')})`;

/**
 * Coordinate space for linear algebra in real 3D: vectors, planes through a
 * point, curves, and a lattice, unit cube and unit sphere that the matrix
 * deforms as t goes from 0 to 1. Without WebGL the vectors and their images
 * are listed in a table.
 */
export function LinearSpace3D({
  label,
  view,
  aspect,
  overlay,
  note = null,
  fallback,
  ...spec
}: LinearSpace3DProps) {
  const { extent, matrix, t, grid, unitCube, unitSphere, arrows, planes, curves, points } = spec;
  const props = useMemo<LinearSpaceSpec>(
    () => ({ extent, matrix, t, grid, unitCube, unitSphere, arrows, planes, curves, points }),
    [extent, matrix, t, grid, unitCube, unitSphere, arrows, planes, curves, points],
  );
  const current = matrix ? interpolateMatrix(toMatrix3(matrix), t ?? 1) : IDENTITY3;
  return (
    <ThreeStage
      load={loadLinear}
      props={props}
      view={view ?? (isPlanar(matrix) ? PLANAR_VIEW : LINEAR_VIEW)}
      label={label}
      aspect={aspect}
      overlay={overlay}
      note={note}
      fallback={
        fallback ?? (
          <div className={styles.fallbackTable} role="region" aria-label={label} tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">vector</th>
                  <th scope="col">coordenadas</th>
                  <th scope="col">imagen</th>
                </tr>
              </thead>
              <tbody>
                {(arrows ?? []).map((arrow, index) => (
                  <tr key={index}>
                    <th scope="row">{arrow.label ?? `v${index + 1}`}</th>
                    <td>{triple(arrow.to)}</td>
                    <td>{triple(applyMatrix3(current, arrow.to))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
    />
  );
}
