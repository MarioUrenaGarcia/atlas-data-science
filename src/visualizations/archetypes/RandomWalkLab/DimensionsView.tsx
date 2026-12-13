import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { latticeStep, POLYA_RETURN_PROBABILITY } from '../../../lib/stochastic/walks.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import { TrailCanvas } from './TrailCanvas.tsx';

const SWEEP_SECONDS = 15;
/** Radians of 3D rotation per revealed step, so the cloud turns slowly while it grows. */
const ROTATION_PER_STEP = 0.0004;

interface DimensionsViewProps {
  title: string;
  dimension: 2 | 3;
  steps: number;
  seed: number;
}

interface WalkSummary {
  coordinates: Int32Array;
  /** Distance to the origin after each step. */
  distance: Float64Array;
  /** Number of returns to the origin up to each step. */
  returns: Int32Array;
  /** Number of distinct sites visited up to each step. */
  range: Int32Array;
  extent: number;
}

function simulateLatticeWalk(dimension: 2 | 3, steps: number, random: Random): WalkSummary {
  const coordinates = new Int32Array((steps + 1) * dimension);
  const distance = new Float64Array(steps + 1);
  const returns = new Int32Array(steps + 1);
  const range = new Int32Array(steps + 1);
  const visited = new Set<string>(['0,0,0']);
  range[0] = 1;
  let extent = 1;
  const position = [0, 0, 0];
  for (let n = 1; n <= steps; n += 1) {
    const { axis, sign } = latticeStep(dimension, random);
    position[axis] = (position[axis] ?? 0) + sign;
    let squared = 0;
    for (let d = 0; d < dimension; d += 1) {
      const value = position[d] ?? 0;
      coordinates[n * dimension + d] = value;
      squared += value * value;
      extent = Math.max(extent, Math.abs(value));
    }
    distance[n] = Math.sqrt(squared);
    returns[n] = (returns[n - 1] ?? 0) + (squared === 0 ? 1 : 0);
    visited.add(position.join(','));
    range[n] = visited.size;
  }
  return { coordinates, distance, returns, range, extent };
}

/**
 * A walk on the square or cubic lattice leaves a trail. In the plane it keeps
 * coming back over its own path and eventually returns to the origin; in
 * space it wanders off and most visited sites are new. The distance to the
 * origin grows like sqrt(n) in both cases.
 */
export function DimensionsView({
  title,
  dimension: initialDimension,
  steps: initialSteps,
  seed: initialSeed,
}: DimensionsViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'select',
          key: 'dimension',
          label: 'Dimensión',
          options: [
            { value: '2', label: 'Plano (dos dimensiones)' },
            { value: '3', label: 'Espacio (tres dimensiones)' },
          ],
          default: String(initialDimension),
        },
        {
          type: 'number',
          key: 'pasos',
          label: 'Pasos',
          symbol: 'n',
          min: 100,
          max: 20000,
          step: 100,
          default: initialSteps,
        },
      ]),
    [initialDimension, initialSteps],
  );
  const parameters = useParameters(definitions);
  const dimension = (parameters.values.dimension === '3' ? 3 : 2) as 2 | 3;
  const steps = parameters.values.pasos;
  const seed = useSeed(initialSeed);
  const walk = useMemo(
    () => simulateLatticeWalk(dimension, steps, new Random(seed.seed)),
    [dimension, steps, seed.seed],
  );
  const { shown: n, playback } = useReveal(
    steps,
    steps / SWEEP_SECONDS,
    `${dimension}|${steps}|${seed.seed}`,
    0,
  );
  const distance = walk.distance[n] ?? 0;
  const returns = walk.returns[n] ?? 0;
  const range = walk.range[n] ?? 1;

  const description =
    `Caminata en ${dimension} dimensiones después de ${n} pasos: distancia al origen ${formatNumber(distance, 1)} (√n = ${formatNumber(Math.sqrt(n), 1)}), ` +
    `${returns} regresos al origen y ${range} sitios distintos visitados, ${formatNumber(range / Math.max(1, n + 1), 2)} por paso.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Paso n', value: `${n} de ${steps}` },
        {
          label: 'Distancia al origen',
          value: formatNumber(distance, 2),
          color: DATA_COLORS.secondary,
        },
        { label: '√n', value: formatNumber(Math.sqrt(n), 2) },
        { label: 'Regresos al origen', value: String(returns), color: DATA_COLORS.highlight },
        { label: 'Sitios distintos visitados', value: String(range) },
        { label: 'Sitios nuevos por paso', value: formatNumber(range / Math.max(1, n + 1), 3) },
        {
          label: 'Probabilidad de regresar alguna vez',
          value: formatNumber(POLYA_RETURN_PROBABILITY[dimension], 3),
        },
      ]}
      legend={[
        { label: 'Rastro de la caminata', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Origen', color: DATA_COLORS.highlight, shape: 'circle' },
        { label: 'Posición actual', color: DATA_COLORS.secondary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\|\\mathbf{S}_{${n}}\\| = ${formatNumber(distance, 2)}, \\qquad \\sqrt{\\mathbb{E}\\|\\mathbf{S}_{${n}}\\|^2} = \\sqrt{${n}} = ${formatNumber(Math.sqrt(n), 2)}`}
      />
      <TrailCanvas
        coordinates={walk.coordinates}
        dimension={dimension}
        revealed={n}
        angle={0.6 + n * ROTATION_PER_STEP}
        extent={walk.extent + 1}
        label={description}
      />
    </VizFrame>
  );
}
