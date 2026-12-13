import * as THREE from 'three';
import { buildAxes, disposeGroup } from '../axes.ts';
import type { Label } from '../labels.ts';
import { paletteSeries, type ScenePalette } from '../palette.ts';
import type { HoverInfo, SceneBuilder } from '../runtime.ts';
import { linearMap, WORLD, type AxisDef } from '../space.ts';
import { formatAxisValue } from './format.ts';

export interface BarsSpec {
  /** Categories along x (left to right), such as the values of X. */
  columns: readonly string[];
  /** Categories along y (front to back), such as the values of Y. One row for a single PMF. */
  rows: readonly string[];
  /** Bar heights indexed [row][column]. */
  values: readonly (readonly number[])[];
  xName: string;
  yName: string;
  z: AxisDef;
  /** single: one color; row: one data color per row, for comparing conditionals. */
  colorBy?: 'single' | 'row';
  /** Cells drawn in the highlight color, as [row, column] pairs. */
  highlight?: readonly (readonly [number, number])[];
  /** Which bars carry their value written on top. */
  valueLabels?: 'highlight' | 'all' | 'none';
  format?: (value: number) => string;
  describe?: (row: number, column: number, value: number) => string[];
  /** When true, clicking a bar reports { row, column } to onSelect. */
  selectable?: boolean;
}

const BAR_FILL = 0.72;
const MIN_HEIGHT = 0.002;
/** Fraction of the remaining height covered per second while bars grow. */
const GROWTH_RATE = 7;
const SETTLED = 1e-3;
/** Values written on top of bars: height above the bar and text size, in world units. */
const VALUE_LIFT = 0.28;
const VALUE_SIZE = 0.22;

/**
 * Bars on a grid of categories: one row for a PMF, several rows for a joint
 * table. Heights ease toward new values, highlighted cells take the
 * highlight color and can show their value on top.
 */
export const barsBuilder: SceneBuilder<BarsSpec> = ({ root, labels, reducedMotion }) => {
  let group: THREE.Group | null = null;
  let mesh: THREE.InstancedMesh | null = null;
  let shape = '';
  let current: BarsSpec | null = null;
  let heights: number[] = [];
  let targets: number[] = [];
  let cell = { width: 1, depth: 1 };
  let valueTexts: Label[] = [];
  const matrix = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();

  const center = (row: number, column: number, columns: number, rows: number) => ({
    x: -WORLD.halfWidth + (column + 0.5) * ((2 * WORLD.halfWidth) / columns),
    y: -WORLD.halfDepth + (row + 0.5) * ((2 * WORLD.halfDepth) / rows),
  });

  function writeMatrices() {
    if (!mesh || !current) return;
    const columns = current.columns.length;
    const rows = current.rows.length;
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const index = row * columns + column;
        const h = Math.max(MIN_HEIGHT, heights[index] ?? 0);
        const at = center(row, column, columns, rows);
        position.set(at.x, at.y, h / 2);
        // Square footprints keep a single-row PMF from turning into long slabs.
        const side = Math.min(cell.width, cell.depth) * BAR_FILL;
        scale.set(side, side, h);
        matrix.compose(position, rotation, scale);
        mesh.setMatrixAt(index, matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  function rebuild(spec: BarsSpec, palette: ScenePalette) {
    if (group) disposeGroup(group);
    labels.clear();
    valueTexts = [];
    const columns = spec.columns.length;
    const rows = spec.rows.length;
    const next = new THREE.Group();
    const zMap = linearMap(spec.z.min, spec.z.max, 0, WORLD.height);
    const xAxis: AxisDef = { name: spec.xName, min: 0, max: columns };
    const yAxis: AxisDef = { name: spec.yName, min: 0, max: rows };
    next.add(
      buildAxes(
        {
          x: xAxis,
          y: yAxis,
          z: spec.z,
          maps: {
            x: linearMap(0, columns, -WORLD.halfWidth, WORLD.halfWidth),
            y: linearMap(0, rows, -WORLD.halfDepth, WORLD.halfDepth),
            z: zMap,
          },
          xCategories: spec.columns,
          yCategories: rows > 1 ? spec.rows : [],
          hideZeroZ: true,
        },
        labels,
        palette,
      ),
    );
    cell = { width: (2 * WORLD.halfWidth) / columns, depth: (2 * WORLD.halfDepth) / rows };
    mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0 }),
      rows * columns,
    );
    next.add(mesh);
    root.add(next);
    group = next;
    heights = Array.from({ length: rows * columns }, () => 0);
    shape = `${rows}x${columns}`;
  }

  function apply(spec: BarsSpec, palette: ScenePalette) {
    if (!mesh) return;
    const columns = spec.columns.length;
    const rows = spec.rows.length;
    const zMap = linearMap(spec.z.min, spec.z.max, 0, WORLD.height);
    const marked = new Set((spec.highlight ?? []).map(([r, c]) => r * columns + c));
    const tint = new THREE.Color();
    targets = [];
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const index = row * columns + column;
        const value = spec.values[row]?.[column] ?? 0;
        targets[index] = Math.max(0, Math.min(WORLD.height, zMap(Math.min(spec.z.max, value))));
        const base =
          spec.colorBy === 'row'
            ? paletteSeries(palette, row)
            : (palette.series[0] ?? palette.text);
        tint.set(marked.has(index) ? palette.highlight : base);
        mesh.setColorAt(index, tint);
      }
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (reducedMotion()) heights = [...targets];

    for (const label of valueTexts) labels.remove(label);
    valueTexts = [];
    const mode = spec.valueLabels ?? 'highlight';
    if (mode !== 'none') {
      const format = spec.format ?? formatAxisValue;
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const index = row * columns + column;
          if (mode === 'highlight' && !marked.has(index)) continue;
          const at = center(row, column, columns, rows);
          const value = spec.values[row]?.[column] ?? 0;
          valueTexts.push(
            labels.add(format(value), [at.x, at.y, (targets[index] ?? 0) + VALUE_LIFT], {
              size: VALUE_SIZE,
              weight: 600,
              plate: true,
            }),
          );
        }
      }
    }
    writeMatrices();
  }

  return {
    update(spec, palette) {
      const nextShape = `${spec.rows.length}x${spec.columns.length}`;
      const prev = current;
      current = spec;
      if (
        !prev ||
        nextShape !== shape ||
        prev.columns !== spec.columns ||
        prev.rows !== spec.rows ||
        prev.z !== spec.z ||
        prev.xName !== spec.xName ||
        prev.yName !== spec.yName ||
        group?.userData.palette !== palette
      ) {
        rebuild(spec, palette);
        if (group) group.userData.palette = palette;
      }
      apply(spec, palette);
    },
    frame(seconds) {
      let moving = false;
      const k = 1 - Math.exp(-GROWTH_RATE * seconds);
      heights = heights.map((h, index) => {
        const target = targets[index] ?? 0;
        const gap = target - h;
        if (Math.abs(gap) < SETTLED) return target;
        moving = true;
        return h + gap * k;
      });
      if (moving || seconds === 0) writeMatrices();
      return moving;
    },
    hover(raycaster): HoverInfo | null {
      if (!mesh || !current) return null;
      const hit = raycaster.intersectObject(mesh, false)[0];
      if (hit?.instanceId === undefined) return null;
      const columns = current.columns.length;
      const row = Math.floor(hit.instanceId / columns);
      const column = hit.instanceId % columns;
      const value = current.values[row]?.[column] ?? 0;
      const format = current.format ?? formatAxisValue;
      const lines = current.describe
        ? current.describe(row, column, value)
        : [
            `${current.xName}: ${current.columns[column] ?? ''}`,
            ...(current.rows.length > 1 ? [`${current.yName}: ${current.rows[row] ?? ''}`] : []),
            `${current.z.name}: ${format(value)}`,
          ];
      return { lines, value: current.selectable ? { row, column } : undefined };
    },
    dispose() {
      if (group) disposeGroup(group);
    },
  };
};

export default barsBuilder;
