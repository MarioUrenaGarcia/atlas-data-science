import * as THREE from 'three';
import type { Ellipsoid } from '../../../../lib/distributions/ellipsoid.ts';
import type { BoxMaps } from '../space.ts';

/**
 * Matrix that takes the unit sphere to a normal ellipsoid drawn in a chart
 * box: data point = center + R D u, world = slope * data + offset. The slopes
 * differ per axis, so the result has shear and must be applied to geometry.
 */
export function ellipsoidWorldMatrix(e: Ellipsoid, m: BoxMaps): THREE.Matrix4 {
  const slope = new THREE.Matrix4().makeScale(m.x(1) - m.x(0), m.y(1) - m.y(0), m.z(1) - m.z(0));
  const rotation = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(...e.axes[0]),
    new THREE.Vector3(...e.axes[1]),
    new THREE.Vector3(...e.axes[2]),
  );
  const radii = new THREE.Matrix4().makeScale(...e.radii);
  return new THREE.Matrix4()
    .makeTranslation(m.x(e.center[0]), m.y(e.center[1]), m.z(e.center[2]))
    .multiply(slope)
    .multiply(rotation)
    .multiply(radii);
}
