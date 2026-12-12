import { useMemo } from 'react';
import {
  FOREST_WINDOWS,
  forestDataset,
  type ExtraKind,
  type ForestData,
  type Region,
  type SplitNode,
} from '../../../lib/ml/forest.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import type { RandomForestConfig } from './schema.ts';

/** Size of the test set used to measure every error shown. */
export const TEST_POINTS = 600;
/** Offset between the seed of the training set and that of the test set. */
const TEST_STREAM = 1_000_003;

/** Colors of class 0 and class 1, shared by points, regions and legends. */
export const CLASS_COLORS = [DATA_COLORS.primary, DATA_COLORS.secondary] as const;

const SUBSCRIPTS = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];

export function defaultFeatureName(j: number): string {
  return `x${SUBSCRIPTS[j + 1] ?? String(j + 1)}`;
}

export interface ForestScenario {
  train: ForestData;
  test: ForestData;
  window: { x: readonly [number, number]; y: readonly [number, number] };
  /** Number of variables. */
  p: number;
  names: string[];
  classes: readonly [string, string];
}

/** Training and test sets of a view, reproducible from the seed. */
export function useForestScenario(
  config: RandomForestConfig,
  conceptId: string,
  defaults: { conjunto?: RandomForestConfig['conjunto']; puntos?: number; ruido?: number } = {},
) {
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const dataset = config.conjunto ?? defaults.conjunto ?? 'lunas';
  const n = config.puntos ?? defaults.puntos ?? 200;
  const noise = config.ruido ?? defaults.ruido ?? 0.3;
  // Arrays are compared by content so a new params object with the same values keeps the data.
  const extrasKey = (config.extras ?? []).join(',');
  const namesKey = (config.variables ?? []).join('|');
  const classesKey = (config.clases ?? []).join('|');
  const scenario = useMemo<ForestScenario>(() => {
    const extras = extrasKey ? (extrasKey.split(',') as ExtraKind[]) : [];
    const p = 2 + extras.length;
    const classes = classesKey.split('|');
    return {
      train: forestDataset(dataset, n, noise, extras, new Random(seed.seed)),
      test: forestDataset(dataset, TEST_POINTS, noise, extras, new Random(seed.seed + TEST_STREAM)),
      window: FOREST_WINDOWS[dataset],
      p,
      names: namesKey
        ? namesKey.split('|')
        : Array.from({ length: p }, (_, j) => defaultFeatureName(j)),
      classes: classesKey ? [classes[0] ?? '', classes[1] ?? ''] : ['Clase A', 'Clase B'],
    };
  }, [dataset, n, noise, extrasKey, namesKey, classesKey, seed.seed]);
  return { seed, scenario, key: `${dataset}|${n}|${noise}|${extrasKey}|${seed.seed}` };
}

/** Feature vector for a location of the plane; the extra variables sit at 0. */
export function planeVector(x1: number, x2: number, p: number): number[] {
  const v = Array.from({ length: p }, () => 0);
  v[0] = x1;
  v[1] = x2;
  return v;
}

export function percent(value: number): string {
  return `${(100 * value).toFixed(1)} %`;
}

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  id: number;
}

function clip(value: number, [low, high]: readonly [number, number]): number {
  return Math.min(high, Math.max(low, value));
}

/** Cut lines of the splits on x1 or x2, limited to the region of each node and to the window. */
export function cutSegments(
  splits: readonly SplitNode[],
  window: ForestScenario['window'],
): Segment[] {
  const segments: Segment[] = [];
  for (const split of splits) {
    const { region } = split;
    if (split.feature === 0) {
      segments.push({
        id: split.id,
        x1: split.threshold,
        x2: split.threshold,
        y1: clip(region.low[1] ?? -Infinity, window.y),
        y2: clip(region.high[1] ?? Infinity, window.y),
      });
    } else if (split.feature === 1) {
      segments.push({
        id: split.id,
        y1: split.threshold,
        y2: split.threshold,
        x1: clip(region.low[0] ?? -Infinity, window.x),
        x2: clip(region.high[0] ?? Infinity, window.x),
      });
    }
  }
  return segments;
}

/** Rectangle of a region on the plane, limited to the window. */
export function regionBox(region: Region, window: ForestScenario['window']) {
  return {
    x0: clip(region.low[0] ?? -Infinity, window.x),
    x1: clip(region.high[0] ?? Infinity, window.x),
    y0: clip(region.low[1] ?? -Infinity, window.y),
    y1: clip(region.high[1] ?? Infinity, window.y),
  };
}

export function mean(values: readonly number[]): number {
  return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}
