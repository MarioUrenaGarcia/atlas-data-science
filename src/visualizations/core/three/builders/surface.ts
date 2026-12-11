import * as THREE from 'three';
import { contourSegments } from '../../../../lib/multivariable/index.ts';
import { buildAxes, disposeGroup } from '../axes.ts';
import type { ScenePalette } from '../palette.ts';
import type { HoverInfo, SceneBuilder } from '../runtime.ts';
import { boxMaps, WORLD, type AxisDef, type BoxMaps } from '../space.ts';
import { formatAxisValue } from './format.ts';

export interface SurfaceSlice {
  /** The coordinate held fixed: a slice at x = value runs along y, and vice versa. */
  axis: 'x' | 'y';
  value: number;
}

export interface SurfaceSpec {
  f: (x: number, y: number) => number;
  x: AxisDef;
  y: AxisDef;
  /** Height axis; values above z.max are clipped to the top of the box. */
  z: AxisDef;
  /** Grid cells per side. */
  resolution?: number;
  /** Contour levels in units of f, drawn on the surface and projected on the floor. */
  levels?: readonly number[];
  /** Level drawn thicker in the highlight color, such as the level of the point. */
  highlightLevel?: number | null;
  point?: { x: number; y: number; label?: string } | null;
  slice?: SurfaceSlice | null;
  /** Polyline over the domain lifted onto the surface, such as an optimizer path. */
  path?: readonly (readonly [number, number])[] | null;
  /** Text shown under the pointer; defaults to the three coordinates. */
  describe?: (x: number, y: number, z: number) => string[];
  /** When true, clicking the surface reports { x, y } to onSelect. */
  selectable?: boolean;
}

const DEFAULT_RESOLUTION = 72;
const WIRE_LINES = 12;
const LIFT = 0.012;
const SLICE_SAMPLES = 160;
const TUBE_RADIUS = 0.035;
const POINT_RADIUS = 0.09;
/** Finer grid for the highlighted level, which is drawn alone and must look smooth. */
const HIGHLIGHT_GRID = 90;
const POINT_LABEL_SIZE = 0.26;

const color = (value: string) => new THREE.Color(value);

function heightRamp(palette: ScenePalette): (t: number) => THREE.Color {
  const low = color(palette.surface2).lerp(color(palette.series[5] ?? palette.neutral), 0.35);
  const mid = color(palette.series[5] ?? palette.neutral);
  const high = color(palette.series[0] ?? palette.text);
  return (t) => {
    const k = Math.max(0, Math.min(1, t));
    return k < 0.5 ? low.clone().lerp(mid, k * 2) : mid.clone().lerp(high, (k - 0.5) * 2);
  };
}

function segmentsGeometry(points: number[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return geometry;
}

function tube(points: THREE.Vector3[], tint: string, radius = TUBE_RADIUS): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(curve, Math.max(8, points.length * 2), radius, 8, false);
  return new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.35 }),
  );
}

/**
 * Surface z = f(x, y) colored by height, with a light wire grid, contour
 * lines on the surface and on the floor, and optional highlighted point,
 * slice (a vertical plane with the curve it cuts) and path.
 */
export const surfaceBuilder: SceneBuilder<SurfaceSpec> = ({ root, labels }) => {
  let base: THREE.Group | null = null;
  let overlay: THREE.Group | null = null;
  let mesh: THREE.Mesh | null = null;
  let maps: BoxMaps | null = null;
  let previous: { spec: SurfaceSpec; palette: ScenePalette } | null = null;
  let current: SurfaceSpec | null = null;

  const height = (spec: SurfaceSpec, m: BoxMaps, x: number, y: number) => {
    const value = spec.f(x, y);
    const clipped = Number.isFinite(value) ? Math.min(spec.z.max, Math.max(spec.z.min, value)) : 0;
    return m.z(clipped);
  };

  function buildBase(spec: SurfaceSpec, palette: ScenePalette) {
    if (base) disposeGroup(base);
    labels.clear();
    const group = new THREE.Group();
    const m = boxMaps(spec.x, spec.y, spec.z);
    maps = m;
    const n = spec.resolution ?? DEFAULT_RESOLUTION;
    const positions = new Float32Array((n + 1) * (n + 1) * 3);
    const colors = new Float32Array((n + 1) * (n + 1) * 3);
    const ramp = heightRamp(palette);
    for (let j = 0; j <= n; j += 1) {
      for (let i = 0; i <= n; i += 1) {
        const x = spec.x.min + ((spec.x.max - spec.x.min) * i) / n;
        const y = spec.y.min + ((spec.y.max - spec.y.min) * j) / n;
        const z = height(spec, m, x, y);
        const k = (j * (n + 1) + i) * 3;
        positions[k] = m.x(x);
        positions[k + 1] = m.y(y);
        positions[k + 2] = z;
        const tint = ramp(z / WORLD.height);
        colors[k] = tint.r;
        colors[k + 1] = tint.g;
        colors[k + 2] = tint.b;
      }
    }
    const index: number[] = [];
    for (let j = 0; j < n; j += 1) {
      for (let i = 0; i < n; i += 1) {
        const a = j * (n + 1) + i;
        const b = a + 1;
        const c = a + n + 1;
        const d = c + 1;
        index.push(a, b, d, a, d, c);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.75,
        metalness: 0,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    );
    group.add(mesh);

    const wire: number[] = [];
    const every = Math.max(1, Math.round(n / WIRE_LINES));
    const vertex = (i: number, j: number) => {
      const k = (j * (n + 1) + i) * 3;
      return [positions[k] ?? 0, positions[k + 1] ?? 0, (positions[k + 2] ?? 0) + LIFT];
    };
    for (let line = 0; line <= n; line += every) {
      for (let s = 0; s < n; s += 1) {
        wire.push(...vertex(line, s), ...vertex(line, s + 1));
        wire.push(...vertex(s, line), ...vertex(s + 1, line));
      }
    }
    group.add(
      new THREE.LineSegments(
        segmentsGeometry(wire),
        new THREE.LineBasicMaterial({ color: palette.text, transparent: true, opacity: 0.16 }),
      ),
    );

    const domain: [[number, number], [number, number]] = [
      [spec.x.min, spec.x.max],
      [spec.y.min, spec.y.max],
    ];
    const onSurface: number[] = [];
    const onFloor: number[] = [];
    for (const level of spec.levels ?? []) {
      const z = m.z(Math.min(spec.z.max, level)) + LIFT * 2;
      for (const segment of contourSegments(spec.f, domain, level, n, n)) {
        const ax = m.x(segment.a[0]);
        const ay = m.y(segment.a[1]);
        const bx = m.x(segment.b[0]);
        const by = m.y(segment.b[1]);
        onSurface.push(ax, ay, z, bx, by, z);
        onFloor.push(ax, ay, LIFT, bx, by, LIFT);
      }
    }
    if (onSurface.length > 0) {
      group.add(
        new THREE.LineSegments(
          segmentsGeometry(onSurface),
          new THREE.LineBasicMaterial({ color: palette.text, transparent: true, opacity: 0.55 }),
        ),
        new THREE.LineSegments(
          segmentsGeometry(onFloor),
          new THREE.LineBasicMaterial({ color: palette.series[0] ?? palette.text }),
        ),
      );
    }
    group.add(buildAxes({ x: spec.x, y: spec.y, z: spec.z, maps: m }, labels, palette));
    root.add(group);
    base = group;
  }

  function buildOverlay(spec: SurfaceSpec, palette: ScenePalette, m: BoxMaps) {
    if (overlay) disposeGroup(overlay);
    const group = new THREE.Group();
    const accent = palette.highlight;
    const domain: [[number, number], [number, number]] = [
      [spec.x.min, spec.x.max],
      [spec.y.min, spec.y.max],
    ];

    if (spec.highlightLevel !== null && spec.highlightLevel !== undefined) {
      const level = spec.highlightLevel;
      const z = m.z(Math.min(spec.z.max, level)) + LIFT * 3;
      const points: number[] = [];
      for (const segment of contourSegments(
        spec.f,
        domain,
        level,
        HIGHLIGHT_GRID,
        HIGHLIGHT_GRID,
      )) {
        points.push(m.x(segment.a[0]), m.y(segment.a[1]), z);
        points.push(m.x(segment.b[0]), m.y(segment.b[1]), z);
      }
      group.add(
        new THREE.LineSegments(
          segmentsGeometry(points),
          new THREE.LineBasicMaterial({ color: accent }),
        ),
      );
    }

    if (spec.slice) {
      const { axis, value } = spec.slice;
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(
          2 * (axis === 'x' ? WORLD.halfDepth : WORLD.halfWidth),
          WORLD.height,
        ),
        new THREE.MeshBasicMaterial({
          color: accent,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      // Standing the plane up puts its width along world x; a quarter turn about z moves it to y.
      plane.rotation.x = Math.PI / 2;
      if (axis === 'x') {
        plane.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), Math.PI / 2);
        plane.position.set(m.x(value), 0, WORLD.height / 2);
      } else {
        plane.position.set(0, m.y(value), WORLD.height / 2);
      }
      group.add(plane);
      const points: THREE.Vector3[] = [];
      for (let s = 0; s <= SLICE_SAMPLES; s += 1) {
        const t = s / SLICE_SAMPLES;
        const x = axis === 'x' ? value : spec.x.min + (spec.x.max - spec.x.min) * t;
        const y = axis === 'y' ? value : spec.y.min + (spec.y.max - spec.y.min) * t;
        points.push(new THREE.Vector3(m.x(x), m.y(y), height(spec, m, x, y) + LIFT * 3));
      }
      group.add(tube(points, accent));
    }

    if (spec.path && spec.path.length > 1) {
      const points = spec.path.map(
        ([x, y]) => new THREE.Vector3(m.x(x), m.y(y), height(spec, m, x, y) + LIFT * 4),
      );
      group.add(tube(points, palette.series[1] ?? accent, TUBE_RADIUS * 0.8));
    }

    if (spec.point) {
      const { x, y } = spec.point;
      const top = height(spec, m, x, y);
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(POINT_RADIUS, 24, 16),
        new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.3 }),
      );
      sphere.position.set(m.x(x), m.y(y), top + POINT_RADIUS * 0.6);
      const post = new THREE.Line(
        segmentsGeometry([m.x(x), m.y(y), LIFT, m.x(x), m.y(y), top]),
        new THREE.LineDashedMaterial({ color: palette.text, dashSize: 0.08, gapSize: 0.06 }),
      );
      post.computeLineDistances();
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(POINT_RADIUS * 0.9, POINT_RADIUS * 1.4, 32),
        new THREE.MeshBasicMaterial({ color: accent, side: THREE.DoubleSide }),
      );
      ring.position.set(m.x(x), m.y(y), LIFT);
      group.add(sphere, post, ring);
    }
    root.add(group);
    overlay = group;
  }

  let pointLabel: ReturnType<typeof labels.add> | null = null;

  return {
    update(spec, palette) {
      current = spec;
      const prev = previous;
      const rebuildBase =
        !prev ||
        !maps ||
        prev.palette !== palette ||
        prev.spec.f !== spec.f ||
        prev.spec.x !== spec.x ||
        prev.spec.y !== spec.y ||
        prev.spec.z !== spec.z ||
        prev.spec.resolution !== spec.resolution ||
        prev.spec.levels !== spec.levels;
      if (rebuildBase) {
        buildBase(spec, palette);
        pointLabel = null;
      }
      if (!maps) return;
      buildOverlay(spec, palette, maps);
      if (spec.point?.label) {
        const at: [number, number, number] = [
          maps.x(spec.point.x),
          maps.y(spec.point.y),
          height(spec, maps, spec.point.x, spec.point.y) + 0.45,
        ];
        if (!pointLabel) {
          pointLabel = labels.add(spec.point.label, at, {
            plate: true,
            weight: 600,
            size: POINT_LABEL_SIZE,
            color: (p) => p.text,
          });
        } else {
          pointLabel.setText(spec.point.label);
          pointLabel.setPosition(at);
          pointLabel.setVisible(true);
        }
      } else {
        pointLabel?.setVisible(false);
      }
      previous = { spec, palette };
    },
    hover(raycaster): HoverInfo | null {
      if (!mesh || !maps || !current) return null;
      const hit = raycaster.intersectObject(mesh, false)[0];
      if (!hit) return null;
      const x = maps.x.invert(hit.point.x);
      const y = maps.y.invert(hit.point.y);
      const z = current.f(x, y);
      const lines = current.describe
        ? current.describe(x, y, z)
        : [
            `${current.x.name}: ${formatAxisValue(x)}`,
            `${current.y.name}: ${formatAxisValue(y)}`,
            `${current.z.name}: ${formatAxisValue(z)}`,
          ];
      return { lines, value: current.selectable ? { x, y } : undefined };
    },
    dispose() {
      if (base) disposeGroup(base);
      if (overlay) disposeGroup(overlay);
    },
  };
};

export default surfaceBuilder;
