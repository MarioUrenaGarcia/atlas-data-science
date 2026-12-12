import * as THREE from 'three';
import type { LabelSet } from './labels.ts';
import type { ScenePalette } from './palette.ts';
import { axisTicks, tickText, WORLD, type AxisDef, type BoxMaps } from './space.ts';

const TICK_LENGTH = 0.12;
const LABEL_GAP = 0.38;
const NAME_GAP = 0.95;
/** Space between the first x tick and the end of the x axis name. */
const X_NAME_GAP = 0.45;
/** Distance from the front edge to the x name when it has to go under the ticks. */
const X_NAME_BELOW = 1.05;
const TICK_SIZE = 0.24;
const NAME_SIZE = 0.3;

export interface AxesSpec {
  x: AxisDef;
  y: AxisDef;
  z: AxisDef;
  maps: BoxMaps;
  /** Floor grid lines at every tick of x and y. */
  grid?: boolean;
  /** Leaves the zero of the vertical axis unlabeled, where the floor already says it. */
  hideZeroZ?: boolean;
  /** Category names drawn instead of numbers, for bar charts. */
  xCategories?: readonly string[];
  yCategories?: readonly string[];
}

function lineSegments(points: number[], color: string, opacity = 1): THREE.LineSegments {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
  });
  return new THREE.LineSegments(geometry, material);
}

/**
 * Floor grid, axis lines, numbered ticks and axis names around the chart
 * box. x runs along the front edge, y along the right edge and z up the back
 * left corner, the arrangement that keeps all three readable from the
 * default camera.
 */
export function buildAxes(spec: AxesSpec, labels: LabelSet, palette: ScenePalette): THREE.Group {
  const group = new THREE.Group();
  group.name = 'axes';
  const { maps } = spec;
  const W = WORLD.halfWidth;
  const D = WORLD.halfDepth;
  const H = WORLD.height;

  const xValues = spec.xCategories ? [] : axisTicks(spec.x);
  const yValues = spec.yCategories ? [] : axisTicks(spec.y);
  const zValues = axisTicks(spec.z).filter((value) => !(spec.hideZeroZ && value === 0));

  if (spec.grid ?? true) {
    const grid: number[] = [];
    for (const value of xValues) grid.push(maps.x(value), -D, 0, maps.x(value), D, 0);
    for (const value of yValues) grid.push(-W, maps.y(value), 0, W, maps.y(value), 0);
    group.add(lineSegments(grid, palette.grid));
  }

  const frame = [-W, -D, 0, W, -D, 0, W, -D, 0, W, D, 0, -W, D, 0, -W, D, H];
  group.add(lineSegments(frame, palette.axis));

  const ticks: number[] = [];
  for (const value of xValues) {
    const x = maps.x(value);
    ticks.push(x, -D, 0, x, -D - TICK_LENGTH, 0);
    labels.add(tickText(spec.x, value), [x, -D - LABEL_GAP, 0], {
      size: TICK_SIZE,
      color: (p) => p.muted,
      cull: true,
      push: [0, -0.5, 0],
    });
  }
  for (const value of yValues) {
    const y = maps.y(value);
    ticks.push(W, y, 0, W + TICK_LENGTH, y, 0);
    labels.add(tickText(spec.y, value), [W + LABEL_GAP, y, 0], {
      size: TICK_SIZE,
      color: (p) => p.muted,
      cull: true,
      anchor: 'left',
    });
  }
  for (const value of zValues) {
    const z = maps.z(value);
    ticks.push(-W, D, z, -W - TICK_LENGTH, D, z);
    labels.add(tickText(spec.z, value), [-W - LABEL_GAP, D, z], {
      size: TICK_SIZE,
      color: (p) => p.muted,
      cull: true,
      anchor: 'right',
    });
  }
  spec.xCategories?.forEach((name, index, all) => {
    const x = -W + ((index + 0.5) * 2 * W) / all.length;
    labels.add(name, [x, -D - LABEL_GAP, 0], {
      size: TICK_SIZE,
      color: (p) => p.muted,
      cull: true,
      push: [0, -0.5, 0],
    });
  });
  spec.yCategories?.forEach((name, index, all) => {
    const y = -D + ((index + 0.5) * 2 * D) / all.length;
    labels.add(name, [W + LABEL_GAP, y, 0], {
      size: TICK_SIZE,
      color: (p) => p.muted,
      cull: true,
      anchor: 'left',
    });
  });
  group.add(lineSegments(ticks, palette.axis));

  // The tick row runs diagonally on screen, so a centered name under it would cross the
  // numbers; it starts the row instead, just before its first tick.
  labels.add(spec.x.name, [-W - X_NAME_GAP, -D - LABEL_GAP, 0], {
    size: NAME_SIZE,
    weight: 600,
    anchor: 'right',
    // On narrow canvases the name moves under the ticks, which give way where it covers them.
    fallback: { at: [0, -D - X_NAME_BELOW, 0] },
  });
  // The y name sits past the far end of its axis so it never collides with the tick numbers.
  labels.add(spec.y.name, [W + LABEL_GAP, D + NAME_GAP * 0.7, 0], {
    size: NAME_SIZE,
    weight: 600,
    anchor: 'left',
  });
  labels.add(spec.z.name, [-W, D, H + 0.45], { size: NAME_SIZE, weight: 600 });
  return group;
}

/**
 * Releases the geometries, materials and instance buffers of a group and
 * removes it from its parent.
 */
export function disposeGroup(group: THREE.Object3D): void {
  group.traverse((object) => {
    // Instanced meshes own their matrix and color buffers on the GPU besides the geometry.
    if ((object as THREE.InstancedMesh).isInstancedMesh) (object as THREE.InstancedMesh).dispose();
    const mesh = object as THREE.Mesh;
    mesh.geometry?.dispose();
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(material)) material.forEach((item) => item.dispose());
    else material?.dispose();
  });
  group.removeFromParent();
}
