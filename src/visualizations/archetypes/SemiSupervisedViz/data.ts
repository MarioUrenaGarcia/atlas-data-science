import { useMemo } from 'react';
import {
  DATASET_WINDOW,
  initialLabeled,
  makeDataset,
  type ClassPoint,
  type DatasetId,
  type MaybeLabel,
} from '../../../lib/ml/semisupervised.ts';
import { Random } from '../../../lib/random/index.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import type { SemiSupervisedConfig } from './schema.ts';

export interface SemiSupervisedData {
  points: ClassPoint[];
  /** Labels known at the start: the true label for the chosen points, null elsewhere. */
  start: MaybeLabel[];
  given: Set<number>;
  window: { x: readonly [number, number]; y: readonly [number, number] };
  dataset: DatasetId;
}

/** Margin around explicit points so none sits on the edge of the plot. */
const EXPLICIT_MARGIN = 0.6;

function explicitData(datos: NonNullable<SemiSupervisedConfig['datos']>, dataset: DatasetId) {
  const points: ClassPoint[] = datos.map((d) => ({ x: d.x, y: d.y, label: d.clase }));
  const given = new Set(datos.map((d, i) => (d.dada ? i : -1)).filter((i) => i >= 0));
  const start: MaybeLabel[] = points.map((p, i) => (given.has(i) ? p.label : null));
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const span = (values: number[]): [number, number] => {
    const low = Math.min(...values) - EXPLICIT_MARGIN;
    const high = Math.max(...values) + EXPLICIT_MARGIN;
    const middle = (low + high) / 2;
    const half = Math.max(1, (high - low) / 2);
    return [middle - half, middle + half];
  };
  return { points, start, given, window: { x: span(xs), y: span(ys) }, dataset };
}

/** Offset separating the stream that picks the labeled points from the one that draws the data. */
const LABEL_STREAM = 7919;

/** Dataset and initial labeled set of a view, reproducible from the seed. */
export function useSemiSupervisedData(
  config: SemiSupervisedConfig,
  conceptId: string,
  fallback: DatasetId,
) {
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const dataset = config.conjunto ?? fallback;
  const n = config.puntos ?? 120;
  const noise = config.ruido ?? 0.1;
  const perClass = config.etiquetados ?? 3;
  const datos = config.datos;
  const data = useMemo<SemiSupervisedData>(() => {
    if (datos) return explicitData(datos, dataset);
    const points = makeDataset(dataset, n, noise, new Random(seed.seed));
    const chosen = initialLabeled(points, perClass, new Random(seed.seed + LABEL_STREAM));
    const start: MaybeLabel[] = points.map(() => null);
    for (const i of chosen) start[i] = points[i]?.label ?? null;
    return { points, start, given: new Set(chosen), window: DATASET_WINDOW[dataset], dataset };
  }, [datos, dataset, n, noise, perClass, seed.seed]);
  const shape = datos ? JSON.stringify(datos) : `${dataset}|${n}|${noise}|${perClass}`;
  return { seed, data, key: `${shape}|${seed.seed}` };
}

export function countWhere<T>(
  items: readonly T[],
  test: (item: T, index: number) => boolean,
): number {
  let count = 0;
  items.forEach((item, index) => {
    if (test(item, index)) count += 1;
  });
  return count;
}

export function percent(value: number): string {
  return `${(100 * value).toFixed(1)} %`;
}
