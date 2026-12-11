import * as THREE from 'three';
import { normalEllipsoid, type Triple } from '../../../../lib/distributions/ellipsoid.ts';
import type { Matrix } from '../../../../lib/linalg/index.ts';
import { buildAxes, disposeGroup } from '../axes.ts';
import { paletteSeries, type ScenePalette } from '../palette.ts';
import type { HoverInfo, SceneBuilder } from '../runtime.ts';
import { boxMaps, type AxisDef, type BoxMaps } from '../space.ts';
import { formatAxisValue } from './format.ts';

export interface CloudPoint {
  x: number;
  y: number;
  z: number;
  /** Index into groups; decides the color. */
  group?: number;
}

export interface CloudSpec {
  points: readonly CloudPoint[];
  x: AxisDef;
  y: AxisDef;
  z: AxisDef;
  /** Group names, in the order of the data colors. */
  groups?: readonly string[];
  /** Normal region that holds the given probability. */
  ellipsoid?: { center: Triple; covariance: Matrix; probability: number } | null;
  /** Surface drawn through the cloud, such as a fitted regression plane. */
  surface?: ((x: number, y: number) => number) | null;
  /** Shadows of the points on the floor, to read the (x, y) projection. */
  floorShadow?: boolean;
  /** Index of a point drawn larger in the highlight color. */
  highlight?: number | null;
  describe?: (point: CloudPoint, index: number) => string[];
}

const POINT_RADIUS = 0.055;
const SHADOW_RADIUS = 0.045;
const LIFT = 0.01;
const SURFACE_CELLS = 28;
const RING_SEGMENTS = 96;

/**
 * Point cloud in a numbered box, colored by group, with optional floor
 * shadows, a normal ellipsoid and a surface through the points.
 */
export const cloudBuilder: SceneBuilder<CloudSpec> = ({ root, labels }) => {
  let group: THREE.Group | null = null;
  let frame: THREE.Group | null = null;
  let frameKey: { x: AxisDef; y: AxisDef; z: AxisDef; palette: ScenePalette } | null = null;
  let mesh: THREE.InstancedMesh | null = null;
  let current: CloudSpec | null = null;
  let maps: BoxMaps | null = null;

  function rebuild(spec: CloudSpec, palette: ScenePalette) {
    if (group) disposeGroup(group);
    const next = new THREE.Group();
    const m = boxMaps(spec.x, spec.y, spec.z);
    maps = m;
    // Axes and their labels are rebuilt only when they change, so a growing cloud stays cheap.
    const key = frameKey;
    if (
      !key ||
      key.x !== spec.x ||
      key.y !== spec.y ||
      key.z !== spec.z ||
      key.palette !== palette
    ) {
      if (frame) disposeGroup(frame);
      labels.clear();
      frame = buildAxes({ x: spec.x, y: spec.y, z: spec.z, maps: m }, labels, palette);
      root.add(frame);
      frameKey = { x: spec.x, y: spec.y, z: spec.z, palette };
    }

    const count = Math.max(1, spec.points.length);
    mesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(POINT_RADIUS, 12, 8),
      new THREE.MeshStandardMaterial({ roughness: 0.5 }),
      count,
    );
    const shadow = spec.floorShadow
      ? new THREE.InstancedMesh(
          new THREE.CircleGeometry(SHADOW_RADIUS, 12),
          new THREE.MeshBasicMaterial({ color: palette.muted, transparent: true, opacity: 0.35 }),
          count,
        )
      : null;
    const matrix = new THREE.Matrix4();
    const tint = new THREE.Color();
    spec.points.forEach((point, index) => {
      const big = index === spec.highlight;
      const s = big ? 1.9 : 1;
      matrix.makeScale(s, s, s).setPosition(m.x(point.x), m.y(point.y), m.z(point.z));
      mesh?.setMatrixAt(index, matrix);
      tint.set(big ? palette.highlight : paletteSeries(palette, point.group ?? 0));
      mesh?.setColorAt(index, tint);
      if (shadow) {
        matrix.makeTranslation(m.x(point.x), m.y(point.y), LIFT);
        shadow.setMatrixAt(index, matrix);
      }
    });
    mesh.count = spec.points.length;
    next.add(mesh);
    if (shadow) {
      shadow.count = spec.points.length;
      next.add(shadow);
    }

    if (spec.ellipsoid) {
      const e = normalEllipsoid(
        spec.ellipsoid.center,
        spec.ellipsoid.covariance,
        spec.ellipsoid.probability,
      );
      // World = scale(data) + offset, and the ellipsoid in data units is center + R D u.
      const slope = new THREE.Matrix4().makeScale(
        m.x(1) - m.x(0),
        m.y(1) - m.y(0),
        m.z(1) - m.z(0),
      );
      const rotation = new THREE.Matrix4().makeBasis(
        new THREE.Vector3(...e.axes[0]),
        new THREE.Vector3(...e.axes[1]),
        new THREE.Vector3(...e.axes[2]),
      );
      const radii = new THREE.Matrix4().makeScale(...e.radii);
      const transform = new THREE.Matrix4()
        .makeTranslation(m.x(e.center[0]), m.y(e.center[1]), m.z(e.center[2]))
        .multiply(slope)
        .multiply(rotation)
        .multiply(radii);
      const geometry = new THREE.SphereGeometry(1, 40, 24);
      const shell = new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({
          color: palette.highlight,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      // The three principal ellipses read better than a full wireframe over a dense cloud.
      const rings: number[] = [];
      for (let k = 0; k < RING_SEGMENTS; k += 1) {
        const a = (2 * Math.PI * k) / RING_SEGMENTS;
        const b = (2 * Math.PI * (k + 1)) / RING_SEGMENTS;
        const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
        rings.push(ca, sa, 0, cb, sb, 0, ca, 0, sa, cb, 0, sb, 0, ca, sa, 0, cb, sb);
      }
      const ringGeometry = new THREE.BufferGeometry();
      ringGeometry.setAttribute('position', new THREE.Float32BufferAttribute(rings, 3));
      const wire = new THREE.LineSegments(
        ringGeometry,
        new THREE.LineBasicMaterial({ color: palette.highlight }),
      );
      shell.applyMatrix4(transform);
      wire.applyMatrix4(transform);
      next.add(shell, wire);
    }

    if (spec.surface) {
      const f = spec.surface;
      const geometry = new THREE.PlaneGeometry(1, 1, SURFACE_CELLS, SURFACE_CELLS);
      const position = geometry.getAttribute('position');
      for (let k = 0; k < position.count; k += 1) {
        const x = spec.x.min + (position.getX(k) + 0.5) * (spec.x.max - spec.x.min);
        const y = spec.y.min + (position.getY(k) + 0.5) * (spec.y.max - spec.y.min);
        const z = Math.min(spec.z.max, Math.max(spec.z.min, f(x, y)));
        position.setXYZ(k, m.x(x), m.y(y), m.z(z));
      }
      geometry.computeVertexNormals();
      next.add(
        new THREE.Mesh(
          geometry,
          new THREE.MeshStandardMaterial({
            color: palette.series[1] ?? palette.highlight,
            transparent: true,
            opacity: 0.32,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
        ),
        new THREE.LineSegments(
          new THREE.WireframeGeometry(geometry),
          new THREE.LineBasicMaterial({
            color: palette.series[1] ?? palette.highlight,
            transparent: true,
            opacity: 0.35,
          }),
        ),
      );
    }
    root.add(next);
    group = next;
  }

  return {
    update(spec, palette) {
      current = spec;
      rebuild(spec, palette);
    },
    hover(raycaster): HoverInfo | null {
      if (!mesh || !current || !maps) return null;
      const hit = raycaster.intersectObject(mesh, false)[0];
      if (hit?.instanceId === undefined) return null;
      const point = current.points[hit.instanceId];
      if (!point) return null;
      const lines = current.describe
        ? current.describe(point, hit.instanceId)
        : [
            ...(current.groups && point.group !== undefined
              ? [current.groups[point.group] ?? '']
              : []),
            `${current.x.name}: ${formatAxisValue(point.x)}`,
            `${current.y.name}: ${formatAxisValue(point.y)}`,
            `${current.z.name}: ${formatAxisValue(point.z)}`,
          ];
      return { lines, value: hit.instanceId };
    },
    dispose() {
      if (group) disposeGroup(group);
      if (frame) disposeGroup(frame);
    },
  };
};

export default cloudBuilder;
