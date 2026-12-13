import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { normalEllipsoid } from '../../../src/lib/distributions/ellipsoid.ts';
import { ellipsoidWorldMatrix } from '../../../src/visualizations/core/three/builders/ellipsoidMatrix.ts';
import { boxMaps } from '../../../src/visualizations/core/three/space.ts';

describe('ellipsoidWorldMatrix', () => {
  it('sends each unit vector to the world image of center + R D u, shear included', () => {
    // Unequal ranges give a different data-to-world slope on each axis.
    const maps = boxMaps(
      { name: 'x', min: -3, max: 3 },
      { name: 'y', min: -2, max: 6 },
      { name: 'z', min: -4, max: 4 },
    );
    const e = normalEllipsoid(
      [0.5, 1, -1],
      [
        [1, 0.7, 0.5],
        [0.7, 0.98, 0.35],
        [0.5, 0.35, 0.89],
      ],
      0.9,
    );
    const matrix = ellipsoidWorldMatrix(e, maps);
    const units: [number, number, number][] = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [0.6, -0.8, 0],
    ];
    for (const u of units) {
      const data = [0, 1, 2].map(
        (i) =>
          (e.center[i] ?? 0) +
          e.radii[0] * (e.axes[0][i] ?? 0) * u[0] +
          e.radii[1] * (e.axes[1][i] ?? 0) * u[1] +
          e.radii[2] * (e.axes[2][i] ?? 0) * u[2],
      );
      const world = new THREE.Vector3(...u).applyMatrix4(matrix);
      expect(world.x).toBeCloseTo(maps.x(data[0] ?? 0), 10);
      expect(world.y).toBeCloseTo(maps.y(data[1] ?? 0), 10);
      expect(world.z).toBeCloseTo(maps.z(data[2] ?? 0), 10);
    }
  });
});
