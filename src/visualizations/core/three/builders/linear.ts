import * as THREE from 'three';
import { disposeGroup } from '../axes.ts';
import {
  applyMatrix3,
  IDENTITY3,
  imageSemiAxes,
  interpolateMatrix,
  isPlanar,
  toMatrix3,
  type Matrix2,
  type Matrix3,
} from '../linearMath.ts';
import { paletteSeries, type ScenePalette } from '../palette.ts';
import type { HoverInfo, SceneBuilder } from '../runtime.ts';
import { WORLD, type Vec3 } from '../space.ts';
import { formatAxisValue } from './format.ts';

/** Color of an element: a data series index or the highlight color. */
export type LinearTone = number | 'highlight';

export interface LinearArrow {
  to: Vec3;
  from?: Vec3;
  label?: string;
  tone?: LinearTone;
  /** Moves with the matrix, like the grid; otherwise it stays fixed. */
  transformed?: boolean;
}

export interface LinearPlane {
  normal: Vec3;
  /** A point of the plane; the origin when omitted. */
  point?: Vec3;
  tone?: LinearTone;
  label?: string;
}

export interface LinearCurve {
  points: readonly Vec3[];
  tone?: LinearTone;
  transformed?: boolean;
}

export interface LinearPoint {
  at: Vec3;
  label?: string;
  tone?: LinearTone;
  transformed?: boolean;
}

export interface LinearSpaceSpec {
  /** The axes run from -extent to extent in every direction, with the same scale. */
  extent: number;
  /** Linear map shown with weight t: each point x goes to ((1 - t) I + t A) x. */
  /** 3x3, or 2x2 for a map of the plane: then the grid, square and circle live in z = 0. */
  matrix?: Matrix3 | Matrix2;
  t?: number;
  /** Integer lattice lines in the three coordinate planes, moved by the matrix. */
  grid?: boolean;
  /** Unit cube [0, 1]³ moved by the matrix; its volume becomes |det A|. */
  unitCube?: boolean;
  /** Unit sphere moved into an ellipsoid, with its semi-axes drawn. */
  unitSphere?: boolean;
  arrows?: readonly LinearArrow[];
  planes?: readonly LinearPlane[];
  curves?: readonly LinearCurve[];
  points?: readonly LinearPoint[];
}

const AXIS_NAMES = ['x', 'y', 'z'] as const;
const ARROW_HEAD = 0.22;
const ARROW_HEAD_WIDTH = 0.12;
const LABEL_SIZE = 0.26;
const LABEL_OFFSET = 0.3;
const POINT_RADIUS = 0.07;
const GRID_OPACITY = 0.35;
const CUBE_OPACITY = 0.8;
/** Semi-axes with a z component below this lie in the plane of a 2x2 map. */
const PLANAR_EPSILON = 1e-9;
const SUBSCRIPTS = ['₁', '₂', '₃'];
const FILL_OPACITY = 0.18;
const PLANE_OPACITY = 0.2;
const TICK_SIZE = 0.2;
/** A plane larger than the cube diagonal, clipped to the cube by the material. */
const PLANE_SPAN = 2 * Math.sqrt(3);

function tone(palette: ScenePalette, value: LinearTone | undefined): string {
  return value === 'highlight' ? palette.highlight : paletteSeries(palette, value ?? 0);
}

/**
 * Three-dimensional coordinate space with equal scales on the three axes,
 * for linear algebra: vectors, planes, curves and a lattice, unit cube and
 * unit sphere that a matrix deforms continuously as t goes from 0 to 1.
 */
export const linearBuilder: SceneBuilder<LinearSpaceSpec> = ({ root, labels }) => {
  let group: THREE.Group | null = null;
  let pickable: { mesh: THREE.Mesh; text: string }[] = [];

  function build(spec: LinearSpaceSpec, palette: ScenePalette) {
    if (group) disposeGroup(group);
    labels.clear();
    pickable = [];
    const next = new THREE.Group();
    // Equal scale on every axis keeps angles and lengths true; the cube sits on the box height.
    const scale = WORLD.halfWidth / spec.extent;
    next.position.z = WORLD.height / 2;
    const planar = isPlanar(spec.matrix);
    const m = spec.matrix ? interpolateMatrix(toMatrix3(spec.matrix), spec.t ?? 1) : IDENTITY3;
    const move = (v: Vec3, transformed = true) => (transformed ? applyMatrix3(m, v) : v);
    const world = (v: Vec3) => new THREE.Vector3(v[0] * scale, v[1] * scale, v[2] * scale);
    const matrix4 = new THREE.Matrix4().set(
      m[0][0],
      m[0][1],
      m[0][2],
      0,
      m[1][0],
      m[1][1],
      m[1][2],
      0,
      m[2][0],
      m[2][1],
      m[2][2],
      0,
      0,
      0,
      0,
      1,
    );
    const toWorld = new THREE.Matrix4().makeScale(scale, scale, scale).multiply(matrix4);
    const half = spec.extent * scale;
    const clipping = [0, 1, 2].flatMap((axis) => {
      const n = new THREE.Vector3();
      n.setComponent(axis, 1);
      return [new THREE.Plane(n.clone().negate(), half), new THREE.Plane(n.clone(), half)];
    });
    // Clipping planes live in world space, and the group is lifted to the middle of the box.
    clipping.forEach((plane) => plane.translate(new THREE.Vector3(0, 0, WORLD.height / 2)));

    const segments = (points: number[], color: string, opacity = 1) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      return new THREE.LineSegments(
        geometry,
        new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }),
      );
    };

    const axes: number[] = [];
    const ticks: number[] = [];
    const n = Math.floor(spec.extent);
    AXIS_NAMES.forEach((name, axis) => {
      const end = new THREE.Vector3();
      end.setComponent(axis, half);
      axes.push(...end.clone().negate().toArray(), ...end.toArray());
      const tip = end.clone().multiplyScalar(1 + LABEL_OFFSET / half);
      labels.add(name, [tip.x, tip.y, tip.z + WORLD.height / 2], { size: LABEL_SIZE, weight: 600 });
      for (let k = -n; k <= n; k += 1) {
        if (k === 0) continue;
        const at = new THREE.Vector3();
        at.setComponent(axis, k * scale);
        const across = new THREE.Vector3();
        across.setComponent(axis === 2 ? 0 : 2, TICK_SIZE / 2);
        ticks.push(...at.clone().sub(across).toArray(), ...at.clone().add(across).toArray());
      }
    });
    next.add(segments(axes, palette.axis), segments(ticks, palette.axis));
    // Faint outline of the visible region, which is also where planes are clipped:
    // the square of z = 0 for a map of the plane, the cube otherwise.
    next.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(
          planar
            ? new THREE.PlaneGeometry(2 * half, 2 * half)
            : new THREE.BoxGeometry(2 * half, 2 * half, 2 * half),
        ),
        new THREE.LineBasicMaterial({
          color: palette.grid,
          transparent: true,
          opacity: CUBE_OPACITY,
        }),
      ),
    );

    if (spec.grid) {
      const lines: number[] = [];
      // A map of the plane only has the lattice of z = 0; a map of space has all three planes.
      const planes: readonly (readonly [0 | 1 | 2, 0 | 1 | 2])[] = planar
        ? [[0, 1]]
        : [
            [0, 1],
            [0, 2],
            [1, 2],
          ];
      for (const [a, b] of planes) {
        for (let k = -n; k <= n; k += 1) {
          for (const along of [a, b]) {
            const across = along === a ? b : a;
            const p: [number, number, number] = [0, 0, 0];
            const q: [number, number, number] = [0, 0, 0];
            p[across] = k;
            q[across] = k;
            p[along] = -n;
            q[along] = n;
            lines.push(...world(move(p)).toArray(), ...world(move(q)).toArray());
          }
        }
      }
      next.add(segments(lines, palette.muted, GRID_OPACITY));
    }

    if (spec.unitCube) {
      // In the plane the unit cube becomes the unit square, whose area turns into |det A|.
      const box = (
        planar
          ? new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0)
          : new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5)
      ).applyMatrix4(toWorld);
      next.add(
        new THREE.Mesh(
          box,
          new THREE.MeshStandardMaterial({
            color: palette.highlight,
            transparent: true,
            opacity: FILL_OPACITY,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
        ),
        new THREE.LineSegments(
          new THREE.EdgesGeometry(box),
          new THREE.LineBasicMaterial({ color: palette.highlight }),
        ),
      );
    }

    if (spec.unitSphere) {
      const sphere = (
        planar ? new THREE.CircleGeometry(1, 96) : new THREE.SphereGeometry(1, 40, 24)
      ).applyMatrix4(toWorld);
      next.add(
        new THREE.Mesh(
          sphere,
          new THREE.MeshStandardMaterial({
            color: paletteSeries(palette, 0),
            transparent: true,
            opacity: FILL_OPACITY,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
        ),
      );
      const axesLines: number[] = [];
      // In the plane the z direction keeps length 1 and is not part of the ellipse.
      const semiAxes = imageSemiAxes(m).filter(
        (axis) => !planar || Math.abs(axis[2]) < PLANAR_EPSILON,
      );
      semiAxes.forEach((axis, index) => {
        axesLines.push(
          ...world([-axis[0], -axis[1], -axis[2]]).toArray(),
          ...world(axis).toArray(),
        );
        const length = Math.hypot(...axis);
        const tip = world(axis).multiplyScalar(
          1 + LABEL_OFFSET / Math.max(LABEL_OFFSET, length * scale),
        );
        labels.add(
          `σ${SUBSCRIPTS[index] ?? index + 1} = ${formatAxisValue(length)}`,
          [tip.x, tip.y, tip.z + WORLD.height / 2],
          { size: LABEL_SIZE, weight: 600, plate: true, color: (p) => p.text },
        );
      });
      next.add(segments(axesLines, palette.highlight));
    }

    for (const plane of spec.planes ?? []) {
      const normal = new THREE.Vector3(...plane.normal).normalize();
      const center = world(plane.point ?? [0, 0, 0]);
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(PLANE_SPAN * half, PLANE_SPAN * half),
        new THREE.MeshStandardMaterial({
          color: tone(palette, plane.tone),
          transparent: true,
          opacity: PLANE_OPACITY,
          depthWrite: false,
          side: THREE.DoubleSide,
          clippingPlanes: clipping,
        }),
      );
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      mesh.position.copy(center);
      next.add(mesh);
      if (plane.label) {
        labels.add(plane.label, [center.x, center.y, center.z + WORLD.height / 2 + LABEL_OFFSET], {
          size: LABEL_SIZE,
          plate: true,
        });
      }
    }

    for (const curve of spec.curves ?? []) {
      const points = curve.points.map((p) => world(move(p, curve.transformed ?? false)));
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      next.add(
        new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: tone(palette, curve.tone) })),
      );
    }

    for (const arrow of spec.arrows ?? []) {
      const transformed = arrow.transformed ?? false;
      const from = world(move(arrow.from ?? [0, 0, 0], transformed));
      const to = world(move(arrow.to, transformed));
      const direction = to.clone().sub(from);
      const length = direction.length();
      if (length < 1e-9) continue;
      const color = tone(palette, arrow.tone);
      const helper = new THREE.ArrowHelper(
        direction.normalize(),
        from,
        length,
        color,
        Math.min(ARROW_HEAD, length * 0.4),
        ARROW_HEAD_WIDTH,
      );
      next.add(helper);
      if (arrow.label) {
        const tip = to.clone().add(direction.clone().multiplyScalar(LABEL_OFFSET));
        labels.add(arrow.label, [tip.x, tip.y, tip.z + WORLD.height / 2], {
          size: LABEL_SIZE,
          weight: 600,
          plate: true,
        });
      }
    }

    for (const point of spec.points ?? []) {
      const at = world(move(point.at, point.transformed ?? false));
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(POINT_RADIUS, 16, 12),
        new THREE.MeshStandardMaterial({ color: tone(palette, point.tone) }),
      );
      mesh.position.copy(at);
      next.add(mesh);
      const coordinates = move(point.at, point.transformed ?? false)
        .map((value) => formatAxisValue(value))
        .join(', ');
      pickable.push({ mesh, text: `${point.label ?? 'punto'}: (${coordinates})` });
      if (point.label) {
        labels.add(point.label, [at.x, at.y, at.z + WORLD.height / 2 + LABEL_OFFSET], {
          size: LABEL_SIZE,
          plate: true,
        });
      }
    }

    root.add(next);
    group = next;
  }

  return {
    update(spec, palette) {
      build(spec, palette);
    },
    hover(raycaster): HoverInfo | null {
      const hit = raycaster.intersectObjects(
        pickable.map((item) => item.mesh),
        false,
      )[0];
      const item = hit ? pickable.find((entry) => entry.mesh === hit.object) : undefined;
      return item ? { lines: [item.text] } : null;
    },
    dispose() {
      if (group) disposeGroup(group);
    },
  };
};

export default linearBuilder;
